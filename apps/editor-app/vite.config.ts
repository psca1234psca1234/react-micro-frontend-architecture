/**
 * ── ARCHITECTURAL NOTE ──────────────────────────────────────────────────────
 * WHAT: Vite configuration for the editor app.
 *
 * WHY a separate port (5174)?
 *   In a monorepo, you often run multiple dev servers simultaneously:
 *   - canvas-app on :5173 (for standalone development)
 *   - editor-app on :5174 (which embeds canvas-app)
 *   Without separate ports, `pnpm turbo dev` would fail with EADDRINUSE.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],

  resolve: {
    conditions: ['custom-elements'],
  },

  server: {
    port: 5174,
    strictPort: true,
  },

  build: {
    target: 'esnext',
    sourcemap: true,
  },
});
