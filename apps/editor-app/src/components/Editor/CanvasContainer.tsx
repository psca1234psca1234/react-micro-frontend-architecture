/**
 * ── ARCHITECTURAL NOTE ──────────────────────────────────────────────────────
 * WHAT: React container for the lazy-loaded Canvas application.
 *       Handles pointer isolation and layout shift prevention.
 *
 * EVENT ISOLATION:
 *   Text editors intercept pointer events for selection and drag-to-scroll.
 *   Canvas uses pointer events for node dragging and panning.
 *   If we don't isolate them, dragging a canvas node will accidentally
 *   select editor text.
 *   SOLUTION: `onPointerDown={(e) => e.stopPropagation()}`
 *   This creates an event boundary. Events inside the canvas stay inside
 *   the canvas; they do not bubble up to Lexical's event listeners.
 *
 * LAYOUT SHIFT PREVENTION (CLS):
 *   When the user types `/canvas`, we lazy-load the ~200kb canvas engine.
 *   If the container height is 0 during loading and jumps to 600px when
 *   loaded, that's a massive Cumulative Layout Shift (CLS) — jarring for UX.
 *   SOLUTION: Define a fixed `minHeight` on this container and render a
 *   Skeleton UI matching that exact height during the Suspense state.
 *
 * SENIOR INTERVIEW TIP:
 *   "To integrate interactive WebGL/Canvas blocks inside a text editor without
 *   conflict, we establish an 'Event Boundary' by stopping propagation of
 *   pointer/mouse events at the block wrapper. To maintain Core Web Vitals (CLS),
 *   the wrapper reserves physical space (aspect-ratio or min-height) before
 *   the heavy bundle finishes lazy-loading."
 * ─────────────────────────────────────────────────────────────────────────────
 */

import type { ReactNode } from 'react';

interface CanvasContainerProps {
  canvasId: string;
  children: ReactNode;
}

export function CanvasContainer({ canvasId, children }: CanvasContainerProps) {
  return (
    <div
      className="canvas-block-wrapper"
      data-canvas-id={canvasId}
      // ── Event Boundary ─────────────────────────────────────────
      // Prevent Lexical from catching pointer events inside the canvas.
      // Without this, dragging a node would select text in the editor.
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onDragStart={(e) => e.preventDefault()}
    >
      {/* 
        Layout Shift Prevention: 
        This inner container has a fixed height defined in CSS,
        reserving space while the Suspense boundary resolves.
      */}
      <div className="canvas-app-mount-point">
        {children}
      </div>
    </div>
  );
}
