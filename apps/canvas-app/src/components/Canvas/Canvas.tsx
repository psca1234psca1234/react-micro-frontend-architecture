/**
 * ── ARCHITECTURAL NOTE ──────────────────────────────────────────────────────
 * WHAT: The main Canvas viewport — renders all nodes and edges within
 *       a pannable, zoomable container.
 *
 * WHY a container div with transform (not individual element positioning)?
 *   Applying pan/zoom as a single CSS transform on the container means:
 *   1. ONE GPU operation moves ALL children (not N operations for N nodes)
 *   2. Node positions are stored in "graph space" (logical coordinates),
 *      not "screen space." Pan/zoom is a visual-only transform.
 *   3. Adding a node at (100, 200) always means (100, 200) in graph space,
 *      regardless of the current viewport position.
 *
 * WHY NOT render nodes as Canvas 2D (bitmap)?
 *   DOM nodes give us:
 *   - Native text rendering (subpixel-accurate, accessible)
 *   - CSS styling (themes, transitions, dark mode)
 *   - Browser hit-testing (no manual coordinate math for clicks)
 *   - Accessibility (screen readers can traverse the node tree)
 *
 *   Canvas 2D is faster for 10,000+ elements but sacrifices all
 *   of the above. For <500 nodes, DOM is fast enough and better DX.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { useCanvasStore } from '../../store/canvasStore.ts';
import { CanvasNodeComponent } from './CanvasNode.tsx';
import { CanvasEdgeComponent } from './CanvasEdge.tsx';

/**
 * Main canvas viewport component.
 *
 * WHY does this component subscribe to nodeIds/edgeIds (not the full maps)?
 *   Subscribing to `nodesById` would re-render the Canvas every time
 *   ANY node changes (including position updates during drag).
 *   Subscribing to `nodeIds` only re-renders when a node is ADDED or REMOVED.
 *   Individual CanvasNode components handle their own data subscriptions.
 *
 * This is the "list renders ids, items render data" pattern.
 */
export function Canvas(): React.JSX.Element {
  const nodeIds = useCanvasStore((s) => s.nodeIds);
  const edgeIds = useCanvasStore((s) => s.edgeIds);
  const viewport = useCanvasStore((s) => s.viewport);

  const viewportStyle: React.CSSProperties = {
    transform: `translate(${viewport.offsetX}px, ${viewport.offsetY}px) scale(${viewport.zoom})`,
    transformOrigin: '0 0',
    position: 'relative',
    width: '100%',
    height: '100%',
  };

  return (
    <div className="canvas-viewport" id="canvas-viewport">
      <div className="canvas-content" style={viewportStyle}>
        {/* SVG layer for edges (rendered below nodes) */}
        <svg
          className="canvas-edges-layer"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            overflow: 'visible',
          }}
        >
          {edgeIds.map((edgeId) => (
            <CanvasEdgeComponent key={edgeId} edgeId={edgeId} />
          ))}
        </svg>

        {/* Node layer */}
        {nodeIds.map((nodeId) => (
          <CanvasNodeComponent key={nodeId} nodeId={nodeId} />
        ))}
      </div>
    </div>
  );
}
