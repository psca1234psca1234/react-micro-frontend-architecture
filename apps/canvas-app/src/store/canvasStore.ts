/**
 * ── ARCHITECTURAL NOTE ──────────────────────────────────────────────────────
 * WHAT: Zustand store for the canvas graph state.
 *       Uses an object-map (Record) for O(1) node/edge lookups.
 *
 * WHY Object-Map (not flat arrays)?
 *
 *   ARRAY APPROACH (BAD for canvas):
 *   ```ts
 *   nodes: Node[]
 *   // Find node: O(n) — nodes.find(n => n.id === id)
 *   // Update node: O(n) — nodes.map(n => n.id === id ? {...n, ...update} : n)
 *   // Delete node: O(n) — nodes.filter(n => n.id !== id)
 *   ```
 *   With 100 nodes and 60fps drag events = 6,000 O(n) operations/second.
 *
 *   OBJECT-MAP APPROACH (GOOD for canvas):
 *   ```ts
 *   nodesById: Record<string, Node>
 *   // Find node: O(1) — nodesById[id]
 *   // Update node: O(1) — { ...nodesById, [id]: { ...nodesById[id], ...update } }
 *   // Delete node: O(1) — delete from spread
 *   ```
 *   With 100 nodes and 60fps drag events = 6,000 O(1) operations/second.
 *
 *   At scale, the object-map is 100x faster. This is the "normalized state"
 *   pattern borrowed from database design (like Redux's EntityAdapter).
 *
 * WHY Zustand's `set()` (not `setState`)?
 *   Zustand's `set()` does a SHALLOW merge by default. It only replaces
 *   the top-level keys you specify, leaving others untouched. This means:
 *   - `set({ nodesById: newMap })` doesn't touch `edgesById` or `viewport`
 *   - React components subscribed to `edgesById` DON'T re-render
 *   - Only components subscribed to `nodesById` re-render
 *
 * WHY `immer` middleware is NOT used?
 *   Immer adds ~6KB to the bundle and introduces a proxy-based mutation
 *   model. For a canvas app doing 60fps updates, proxy overhead is
 *   measurable. Manual spread operators are verbose but:
 *   1. Zero runtime overhead
 *   2. Explicit about what's changing (no "magic mutation")
 *   3. Easier to debug (no proxy wrapping)
 *
 * SELECTOR PATTERN (prevents re-render cascades):
 *   ```tsx
 *   // BAD: re-renders when ANY state changes
 *   const store = useCanvasStore();
 *
 *   // GOOD: re-renders ONLY when this specific node changes
 *   const node = useCanvasStore(state => state.nodesById[nodeId]);
 *   ```
 *   Zustand uses `Object.is()` to compare the selected value.
 *   If the reference hasn't changed, the component skips re-render.
 *
 * SENIOR INTERVIEW TIP:
 *   "We use Zustand with selector subscriptions and normalized state.
 *   Each component subscribes to exactly the slice it needs. On a canvas
 *   with 100 nodes, dragging one node only re-renders that one node's
 *   component — not the other 99. This is O(1) rendering per frame."
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { create } from 'zustand';
import type {
  CanvasNode,
  CanvasEdge,
  Position,
  TriggerNode,
  ActionNode,
} from '../types/graph.types.ts';

// ─────────────────────────────────────────────────────────────────────────────
// Viewport State
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Canvas viewport transform (pan + zoom).
 *
 * WHY separate from node state?
 *   Viewport changes (panning, zooming) affect the visual transform
 *   but NOT the logical node positions. Separating them means:
 *   - Panning doesn't trigger node re-renders
 *   - Node drags don't trigger viewport re-renders
 */
export interface Viewport {
  readonly offsetX: number;
  readonly offsetY: number;
  readonly zoom: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Store Shape
// ─────────────────────────────────────────────────────────────────────────────

/**
 * The complete canvas state shape.
 *
 * WHY separate state from actions?
 *   State is DATA. Actions are BEHAVIOR.
 *   Separating them allows:
 *   1. Type-safe selectors: `useCanvasStore(s => s.nodesById)`
 *   2. Testability: you can snapshot state without actions
 *   3. DevTools: state is serializable, actions are not
 */
export interface CanvasState {
  // ── Data ──────────────────────────────────────────────────────────────
  readonly nodesById: Record<string, CanvasNode>;
  readonly edgesById: Record<string, CanvasEdge>;
  readonly nodeIds: readonly string[];
  readonly edgeIds: readonly string[];
  readonly selectedNodeId: string | null;
  readonly viewport: Viewport;

  // ── Actions ───────────────────────────────────────────────────────────
  readonly addNode: (node: CanvasNode) => void;
  readonly removeNode: (nodeId: string) => void;
  readonly moveNode: (nodeId: string, position: Position) => void;
  readonly selectNode: (nodeId: string | null) => void;

  readonly addEdge: (edge: CanvasEdge) => void;
  readonly removeEdge: (edgeId: string) => void;
  readonly connectNodes: (sourceId: string, targetId: string) => void;

  readonly setViewport: (viewport: Partial<Viewport>) => void;
}

// ─────────────────────────────────────────────────────────────────────────────
// ID Generation
// ─────────────────────────────────────────────────────────────────────────────

/**
 * WHY crypto.randomUUID() (not Math.random() or a counter)?
 *   1. Cryptographically random — collision probability is negligible
 *   2. Native browser API — zero dependencies
 *   3. Standard format (RFC 4122) — compatible with databases and APIs
 *
 * WHY NOT nanoid?
 *   nanoid generates shorter IDs but adds a dependency.
 *   For a canvas with <10,000 nodes, UUID length doesn't matter.
 */
function generateId(): string {
  return crypto.randomUUID();
}

// ─────────────────────────────────────────────────────────────────────────────
// Store Creation
// ─────────────────────────────────────────────────────────────────────────────

/**
 * The Zustand store for canvas state management.
 *
 * WHY `create()` at module level (not inside a component)?
 *   Zustand stores are singletons. Creating inside a component would
 *   reset state on every render. Module-level creation persists
 *   across the application lifecycle.
 *
 * WHY NOT a React Context provider?
 *   Zustand stores are inherently global — no provider needed.
 *   Context providers cause re-renders in all consumers when any
 *   context value changes. Zustand's selector pattern avoids this.
 *   (You CAN use Zustand with a provider for testing — but you
 *   don't HAVE to for production.)
 */
export const useCanvasStore = create<CanvasState>()((set) => ({
  // ── Initial State ──────────────────────────────────────────────────────
  nodesById: {},
  edgesById: {},
  nodeIds: [],
  edgeIds: [],
  selectedNodeId: null,
  viewport: { offsetX: 0, offsetY: 0, zoom: 1 },

  // ── Node Actions ───────────────────────────────────────────────────────

  /**
   * WHY spread + new object (not Object.assign or mutation)?
   *   Spread creates a NEW object reference. Zustand's subscribers
   *   use Object.is() to detect changes. If we mutated the existing
   *   object, the reference wouldn't change and subscribers would
   *   NOT re-render — a silent bug.
   */
  addNode: (node) =>
    set((state) => ({
      nodesById: { ...state.nodesById, [node.id]: node },
      nodeIds: [...state.nodeIds, node.id],
    })),

  /**
   * WHY destructure + rest spread for deletion (not `delete obj[key]`)?
   *   `delete` mutates the object in place. We need a NEW object reference.
   *   Rest spread `const { [id]: _, ...rest } = obj` creates a new object
   *   without the removed key — immutable deletion.
   *
   *   Also removes all edges connected to this node (cascade delete).
   *   Without this, orphaned edges would point to non-existent nodes.
   */
  removeNode: (nodeId) =>
    set((state) => {
      const { [nodeId]: _removed, ...remainingNodes } = state.nodesById;

      // Cascade: remove edges connected to this node
      const remainingEdges: Record<string, CanvasEdge> = {};
      const remainingEdgeIds: string[] = [];

      for (const edgeId of state.edgeIds) {
        const edge = state.edgesById[edgeId];
        if (edge && edge.sourceId !== nodeId && edge.targetId !== nodeId) {
          remainingEdges[edgeId] = edge;
          remainingEdgeIds.push(edgeId);
        }
      }

      return {
        nodesById: remainingNodes,
        nodeIds: state.nodeIds.filter((id) => id !== nodeId),
        edgesById: remainingEdges,
        edgeIds: remainingEdgeIds,
        selectedNodeId:
          state.selectedNodeId === nodeId ? null : state.selectedNodeId,
      };
    }),

  /**
   * Move a node to a new position.
   *
   * WHY update only the position (not replace the whole node)?
   *   Spreading only the changed field preserves object identity
   *   for all other fields. Components that subscribe to non-position
   *   fields (label, config, etc.) won't re-render.
   *
   * This is the action called 60 times/second during drag.
   * It MUST be as fast as possible:
   *   - O(1) lookup: `state.nodesById[nodeId]`
   *   - O(1) update: spread into new object
   *   - No array operations, no filtering, no searching
   */
  moveNode: (nodeId, position) =>
    set((state) => {
      const node = state.nodesById[nodeId];
      if (!node) return state;

      return {
        nodesById: {
          ...state.nodesById,
          [nodeId]: { ...node, position },
        },
      };
    }),

  selectNode: (nodeId) => set({ selectedNodeId: nodeId }),

  // ── Edge Actions ───────────────────────────────────────────────────────

  addEdge: (edge) =>
    set((state) => ({
      edgesById: { ...state.edgesById, [edge.id]: edge },
      edgeIds: [...state.edgeIds, edge.id],
    })),

  removeEdge: (edgeId) =>
    set((state) => {
      const { [edgeId]: _removed, ...remainingEdges } = state.edgesById;
      return {
        edgesById: remainingEdges,
        edgeIds: state.edgeIds.filter((id) => id !== edgeId),
      };
    }),

  /**
   * High-level action: connect two nodes with a new edge.
   *
   * WHY a high-level action (not just `addEdge`)?
   *   `addEdge` requires the consumer to construct the full edge object.
   *   `connectNodes` abstracts this — just pass two IDs.
   *   This is the "Command Pattern" — actions represent user intents,
   *   not low-level state mutations.
   */
  connectNodes: (sourceId, targetId) =>
    set((state) => {
      const edge: CanvasEdge = {
        id: generateId(),
        sourceId,
        targetId,
      };
      return {
        edgesById: { ...state.edgesById, [edge.id]: edge },
        edgeIds: [...state.edgeIds, edge.id],
      };
    }),

  // ── Viewport Actions ───────────────────────────────────────────────────

  setViewport: (viewportUpdate) =>
    set((state) => ({
      viewport: { ...state.viewport, ...viewportUpdate },
    })),
}));

// ─────────────────────────────────────────────────────────────────────────────
// Derived Selectors (computed values)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * WHY separate selector functions (not computed properties in the store)?
 *   Zustand stores should contain MINIMAL state. Derived values are
 *   computed by selectors, which:
 *   1. Don't add to store size
 *   2. Can be memoized at the component level
 *   3. Are tree-shakeable — unused selectors are stripped from the bundle
 *
 * USAGE:
 *   const triggers = useCanvasStore(selectTriggerNodes);
 */

export function selectTriggerNodes(state: CanvasState): TriggerNode[] {
  return state.nodeIds
    .map((id) => state.nodesById[id])
    .filter((node): node is TriggerNode => node?.kind === 'trigger');
}

export function selectActionNodes(state: CanvasState): ActionNode[] {
  return state.nodeIds
    .map((id) => state.nodesById[id])
    .filter((node): node is ActionNode => node?.kind === 'action');
}

export function selectEdgesForNode(
  nodeId: string,
): (state: CanvasState) => CanvasEdge[] {
  return (state) =>
    state.edgeIds
      .map((id) => state.edgesById[id])
      .filter(
        (edge): edge is CanvasEdge =>
          edge !== undefined &&
          (edge.sourceId === nodeId || edge.targetId === nodeId),
      );
}

export function selectSelectedNode(
  state: CanvasState,
): CanvasNode | undefined {
  if (!state.selectedNodeId) return undefined;
  return state.nodesById[state.selectedNodeId];
}
