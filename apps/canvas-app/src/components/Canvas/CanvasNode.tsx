/**
 * ── ARCHITECTURAL NOTE ──────────────────────────────────────────────────────
 * WHAT: A single canvas node renderer.
 *
 * WHY React.memo?
 *   On a canvas with 100 nodes, dragging one node would (without memo)
 *   re-render ALL 100 nodes because the parent re-renders when any
 *   node's position changes in the store.
 *
 *   React.memo tells React: "Only re-render this component if its PROPS
 *   have changed." Since each CanvasNode receives only its own `nodeId`,
 *   and nodeId is a string (immutable), memo prevents re-renders of
 *   non-dragged nodes.
 *
 *   Combined with Zustand's selector:
 *   `useCanvasStore(s => s.nodesById[nodeId])` — this component ONLY
 *   re-renders when its OWN node data changes. Other nodes dragging?
 *   This component doesn't care.
 *
 * WHY NOT React Compiler (automatic memoization)?
 *   React Compiler (React Forget) automatically adds memo + useMemo
 *   where beneficial. But it's still experimental and doesn't handle
 *   external store subscriptions (Zustand) as well as explicit memo.
 *   We use explicit memo here for predictable performance guarantees.
 *
 * PERFORMANCE BUDGET:
 *   Target: <2ms per node render (including DOM update)
 *   With 100 nodes visible, that's <200ms for full re-render.
 *   With memo + selectors, only 1 node re-renders per drag frame = <2ms.
 *
 * SENIOR INTERVIEW TIP:
 *   "We use React.memo with Zustand selectors to achieve O(1) re-renders
 *   per frame during drag operations. Each node subscribes to exactly its
 *   own slice of state. The combination of normalized store, selectors,
 *   and memo means dragging one node costs constant time regardless of
 *   how many nodes exist on the canvas."
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { memo } from 'react';
import { useCanvasStore } from '../../store/canvasStore.ts';
import { useDragNode } from '../../hooks/useDragNode.ts';
import type { CanvasNode as CanvasNodeType } from '../../types/graph.types.ts';

interface CanvasNodeProps {
  readonly nodeId: string;
}

/**
 * Renders a single node on the canvas.
 *
 * WHY `transform: translate()` (not `top/left`)?
 *   `transform` is handled by the GPU compositor — it doesn't trigger
 *   layout recalculation. `top/left` triggers layout + paint + composite.
 *   On a canvas with 100 nodes dragging at 60fps, this difference is
 *   the difference between smooth and janky.
 *
 * WHY `will-change: transform`?
 *   Hints to the browser that this element's transform will change frequently.
 *   The browser promotes it to its own GPU layer for faster compositing.
 *   Use sparingly — too many promoted layers eat GPU memory.
 */
export const CanvasNodeComponent = memo(function CanvasNodeComponent({
  nodeId,
}: CanvasNodeProps) {
  // WHY this specific selector?
  //   `s.nodesById[nodeId]` returns the EXACT node object.
  //   Zustand compares by Object.is() — if the node object hasn't been
  //   replaced (i.e., this node wasn't updated), the component skips render.
  const node = useCanvasStore((s) => s.nodesById[nodeId]) as CanvasNodeType | undefined;
  const isSelected = useCanvasStore((s) => s.selectedNodeId === nodeId);
  const { onPointerDown, onPointerMove, onPointerUp } = useDragNode(nodeId);

  if (!node) return null;

  const nodeStyle: React.CSSProperties = {
    position: 'absolute',
    transform: `translate(${node.position.x}px, ${node.position.y}px)`,
    width: node.dimensions.width,
    height: node.dimensions.height,
    willChange: 'transform',
    cursor: 'grab',
    userSelect: 'none',
    touchAction: 'none', // Prevents browser scroll/zoom on touch
  };

  return (
    <div
      className={`canvas-node canvas-node--${node.kind} ${isSelected ? 'canvas-node--selected' : ''}`}
      style={nodeStyle}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      data-node-id={nodeId}
    >
      <div className="canvas-node__header">
        <span className="canvas-node__kind-badge">{node.kind}</span>
        <span className="canvas-node__label">{node.label}</span>
      </div>
      <div className="canvas-node__body">
        {node.kind === 'trigger' && (
          <span className="canvas-node__detail">Type: {node.triggerType}</span>
        )}
        {node.kind === 'action' && (
          <span className="canvas-node__detail">
            {node.isConfigured ? '✅ Configured' : '⚠️ Needs config'}
          </span>
        )}
      </div>
    </div>
  );
});
