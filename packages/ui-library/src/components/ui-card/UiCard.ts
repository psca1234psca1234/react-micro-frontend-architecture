/**
 * ── ARCHITECTURAL NOTE ──────────────────────────────────────────────────────
 * WHAT: A reusable UI Card Web Component built with Lit and Shadow DOM.
 *
 * WHY Web Components (not React components)?
 *   Web Components are part of the WEB PLATFORM — they work in React,
 *   Vue, Angular, Svelte, or vanilla HTML. If you build your UI library
 *   as React components, you can ONLY use it in React. Web Components
 *   are framework-agnostic by design.
 *
 * WHY Shadow DOM (mode: 'open')?
 *   'open' — The Shadow DOM is accessible via `element.shadowRoot`.
 *     Dev tools can inspect it, tests can query it, and the React bridge
 *     can access internal elements when needed.
 *   'closed' — The Shadow DOM is completely sealed. `element.shadowRoot`
 *     returns null. This provides maximum encapsulation but makes
 *     debugging and testing significantly harder.
 *   We use 'open' because we're in a controlled codebase, not a
 *   third-party widget where security isolation matters.
 *
 * WHY NOT use `customElements.define()` directly?
 *   Lit's `@customElement` decorator does the same thing but adds:
 *   1. Reactive property declarations (automatic re-render on change)
 *   2. Efficient DOM updates via lit-html's tagged template diffing
 *   3. Lifecycle hooks that mirror (and extend) the native lifecycle
 *
 * CUSTOM ELEMENT LIFECYCLE (for interview reference):
 *   1. constructor()      — Element created (NO DOM access yet)
 *   2. connectedCallback  — Element added to DOM (safe to set up)
 *   3. attributeChangedCallback — HTML attribute changed
 *   4. disconnectedCallback — Element removed from DOM (cleanup)
 *   Lit adds: updated(), firstUpdated(), willUpdate() for reactivity.
 *
 * EVENT ARCHITECTURE:
 *   This component dispatches custom events that bubble and are composed.
 *   `composed: true` means the event crosses Shadow DOM boundaries —
 *   React event handlers on the parent can catch these events.
 *   Without `composed: true`, events stop at the Shadow DOM boundary.
 *
 * SENIOR INTERVIEW TIP:
 *   "We use composed events because they cross Shadow DOM boundaries,
 *   enabling the React bridge to translate them into standard React
 *   callback props. This is event retargeting in action."
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { LitElement, html, type TemplateResult } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import { uiCardStyles } from './ui-card.styles.js';

/**
 * Variant types for the UI Card appearance.
 *
 * WHY a union type (not an enum)?
 *   Enums generate runtime JavaScript (a reverse-lookup object).
 *   Union types are purely compile-time — zero runtime cost.
 *   For a value that's just a string selector, a union type is
 *   the idiomatic TypeScript choice.
 */
export type UiCardVariant = 'default' | 'elevated' | 'outlined';

/**
 * Custom event detail payloads.
 *
 * WHY typed event details?
 *   Without this, event.detail is `any`. The React bridge uses these
 *   types to provide type-safe callback props:
 *   `onCardAction: (detail: UiCardActionDetail) => void`
 */
export interface UiCardActionDetail {
  readonly cardId: string;
  readonly action: string;
  readonly timestamp: number;
}

/**
 * `<ui-card>` — A composable card component with Shadow DOM encapsulation.
 *
 * @slot - Default slot for card body content
 * @slot footer - Named slot for footer content
 *
 * @fires ui-card-action - Fired when the card action is triggered
 *
 * @csspart card - The card container element
 * @cssprop --ui-card-bg - Card background color
 * @cssprop --ui-card-border - Card border color
 * @cssprop --ui-card-radius - Card border radius
 */
@customElement('ui-card')
export class UiCard extends LitElement {
  /**
   * WHY `static styles` (not inline styles in render)?
   *   Static styles are parsed ONCE and shared across all instances via
   *   adoptedStyleSheets. Inline styles would be re-parsed on every render.
   *   With 100 cards on a canvas, that's 100x the parsing cost.
   */
  static override styles = uiCardStyles;

  /**
   * WHY `@property()` decorator?
   *   This creates a reactive property. When the value changes:
   *   1. Lit schedules a micro-task re-render (batched, not synchronous)
   *   2. Only the changed parts of the template are updated (DOM diffing)
   *   3. The property is reflected to/from an HTML attribute
   *
   * WHY `reflect: true` for variant?
   *   Reflecting to an attribute allows CSS selectors like
   *   `ui-card[variant="elevated"] { ... }` from the host page.
   *   This is the standard pattern for styling custom elements externally.
   */
  @property({ type: String, reflect: true })
  cardTitle = '';

  @property({ type: String, reflect: true })
  variant: UiCardVariant = 'default';

  @property({ type: String })
  badge = '';

  @property({ type: String, reflect: true })
  cardId = '';

  /**
   * Dispatches a custom event with typed detail payload.
   *
   * WHY `bubbles: true, composed: true`?
   *   - `bubbles: true` — Event propagates up the DOM tree
   *   - `composed: true` — Event crosses Shadow DOM boundaries
   *   Without `composed`, the event would be trapped inside the Shadow DOM
   *   and the React bridge would never see it.
   *
   * WHY NOT use native click events?
   *   Native click tells you THAT something was clicked, not WHAT action
   *   was intended. Custom events carry semantic meaning + typed payload.
   */
  private _dispatchCardAction(action: string): void {
    const detail: UiCardActionDetail = {
      cardId: this.cardId,
      action,
      timestamp: Date.now(),
    };

    this.dispatchEvent(
      new CustomEvent<UiCardActionDetail>('ui-card-action', {
        detail,
        bubbles: true,
        composed: true,
      }),
    );
  }

  /**
   * Handles click events on the card.
   *
   * WHY bind via Lit's @event syntax (not addEventListener)?
   *   Lit's `@click=` automatically handles listener cleanup on
   *   disconnection. Manual addEventListener requires manual
   *   removeEventListener in disconnectedCallback — easy to forget,
   *   causing memory leaks.
   */
  private _handleClick(): void {
    this._dispatchCardAction('click');
  }

  /**
   * WHY `render()` returns `TemplateResult`?
   *   Explicit return type ensures the template is valid Lit HTML.
   *   If you accidentally return a string or number, TypeScript catches it.
   *
   * WHY `html` tagged template (not createElement)?
   *   html`` uses Lit's template engine which:
   *   1. Parses the template ONCE (creates a `<template>` element)
   *   2. Clones it for each instance (fast DOM operation)
   *   3. Only updates the dynamic "parts" on re-render (surgical DOM updates)
   *   This is fundamentally different from React's VDOM — there's no
   *   virtual tree diffing. Lit knows EXACTLY which DOM nodes to update
   *   because the template structure is static.
   */
  protected override render(): TemplateResult {
    const classes = {
      card: true,
      'card--variant-elevated': this.variant === 'elevated',
      'card--variant-outlined': this.variant === 'outlined',
    };

    return html`
      <div
        class=${classMap(classes)}
        part="card"
        @click=${this._handleClick}
      >
        ${this.cardTitle || this.badge
          ? html`
              <div class="card__header">
                ${this.cardTitle
                  ? html`<h3 class="card__title">${this.cardTitle}</h3>`
                  : ''}
                ${this.badge
                  ? html`<span class="card__badge">${this.badge}</span>`
                  : ''}
              </div>
            `
          : ''}

        <div class="card__content">
          <slot></slot>
        </div>

        <div class="card__footer">
          <slot name="footer"></slot>
        </div>
      </div>
    `;
  }
}

/**
 * TypeScript augmentation for HTML element registry.
 *
 * WHY this declaration?
 *   Without it, `document.createElement('ui-card')` returns `HTMLElement`.
 *   With it, TypeScript knows it returns `UiCard` — enabling autocomplete
 *   and type checking on the custom element's properties.
 */
declare global {
  interface HTMLElementTagNameMap {
    'ui-card': UiCard;
  }
}
