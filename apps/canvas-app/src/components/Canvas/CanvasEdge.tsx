/**
 * ── ARCHITECTURAL NOTE ──────────────────────────────────────────────────────
 * WHAT: SVG edge connector between two canvas nodes.
 *
 * WHY SVG (not Canvas 2D, not CSS lines)?
 *   1. SVG elements are DOM nodes — they respond to CSS, events, and
 *      accessibility tools. Canvas 2D is a bitmap — no DOM nodes.
 *   2. SVG paths can render smooth Bézier curves natively.
 *   3. SVG layers with pointer-events: none don't interfere with
 *      node dragging — they're visually above but interaction-below.
 *
 * WHY NOT HTML Canvas?
 *   HTML Canvas would require us to manage our own hit-testing,
 *   re-draw on every frame, and lose accessibility. SVG gives us
 *   browser-native rendering with DOM semantics.
 *
 * WHY cubic Bézier (not straight lines)?
 *   Straight lines between nodes create visual clutter when many
 *   edges cross. Bézier curves with horizontal control points
 *   create a "flow" direction (left-to-right) that's visually clear.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { memo } from 'react';
import { useCanvasStore } from '../../store/canvasStore.ts';

interface CanvasEdgeProps {
  readonly edgeId: string;
}

/**
 * Renders an SVG path between two connected nodes.
 *
 * WHY memo?
 *   Same reason as CanvasNode — edges should only re-render when
 *   their source or target node positions change, not when unrelated
 *   nodes are dragged.
 */
export const CanvasEdgeComponent = memo(function CanvasEdgeComponent({
  edgeId,
}: CanvasEdgeProps) {
  const edge = useCanvasStore((s) => s.edgesById[edgeId]);
  const sourceNode = useCanvasStore(
    (s) => (edge ? s.nodesById[edge.sourceId] : undefined),
  );
  const targetNode = useCanvasStore(
    (s) => (edge ? s.nodesById[edge.targetId] : undefined),
  );

  if (!edge || !sourceNode || !targetNode) return null;

  // Calculate connection points (right side of source, left side of target)
  const sourceX = sourceNode.position.x + sourceNode.dimensions.width;
  const sourceY = sourceNode.position.y + sourceNode.dimensions.height / 2;
  const targetX = targetNode.position.x;
  const targetY = targetNode.position.y + targetNode.dimensions.height / 2;

  // WHY cubic Bézier with horizontal control points?
  //   The control points extend horizontally from each endpoint,
  //   creating a smooth S-curve that suggests "flow direction."
  //   The offset (half the horizontal distance) ensures the curve
  //   looks natural regardless of the distance between nodes.
  const dx = Math.abs(targetX - sourceX);
  const controlOffset = Math.max(dx * 0.5, 50);

  const path = `M ${sourceX} ${sourceY} C ${sourceX + controlOffset} ${sourceY}, ${targetX - controlOffset} ${targetY}, ${targetX} ${targetY}`;

  return (
    <path
      className="canvas-edge"
      d={path}
      fill="none"
      stroke="var(--color-accent)"
      strokeWidth={2}
      strokeLinecap="round"
      data-edge-id={edgeId}
    />
  );
});
