/**
 * ── ARCHITECTURAL NOTE ──────────────────────────────────────────────────────
 * WHAT: TypeScript type system for a directed graph (nodes + edges).
 *       Uses Discriminated Unions to differentiate node types.
 *
 * WHY Discriminated Unions (not class hierarchies, not plain interfaces)?
 *   Discriminated Unions are THE TypeScript pattern for representing
 *   "a value that could be one of several shapes." They provide:
 *
 *   1. EXHAUSTIVE TYPE NARROWING:
 *      ```ts
 *      switch (node.kind) {
 *        case 'trigger': // TS knows node is TriggerNode here
 *        case 'action':  // TS knows node is ActionNode here
 *        // If you add a new kind and forget a case, TS errors.
 *      }
 *      ```
 *
 *   2. ZERO RUNTIME COST:
 *      Unlike class hierarchies which require `instanceof` checks
 *      (which walk the prototype chain), discriminated unions use
 *      simple string comparison on the `kind` field.
 *
 *   3. SERIALIZATION SAFETY:
 *      These types are plain objects (no class instances). They can be
 *      serialized to JSON and back without losing type information.
 *      Classes lose their methods and prototype when JSON.stringified.
 *
 * WHY NOT just one big `Node` type with optional fields?
 *   ```ts
 *   // BAD: Every consumer must check which fields exist
 *   interface Node {
 *     triggerType?: string;  // Only for triggers
 *     actionFn?: () => void; // Only for actions
 *   }
 *   ```
 *   With a union, each variant has ONLY the fields it needs.
 *   TypeScript narrows automatically — no optional field checking.
 *
 * SENIOR INTERVIEW TIP:
 *   "We use discriminated unions because they enable exhaustive pattern
 *   matching with zero runtime overhead. The discriminant field (`kind`)
 *   allows TypeScript to narrow the type in each branch of a switch or
 *   if-else, eliminating the need for type assertions or runtime checks."
 * ─────────────────────────────────────────────────────────────────────────────
 */

// ─────────────────────────────────────────────────────────────────────────────
// Position & Geometry
// ─────────────────────────────────────────────────────────────────────────────

/**
 * 2D position on the canvas.
 *
 * WHY a dedicated type (not just `{ x: number; y: number }`)?
 *   A named type is self-documenting and can be extended.
 *   If we later add `z` for layering, we change it in one place.
 */
export interface Position {
  readonly x: number;
  readonly y: number;
}

/**
 * Dimensions of a node on the canvas.
 */
export interface Dimensions {
  readonly width: number;
  readonly height: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Base Node (shared fields)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Fields common to all node types.
 *
 * WHY `readonly` on every field?
 *   Immutability by default. If you want to move a node, you create
 *   a NEW object with the updated position — you don't mutate the old one.
 *   This is critical for:
 *   1. React's shallow comparison (Object.is) — new reference = re-render
 *   2. Undo/redo — each state is a snapshot, not a mutation
 *   3. Zustand's selector subscriptions — referential equality checks
 *
 * WHY `id: string` (not `id: number`)?
 *   UUIDs are collision-free across distributed systems.
 *   Numeric IDs require a central counter, which breaks in collaborative
 *   editing or offline-first scenarios.
 */
interface BaseNode {
  readonly id: string;
  readonly label: string;
  readonly position: Position;
  readonly dimensions: Dimensions;
}

// ─────────────────────────────────────────────────────────────────────────────
// Node Variants (Discriminated Union members)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * A Trigger node — initiates a workflow.
 * Examples: "On webhook received", "On schedule", "On form submit"
 *
 * WHY `kind: 'trigger'` (not `type: 'trigger'`)?
 *   `type` is a reserved word in many contexts (TypeScript's `type` keyword,
 *   HTML's `type` attribute, React's component `type`). `kind` is the
 *   conventional discriminant name in TypeScript (used in the TS compiler
 *   source code itself).
 */
export interface TriggerNode extends BaseNode {
  readonly kind: 'trigger';
  /** What triggers this node (e.g., 'webhook', 'schedule', 'manual') */
  readonly triggerType: string;
  /** Cron expression or webhook URL, depending on triggerType */
  readonly config: Record<string, unknown>;
}

/**
 * An Action node — performs an operation in the workflow.
 * Examples: "Send email", "Transform data", "Call API"
 */
export interface ActionNode extends BaseNode {
  readonly kind: 'action';
  /** Category of action (e.g., 'http', 'transform', 'notify') */
  readonly actionType: string;
  /** Whether this action has been configured */
  readonly isConfigured: boolean;
}

/**
 * The discriminated union of all node types.
 *
 * WHY export this union?
 *   Consumers should work with `CanvasNode` (the union), not individual
 *   variants. This follows the "program to the interface" principle.
 *   When we add new node types (e.g., ConditionNode, LoopNode),
 *   we add them to this union and TypeScript will flag every switch
 *   statement that doesn't handle the new type — AUTOMATICALLY.
 */
export type CanvasNode = TriggerNode | ActionNode;

// ─────────────────────────────────────────────────────────────────────────────
// Edges
// ─────────────────────────────────────────────────────────────────────────────

/**
 * A directed edge connecting two nodes.
 *
 * WHY separate `sourceId`/`targetId` (not embedded node references)?
 *   Edges store IDs, not object references. This prevents circular
 *   references (node → edge → node → edge → ...) which:
 *   1. Break JSON serialization
 *   2. Cause memory leaks (reference cycles prevent GC)
 *   3. Make equality comparisons impossible (deep comparison loops)
 *
 * The store resolves IDs to node objects at read time — this is the
 * "normalize your state" pattern (borrowed from database design).
 */
export interface CanvasEdge {
  readonly id: string;
  readonly sourceId: string;
  readonly targetId: string;
  readonly label?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Type Guards (runtime narrowing)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Type guard for TriggerNode.
 *
 * WHY type guards?
 *   In most cases, TypeScript narrows types automatically via `kind`.
 *   But when you receive a node from an untyped source (JSON parse,
 *   API response, user input), type guards provide runtime validation
 *   that TypeScript can trust for type narrowing.
 *
 * ```ts
 * const node: unknown = JSON.parse(data);
 * if (isTriggerNode(node)) {
 *   // TypeScript knows `node` is TriggerNode here
 *   console.log(node.triggerType);
 * }
 * ```
 */
export function isTriggerNode(node: CanvasNode): node is TriggerNode {
  return node.kind === 'trigger';
}

/**
 * Type guard for ActionNode.
 */
export function isActionNode(node: CanvasNode): node is ActionNode {
  return node.kind === 'action';
}

// ─────────────────────────────────────────────────────────────────────────────
// Exhaustive Check Helper
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Compile-time exhaustiveness check for discriminated unions.
 *
 * WHY this pattern?
 *   When you add a new node type to the CanvasNode union, every
 *   switch statement using assertNever will fail to compile until
 *   you handle the new case. This turns "forgot to handle new type"
 *   from a runtime bug into a compile-time error.
 *
 * ```ts
 * switch (node.kind) {
 *   case 'trigger': return handleTrigger(node);
 *   case 'action':  return handleAction(node);
 *   default:        return assertNever(node);
 *   //              ↑ If you add 'condition' to CanvasNode,
 *   //                this line errors: "Type 'ConditionNode' is
 *   //                not assignable to type 'never'"
 * }
 * ```
 *
 * SENIOR INTERVIEW TIP:
 *   "The assertNever pattern leverages TypeScript's control flow analysis.
 *   After all union members are handled, the type narrows to `never`.
 *   If a new member is added, the narrowing fails — creating a compile error
 *   at every unhandled switch statement in the codebase."
 */
export function assertNever(value: never): never {
  throw new Error(`Unhandled discriminated union member: ${JSON.stringify(value)}`);
}
