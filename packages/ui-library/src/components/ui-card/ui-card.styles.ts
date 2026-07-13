/**
 * ── ARCHITECTURAL NOTE ──────────────────────────────────────────────────────
 * WHAT: Encapsulated styles for the UiCard Web Component.
 *
 * WHY `css` tagged template literal?
 *   Lit's `css` function creates a `CSSStyleSheet` object that is adopted
 *   by the Shadow DOM via `adoptedStyleSheets`. This is FASTER than
 *   injecting a `<style>` tag because:
 *   1. The browser parses the stylesheet once and reuses it across all
 *      instances of the component (shared stylesheet).
 *   2. No DOM node creation overhead (no `<style>` element in the tree).
 *
 * WHY styles in a separate file?
 *   1. Separation of concerns — logic vs presentation.
 *   2. Syntax highlighting works better in dedicated CSS files.
 *   3. Styles can be tested independently (snapshot tests).
 *
 * WHY NOT external .css files?
 *   Shadow DOM uses constructable stylesheets (adoptedStyleSheets API).
 *   External CSS would require a fetch() + manual sheet construction.
 *   Lit's `css` tag does this at module evaluation time — zero async.
 *
 * SHADOW DOM STYLE ISOLATION:
 *   These styles are COMPLETELY isolated from the host page. Even if the
 *   host has `* { color: red }`, it won't affect this component.
 *   This is the key difference between Shadow DOM and CSS Modules —
 *   Shadow DOM isolation is enforced by the browser, not by tooling.
 *
 * SENIOR INTERVIEW TIP:
 *   "Shadow DOM styles achieve true encapsulation at the browser level.
 *   CSS Modules and BEM rely on naming conventions that can be overridden.
 *   Shadow DOM creates a physical style boundary that cannot be pierced
 *   without explicit CSS custom property hooks."
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { css } from 'lit';

export const uiCardStyles = css`
  /* ── Host Element ──────────────────────────────────────────────────────── */
  /* WHY :host?
     :host selects the custom element itself (<ui-card>).
     Without :host, there's no way to style the outer element
     from inside the Shadow DOM. */
  :host {
    display: block;
    contain: content;

    /* WHY CSS containment?
       'contain: content' tells the browser that this component's layout
       is independent of its surroundings. This allows the browser to
       skip re-layout of the card when other page elements change.
       Critical for performance when you have 50+ cards on a canvas. */
  }

  /* ── Card Container ────────────────────────────────────────────────────── */
  .card {
    background: var(--ui-card-bg, #1a1b23);
    border: 1px solid var(--ui-card-border, #2e303a);
    border-radius: var(--ui-card-radius, 12px);
    padding: var(--ui-card-padding, 20px);
    transition: box-shadow 0.25s ease, border-color 0.25s ease;
    cursor: default;

    /* WHY CSS custom properties as the styling API?
       Custom properties "pierce" the Shadow DOM boundary.
       The host page can customize the card's appearance via:
         ui-card { --ui-card-bg: #fff; }
       This is the ONLY official way to style Shadow DOM internals.
       It's an explicit, API-driven contract — not accidental CSS leaking. */
  }

  .card:hover {
    border-color: var(--ui-card-border-hover, #4b5563);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
  }

  .card--variant-elevated {
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
    background: var(--ui-card-bg-elevated, #24252f);
  }

  .card--variant-outlined {
    background: transparent;
    border-width: 2px;
  }

  /* ── Header ────────────────────────────────────────────────────────────── */
  .card__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;
  }

  .card__title {
    font-size: 1rem;
    font-weight: 600;
    color: var(--ui-card-title-color, #e4e4e7);
    margin: 0;
    letter-spacing: -0.01em;
  }

  .card__badge {
    display: inline-flex;
    align-items: center;
    padding: 2px 8px;
    border-radius: 9999px;
    font-size: 0.75rem;
    font-weight: 500;
    background: var(--ui-card-badge-bg, rgba(129, 140, 248, 0.15));
    color: var(--ui-card-badge-color, #818cf8);
  }

  /* ── Content (Slot) ────────────────────────────────────────────────────── */
  /* WHY <slot>?
     Slots are the Web Component equivalent of React's children prop.
     Content projected via <slot> lives in the "light DOM" — it's
     part of the host page, not the Shadow DOM. This means:
     1. Host page CSS can style slotted content
     2. Slotted content is accessible to screen readers in the host tree
     3. Event bubbling works naturally through the slot boundary */
  .card__content {
    color: var(--ui-card-content-color, #9ca3af);
    font-size: 0.875rem;
    line-height: 1.6;
  }

  /* ── Footer ────────────────────────────────────────────────────────────── */
  .card__footer {
    margin-top: 16px;
    padding-top: 12px;
    border-top: 1px solid var(--ui-card-border, #2e303a);
    display: flex;
    align-items: center;
    gap: 8px;
  }

  /* ── Slotted Content Styling ───────────────────────────────────────────── */
  /* WHY ::slotted()?
     ::slotted() is the only way to style elements projected into a slot
     from inside the Shadow DOM. It only targets top-level slotted elements —
     not their children. This is a deliberate limitation to maintain the
     styling boundary. */
  ::slotted(*) {
    margin: 0;
  }
`;
