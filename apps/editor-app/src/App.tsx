/**
 * Editor App Root
 * Integrates the Lexical EditorShell into the application layout.
 */

import { EditorShell } from './components/Editor/EditorShell.tsx';

export function App(): React.JSX.Element {
  return (
    <div id="editor-app">
      <header>
        <h1>Modular Text Engine</h1>
        <span className="header-badge">Micro-App Integration</span>
      </header>
      <main>
        <div className="document-page">
          <EditorShell />
        </div>
      </main>
    </div>
  );
}
