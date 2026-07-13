/**
 * ── ARCHITECTURAL NOTE ──────────────────────────────────────────────────────
 * WHAT: Lexical Plugin to insert Canvas blocks via a command.
 *
 * WHY a Plugin?
 *   Lexical core is intentionally barebones. Everything (links, images,
 *   history, lists) is a plugin. Plugins register listeners and commands.
 *
 * COMMAND PATTERN:
 *   We register an `INSERT_CANVAS_COMMAND`. Any other part of the UI
 *   (e.g., a slash menu or toolbar button) can dispatch this command
 *   without needing a direct reference to this plugin. This decouples
 *   the UI trigger from the insertion logic.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
  $insertNodes,
  COMMAND_PRIORITY_EDITOR,
  createCommand,
  type LexicalCommand,
} from 'lexical';
import { useEffect } from 'react';
import { $createCanvasBlockNode, CanvasBlockNode } from './CanvasBlockNode.tsx';

// Export the command so external UI (like a Toolbar) can dispatch it
export const INSERT_CANVAS_COMMAND: LexicalCommand<void> = createCommand(
  'INSERT_CANVAS_COMMAND',
);

export function CanvasBlockPlugin(): null {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    // Register the command with the Lexical editor instance
    if (!editor.hasNodes([CanvasBlockNode])) {
      throw new Error(
        'CanvasBlockPlugin: CanvasBlockNode not registered on editor',
      );
    }

    return editor.registerCommand(
      INSERT_CANVAS_COMMAND,
      () => {
        // Generate a unique ID for the new canvas
        const canvasId = `canvas-${crypto.randomUUID()}`;
        const canvasNode = $createCanvasBlockNode(canvasId);
        
        // Insert it at the current selection
        $insertNodes([canvasNode]);
        return true;
      },
      COMMAND_PRIORITY_EDITOR,
    );
  }, [editor]);

  return null;
}
