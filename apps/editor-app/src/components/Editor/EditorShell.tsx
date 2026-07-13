/**
 * ── ARCHITECTURAL NOTE ──────────────────────────────────────────────────────
 * WHAT: Main Lexical editor shell. Configures the LexicalComposer and
 *       registers necessary plugins and nodes.
 *
 * WHY LexicalComposer?
 *   It provides the React Context (`LexicalComposerContext`) that allows
 *   deeply nested plugins to access the `editor` instance. It manages
 *   the initial state and configuration.
 *
 * WHY ErrorBoundary?
 *   If a custom node (like CanvasBlockNode) crashes during render,
 *   React will unmount the entire editor. An ErrorBoundary catches
 *   the crash and displays a fallback UI, keeping the rest of the
 *   editor alive.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { RichTextPlugin } from '@lexical/react/LexicalRichTextPlugin';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { HistoryPlugin } from '@lexical/react/LexicalHistoryPlugin';
import { LexicalErrorBoundary } from '@lexical/react/LexicalErrorBoundary';

import { CanvasBlockNode } from './CanvasBlockNode.tsx';
import { CanvasBlockPlugin, INSERT_CANVAS_COMMAND } from './CanvasBlockPlugin.tsx';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';

/**
 * A simple toolbar to dispatch commands.
 */
function ToolbarPlugin() {
  const [editor] = useLexicalComposerContext();

  return (
    <div className="editor-toolbar">
      <button
        onClick={() => {
          editor.dispatchCommand(INSERT_CANVAS_COMMAND, undefined);
        }}
        className="toolbar-btn"
      >
        <span>🎨</span> Insert Canvas Workflow
      </button>
    </div>
  );
}

/**
 * Lexical theme classes map.
 * Maps Lexical node types to CSS classes.
 */
const editorTheme = {
  paragraph: 'editor-paragraph',
  canvasBlock: 'editor-canvas-block',
};

// Catch any errors that occur during Lexical updates and log them
function onError(error: Error) {
  console.error('Lexical Error:', error);
}

export function EditorShell(): React.JSX.Element {
  const initialConfig = {
    namespace: 'CanvasEditor',
    theme: editorTheme,
    // Must register all custom nodes used in the editor
    nodes: [CanvasBlockNode],
    onError,
  };

  return (
    <LexicalComposer initialConfig={initialConfig}>
      <div className="editor-container">
        <ToolbarPlugin />
        
        <div className="editor-inner">
          <RichTextPlugin
            contentEditable={
              <ContentEditable
                className="editor-input"
                aria-placeholder="Start typing or insert a canvas..."
                placeholder={
                  <div className="editor-placeholder">
                    Start typing or insert a canvas...
                  </div>
                }
              />
            }
            ErrorBoundary={LexicalErrorBoundary}
          />
          
          {/* Core plugins */}
          <HistoryPlugin />
          
          {/* Custom plugins */}
          <CanvasBlockPlugin />
        </div>
      </div>
    </LexicalComposer>
  );
}
