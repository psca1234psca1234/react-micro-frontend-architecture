/**
 * Root application shell for the Canvas workflow visualizer.
 * Initializes demo nodes and renders the Canvas viewport.
 */

import { useEffect } from 'react';
import { Canvas } from './components/Canvas/Canvas.tsx';
import { useCanvasStore } from './store/canvasStore.ts';
import type { TriggerNode, ActionNode } from './types/graph.types.ts';

/**
 * Seed data for demonstration.
 *
 * WHY seed data in the app root (not in the store)?
 *   The store should start EMPTY. Seed data is an app-level concern.
 *   In production, initial data comes from an API. Hardcoding it
 *   in the store would make the store untestable in isolation.
 */
const DEMO_TRIGGER: TriggerNode = {
  id: 'node-trigger-1',
  kind: 'trigger',
  label: 'On Webhook',
  triggerType: 'webhook',
  config: { url: '/api/hook', method: 'POST' },
  position: { x: 80, y: 120 },
  dimensions: { width: 200, height: 80 },
};

const DEMO_ACTION_1: ActionNode = {
  id: 'node-action-1',
  kind: 'action',
  label: 'Transform Data',
  actionType: 'transform',
  isConfigured: true,
  position: { x: 400, y: 80 },
  dimensions: { width: 200, height: 80 },
};

const DEMO_ACTION_2: ActionNode = {
  id: 'node-action-2',
  kind: 'action',
  label: 'Send Email',
  actionType: 'notify',
  isConfigured: false,
  position: { x: 400, y: 240 },
  dimensions: { width: 200, height: 80 },
};

export function App(): React.JSX.Element {
  const addNode = useCanvasStore((s) => s.addNode);
  const connectNodes = useCanvasStore((s) => s.connectNodes);
  const nodeIds = useCanvasStore((s) => s.nodeIds);

  /**
   * WHY useEffect for seeding (not inline)?
   *   Side effects (state mutations) belong in useEffect, not
   *   in the render phase. React StrictMode would double-execute
   *   inline side effects, creating duplicate nodes.
   *
   * WHY check nodeIds.length?
   *   Prevents re-seeding on StrictMode double-render and HMR.
   */
  useEffect(() => {
    if (nodeIds.length > 0) return;

    addNode(DEMO_TRIGGER);
    addNode(DEMO_ACTION_1);
    addNode(DEMO_ACTION_2);
    connectNodes(DEMO_TRIGGER.id, DEMO_ACTION_1.id);
    connectNodes(DEMO_TRIGGER.id, DEMO_ACTION_2.id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div id="canvas-app">
      <header>
        <h1>Canvas — Workflow Visualizer</h1>
        <span className="header-badge">
          {nodeIds.length} nodes
        </span>
      </header>
      <main>
        <Canvas />
      </main>
    </div>
  );
}
