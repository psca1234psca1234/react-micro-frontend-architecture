/**
 * @packageDocumentation
 * @module @abhishek/ui-library
 *
 * Public API surface for the UI library.
 * Everything exported here is available to consumers via:
 *   import { UiCard, UiCardReact, useWebComponent } from '@abhishek/ui-library';
 */

// ── Web Components ──────────────────────────────────────────────────────────
export { UiCard } from './components/ui-card/UiCard.js';
export type {
  UiCardVariant,
  UiCardActionDetail,
} from './components/ui-card/UiCard.js';

// ── React Bridge ────────────────────────────────────────────────────────────
export { useWebComponent } from './react-bridge/useWebComponent.js';
export type {
  EventMapping,
  UseWebComponentOptions,
} from './react-bridge/useWebComponent.js';

export { UiCardReact } from './react-bridge/UiCardReact.js';
export type { UiCardReactProps } from './react-bridge/UiCardReact.js';
