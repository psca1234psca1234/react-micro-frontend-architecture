/**
 * ── ARCHITECTURAL NOTE ──────────────────────────────────────────────────────
 * WHAT: Application entry point. Mounts the React tree to the DOM.
 *
 * WHY StrictMode?
 *   StrictMode intentionally double-invokes component functions, effects,
 *   and reducers in development to surface impure logic. If your component
 *   works correctly when rendered twice, it's safe for concurrent features
 *   (Suspense, Transitions, streaming SSR).
 *
 *   Common bugs caught by StrictMode:
 *   - useEffect without cleanup (leaking subscriptions/timers)
 *   - Mutating state directly instead of returning new references
 *   - Side effects in the render phase
 *
 * WHY NOT skip StrictMode for performance?
 *   The double-render only happens in development, never in production.
 *   There is ZERO production performance cost. Removing it saves nothing
 *   but hides bugs.
 *
 * WHY `createRoot` (not `ReactDOM.render`)?
 *   `createRoot` is the React 18+ concurrent rendering API. It enables:
 *   - Automatic batching of state updates across async boundaries
 *   - Suspense for data fetching
 *   - useTransition for non-blocking updates
 *   The legacy `ReactDOM.render` is synchronous-only and deprecated.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { AuthProvider } from './auth/AuthProvider';
import './app.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error(
    'Root element not found. Ensure index.html contains <div id="root"></div>.'
  );
}

createRoot(rootElement).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>,
);
