/**
 * ── ARCHITECTURAL NOTE ──────────────────────────────────────────────────────
 * WHAT: Lexical DecoratorNode for embedding the Canvas application.
 *
 * WHY DecoratorNode (not ElementNode)?
 *   ElementNodes contain text or other inline elements.
 *   DecoratorNodes are "black boxes" from the editor's perspective — they
 *   contain arbitrary React components. Lexical manages the node's position
 *   in the document structure, but React manages its internal render cycle.
 *   This is how we embed a complex React app inside a text editor without
 *   the two state management systems fighting.
 *
 * DATA BOUNDARIES:
 *   The node stores MINIMAL state (just an ID).
 *   The actual graph data (nodes, edges) lives in the Canvas Zustand store.
 *   WHY? If we stored the graph data inside the Lexical node:
 *   1. Every 60fps drag event would trigger a Lexical state update.
 *   2. Lexical state updates are asynchronous and batched.
 *   3. This would cause massive jank.
 *   By keeping them separate, the editor only knows "there is a canvas here"
 *   while Zustand manages the high-frequency 60fps canvas state.
 *
 * SENIOR INTERVIEW TIP:
 *   "When embedding complex widgets in a text editor, use Decorator Nodes
 *   to establish an 'opaque data boundary'. The editor manages the structural
 *   presence of the widget, but a separate, specialized store (like Zustand)
 *   manages the widget's internal state to prevent 60fps updates from
 *   overloading the editor's history stack and reconciliation engine."
 * ─────────────────────────────────────────────────────────────────────────────
 */

import type {
  EditorConfig,
  LexicalEditor,
  LexicalNode,
  NodeKey,
  SerializedLexicalNode,
  Spread,
} from 'lexical';
import { DecoratorNode } from 'lexical';
import { lazy, Suspense } from 'react';
import { CanvasContainer } from './CanvasContainer.tsx';

// Lazy load the Canvas application from the workspace package
const LazyCanvas = lazy(() =>
  // We simulate dynamic import of the canvas app.
  // In a real micro-frontend setup, this could be module federation.
  import('@abhishek/canvas-app/src/components/Canvas/Canvas.tsx').then((m) => ({
    default: m.Canvas,
  })),
);

export type SerializedCanvasNode = Spread<
  {
    canvasId: string;
  },
  SerializedLexicalNode
>;

export class CanvasBlockNode extends DecoratorNode<React.JSX.Element> {
  __canvasId: string;

  static override getType(): string {
    return 'canvas-block';
  }

  static override clone(node: CanvasBlockNode): CanvasBlockNode {
    return new CanvasBlockNode(node.__canvasId, node.__key);
  }

  static override importJSON(
    serializedNode: SerializedCanvasNode,
  ): CanvasBlockNode {
    return $createCanvasBlockNode(serializedNode.canvasId);
  }

  constructor(canvasId: string, key?: NodeKey) {
    super(key);
    this.__canvasId = canvasId;
  }

  override exportJSON(): SerializedCanvasNode {
    return {
      ...super.exportJSON(),
      canvasId: this.__canvasId,
      type: 'canvas-block',
      version: 1,
    };
  }

  override createDOM(config: EditorConfig): HTMLElement {
    const span = document.createElement('span');
    const className = config.theme.canvasBlock;
    if (className !== undefined) {
      span.className = className;
    }
    return span;
  }

  override updateDOM(): false {
    return false;
  }

  override decorate(
    _editor: LexicalEditor,
    _config: EditorConfig,
  ): React.JSX.Element {
    return (
      <CanvasContainer canvasId={this.__canvasId}>
        <Suspense fallback={<div className="canvas-skeleton">Loading Engine...</div>}>
          <LazyCanvas />
        </Suspense>
      </CanvasContainer>
    );
  }
}

export function $createCanvasBlockNode(canvasId: string): CanvasBlockNode {
  return new CanvasBlockNode(canvasId);
}

export function $isCanvasBlockNode(
  node: LexicalNode | null | undefined,
): node is CanvasBlockNode {
  return node instanceof CanvasBlockNode;
}
