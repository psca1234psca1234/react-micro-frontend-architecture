/**
 * ── ARCHITECTURAL NOTE ──────────────────────────────────────────────────────
 * WHAT: A React wrapper component for the <ui-card> Web Component.
 *       Provides a type-safe, React-idiomatic API on top of the bridge hook.
 *
 * WHY a wrapper component (not just the hook)?
 *   The hook (useWebComponent) is generic — it works with ANY Web Component.
 *   This wrapper is SPECIFIC to <ui-card>. It provides:
 *   1. TypeScript props interface with JSDoc documentation
 *   2. React-idiomatic API (onCardAction callback, not event listener)
 *   3. Proper children handling via slot projection
 *
 *   Consumers get:
 *   ```tsx
 *   <UiCardReact
 *     cardTitle="My Card"
 *     variant="elevated"
 *     onCardAction={(detail) => console.log(detail.cardId)}
 *   >
 *     <p>Card content</p>
 *   </UiCardReact>
 *   ```
 *
 *   Instead of:
 *   ```tsx
 *   const ref = useWebComponent<UiCard>({
 *     properties: { cardTitle: 'My Card', variant: 'elevated' },
 *     events: [{ eventName: 'ui-card-action', handler: ... }],
 *   });
 *   return <ui-card ref={ref}><p>Card content</p></ui-card>;
 *   ```
 *
 * WHY NOT just export the hook?
 *   You CAN use the hook directly for advanced use cases. The wrapper
 *   is a convenience layer for the 90% case. This is the Facade pattern.
 *
 * SENIOR INTERVIEW TIP:
 *   "The wrapper applies the Facade pattern — a simplified interface over
 *   a more complex subsystem (the bridge hook + Web Component). Advanced
 *   users can bypass the facade and use the hook directly."
 * ─────────────────────────────────────────────────────────────────────────────
 */

import type { ReactNode } from 'react';
import { useMemo } from 'react';
import {
  useWebComponent,
  type EventMapping,
} from './useWebComponent.js';
import type { UiCardVariant, UiCardActionDetail } from '../components/ui-card/UiCard.js';
import type { UiCard } from '../components/ui-card/UiCard.js';

/**
 * JSX intrinsic element declaration for the <ui-card> custom element.
 *
 * WHY is this needed?
 *   TypeScript's JSX engine only knows about standard HTML elements.
 *   Custom elements like <ui-card> are unknown to TypeScript by default.
 *   This declaration tells TypeScript: "ui-card is a valid JSX element
 *   and it accepts these attributes."
 *
 * WHY in this file (not globally)?
 *   Scoping it here keeps the declaration close to where it's used.
 *   Global declarations affect the entire project and can mask issues.
 */
declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'ui-card': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      >;
    }
  }
}

/**
 * Props for the UiCardReact wrapper component.
 *
 * WHY readonly?
 *   Props should never be mutated. React assumes props are immutable —
 *   mutating them breaks memoization, pure component optimization,
 *   and React Compiler's automatic optimizations.
 */
export interface UiCardReactProps {
  /** The card's heading text */
  readonly cardTitle?: string;

  /** Visual variant of the card */
  readonly variant?: UiCardVariant;

  /** Badge text displayed in the card header */
  readonly badge?: string;

  /** Unique identifier for the card */
  readonly cardId?: string;

  /** Callback fired when the card action is triggered */
  readonly onCardAction?: (detail: UiCardActionDetail) => void;

  /** Card body content (projected into the default slot) */
  readonly children?: ReactNode;

  /** Footer content (projected into the named "footer" slot) */
  readonly footer?: ReactNode;
}

/**
 * React wrapper for the `<ui-card>` Web Component.
 *
 * WHY useMemo for properties and events?
 *   The bridge hook compares options by reference. Without useMemo,
 *   every render creates new objects, triggering unnecessary property
 *   sets and event listener re-registration.
 *
 *   This is a critical performance consideration:
 *   - Without useMemo: O(n) DOM writes per render (where n = props count)
 *   - With useMemo: O(0) DOM writes when props haven't changed
 */
export function UiCardReact({
  cardTitle,
  variant = 'default',
  badge,
  cardId = '',
  onCardAction,
  children,
  footer,
}: UiCardReactProps): React.JSX.Element {
  // Memoize properties to prevent unnecessary DOM property sets
  // WHY the explicit type and filtering?
  //   `exactOptionalPropertyTypes` in our strict tsconfig means
  //   `string | undefined` is NOT assignable to `string`.
  //   We must only include defined properties in the object.
  const properties = useMemo(() => {
    const props: Record<string, unknown> = { variant, cardId };
    if (cardTitle !== undefined) props['cardTitle'] = cardTitle;
    if (badge !== undefined) props['badge'] = badge;
    return props as Partial<UiCard>;
  }, [cardTitle, variant, badge, cardId]);

  // Memoize event mappings to prevent listener churn
  const events: readonly EventMapping[] = useMemo(() => {
    if (!onCardAction) return [];
    return [
      {
        eventName: 'ui-card-action',
        handler: onCardAction as (detail: unknown) => void,
      },
    ];
  }, [onCardAction]);

  const cardRef = useWebComponent<UiCard>({
    properties,
    events,
  });

  /**
   * WHY dangerouslySetInnerHTML-free?
   *   We use React's JSX children directly. They're projected into
   *   the Web Component's <slot> via the light DOM. React manages
   *   the children lifecycle, the Web Component manages the template.
   *   This is the clean separation between the two rendering models.
   *
   * WHY `slot="footer"` on the footer wrapper?
   *   Named slots in Web Components require the `slot` attribute on
   *   the projected content. React passes this through to the DOM
   *   correctly since `slot` is a standard HTML attribute.
   */
  return (
    <ui-card ref={cardRef}>
      {children}
      {footer ? <div slot="footer">{footer}</div> : null}
    </ui-card>
  );
}
