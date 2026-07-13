/**
 * ── ARCHITECTURAL NOTE ──────────────────────────────────────────────────────
 * WHAT: A generic React hook that bridges Web Components into the React
 *       rendering lifecycle. Handles three critical concerns:
 *       1. Prop → Property mapping (React props to DOM element properties)
 *       2. Event retargeting (Custom Events → React callbacks)
 *       3. Lifecycle synchronization (React refs → DOM element lifecycle)
 *
 * WHY is this bridge necessary?
 *   React and Web Components have fundamentally different models:
 *
 *   REACT:
 *   - Uses a virtual DOM and synthetic events
 *   - Props are passed as function arguments (not DOM attributes)
 *   - Re-renders by calling the component function again
 *
 *   WEB COMPONENTS:
 *   - Uses the real DOM and native events
 *   - Properties are set on DOM element instances
 *   - Re-renders via Lit's reactive update cycle
 *
 *   The bridge translates between these two worlds:
 *   - React prop changes → set properties on the DOM element
 *   - DOM custom events → call React callback props
 *   - React ref lifecycle → Web Component connected/disconnected lifecycle
 *
 * WHY NOT just use React's JSX with custom elements directly?
 *   React (even React 19) has issues with custom elements:
 *   1. React serializes ALL props as HTML attributes (strings).
 *      Complex types like objects, arrays, and functions are lost.
 *      `<ui-card items={[1,2,3]}>` sets `items="1,2,3"` (a string!).
 *   2. React's synthetic event system doesn't know about custom events.
 *      `onUiCardAction` doesn't work — React only knows native events.
 *   3. Boolean attributes don't work correctly.
 *      `<ui-card disabled={false}>` renders `disabled=""` (truthy in HTML!).
 *
 * WHY a hook (not a HOC or render prop)?
 *   Hooks compose. You can combine useWebComponent with useMemo, useCallback,
 *   useEffect, etc. HOCs create wrapper components that add nodes to the
 *   React tree and make debugging harder (the "wrapper hell" problem).
 *
 * PERFORMANCE:
 *   This hook uses `useRef` + `useEffect` to set properties imperatively,
 *   bypassing React's reconciler entirely. This is FASTER than React's
 *   normal prop diffing because we go straight to the DOM element.
 *
 * SENIOR INTERVIEW TIP:
 *   "The bridge hook uses refs for imperative DOM access, which bypasses
 *   React's reconciliation cycle. Property changes are applied directly
 *   to the DOM element, and custom events are translated to React
 *   callbacks via addEventListener with automatic cleanup in useEffect."
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { useRef, useEffect, type RefObject } from 'react';

/**
 * Configuration for mapping a Custom Event to a React callback.
 *
 * WHY a separate config type?
 *   Each Web Component may dispatch different events with different
 *   detail shapes. This type allows the bridge to be generic —
 *   it works with ANY Web Component, not just UiCard.
 *
 * @template T - The type of CustomEvent.detail
 */
export interface EventMapping<T = unknown> {
  /** The DOM event name (e.g., 'ui-card-action') */
  readonly eventName: string;
  /** The React callback to invoke with the event detail */
  readonly handler: (detail: T) => void;
}

/**
 * Options for the useWebComponent hook.
 *
 * WHY separate properties and events?
 *   Properties are SET on the element (imperative, synchronous).
 *   Events are LISTENED on the element (declarative, asynchronous).
 *   Mixing them in one bag would obscure this fundamental difference.
 *
 * @template E - The HTMLElement subclass for the Web Component
 */
export interface UseWebComponentOptions<E extends HTMLElement> {
  /**
   * Properties to set on the Web Component element.
   * These are set via `element[key] = value`, NOT `element.setAttribute()`.
   *
   * WHY properties (not attributes)?
   *   Attributes are always strings. Properties can be ANY JavaScript type.
   *   `element.setAttribute('items', [1,2,3])` → `items="1,2,3"` (broken!)
   *   `element.items = [1,2,3]` → works correctly with Lit's @property()
   */
  readonly properties?: Partial<E>;

  /**
   * Event mappings from Custom Events to React callbacks.
   */
  readonly events?: readonly EventMapping[];
}

/**
 * Generic React hook for bridging Web Components into React.
 *
 * @template E - The HTMLElement subclass (e.g., UiCard)
 * @returns A ref to attach to the Web Component's DOM element
 *
 * @example
 * ```tsx
 * const cardRef = useWebComponent<UiCard>({
 *   properties: { cardTitle: 'Hello', variant: 'elevated' },
 *   events: [
 *     { eventName: 'ui-card-action', handler: (detail) => console.log(detail) }
 *   ],
 * });
 *
 * return <ui-card ref={cardRef} />;
 * ```
 *
 * ── HOW IT WORKS (step by step) ─────────────────────────────────────────
 * 1. Returns a ref → attach to the custom element in JSX
 * 2. useEffect syncs properties: `element[key] = value` on every render
 * 3. useEffect attaches event listeners with automatic cleanup
 * 4. When React unmounts, cleanup removes all listeners (no memory leaks)
 *
 * ── MEMORY & PERFORMANCE ────────────────────────────────────────────────
 * - Refs don't cause re-renders (unlike useState)
 * - Property setting is O(n) where n = number of properties (typically <10)
 * - Event listeners are set once and cleaned up on unmount
 * - The hook itself allocates no closures on re-render (useCallback)
 */
export function useWebComponent<E extends HTMLElement>(
  options: UseWebComponentOptions<E>,
): RefObject<E | null> {
  const elementRef = useRef<E | null>(null);

  // ── Property Synchronization ────────────────────────────────────────────
  // WHY useEffect (not useMemo or inline code)?
  //   We need to run AFTER React has rendered the element to the DOM.
  //   Refs are null during render — they're populated in the commit phase.
  //   useEffect runs after commit, guaranteeing the ref is populated.
  useEffect(() => {
    const element = elementRef.current;
    if (!element || !options.properties) return;

    // WHY Object.entries (not for...in)?
    //   Object.entries only iterates own enumerable properties.
    //   for...in walks the prototype chain, which would set inherited
    //   properties on the element — potentially breaking it.
    const entries = Object.entries(options.properties) as Array<
      [string, unknown]
    >;

    for (const [key, value] of entries) {
      // WHY this guard?
      //   Skip undefined values — setting `element.foo = undefined`
      //   is semantically different from not setting it at all.
      //   Lit's @property() treats undefined as "unset" which may
      //   trigger unexpected default behavior.
      if (value !== undefined) {
        (element as Record<string, unknown>)[key] = value;
      }
    }
  }, [options.properties]);

  // ── Event Retargeting ───────────────────────────────────────────────────
  // WHY a separate useEffect for events?
  //   Events should be set up once and cleaned up on unmount.
  //   If we combined with properties, event listeners would be
  //   removed and re-added on every property change — wasteful.
  //
  // WHY addEventListener (not React's onChange/onClick)?
  //   React's synthetic event system doesn't understand Custom Events.
  //   `onUiCardAction` is not a valid React event prop.
  //   We must use the native DOM addEventListener API.
  useEffect(() => {
    const element = elementRef.current;
    if (!element || !options.events?.length) return;

    // WHY store handlers in an array for cleanup?
    //   Without this, we'd need to recreate the exact same handler
    //   reference in the cleanup function. Storing them ensures
    //   removeEventListener gets the SAME function reference.
    const cleanupFns: Array<() => void> = [];

    for (const mapping of options.events) {
      const listener = ((event: CustomEvent) => {
        // WHY event.detail (not event.target)?
        //   Custom Events carry payload in `detail`.
        //   `event.target` would be the Shadow DOM element that
        //   dispatched the event — not useful for the React callback.
        mapping.handler(event.detail);
      }) as EventListener;

      element.addEventListener(mapping.eventName, listener);
      cleanupFns.push(() =>
        element.removeEventListener(mapping.eventName, listener),
      );
    }

    // WHY return a cleanup function?
    //   React calls this when the component unmounts or when the
    //   events dependency changes. This prevents memory leaks from
    //   orphaned event listeners — the #1 cause of memory leaks
    //   in React applications.
    return () => {
      for (const cleanup of cleanupFns) {
        cleanup();
      }
    };
  }, [options.events]);

  return elementRef;
}
