/**
 * ── ARCHITECTURAL NOTE ──────────────────────────────────────────────────────
 * WHAT: Vite configuration for the canvas app.
 *
 * WHY Vite (not Webpack, not Parcel, not esbuild directly)?
 *   1. Dev speed: Vite uses native ES modules in development — no bundling.
 *      Webpack bundles everything on every change. On a 100-module app,
 *      Webpack HMR takes 1-3 seconds. Vite HMR is <50ms.
 *   2. Build quality: Production builds use Rollup (mature, tree-shakes well).
 *   3. Ecosystem: First-class React/Lit/TypeScript support via plugins.
 *
 * WHY NOT esbuild directly?
 *   esbuild is fast but lacks code-splitting, CSS modules, and asset handling
 *   that Vite/Rollup provide out of the box. Vite USES esbuild internally
 *   for the fast parts (transpilation) and Rollup for the smart parts
 *   (code-splitting, tree-shaking).
 *
 * WHY NOT Turbopack?
 *   Turbopack is Next.js-specific. We're building a standalone Vite app.
 *   Turbopack is also still maturing — Vite is battle-tested in production.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],

  resolve: {
    // WHY conditions: ['custom-elements']?
    //   Lit uses 'custom-elements' in package.json exports.
    //   Without this, Vite might resolve the wrong build of Lit.
    conditions: ['custom-elements'],
  },

  server: {
    port: 5173,
    // WHY strictPort?
    //   Without this, if port 5173 is taken, Vite silently picks another port.
    //   In a monorepo with multiple apps, each app needs a predictable port.
    strictPort: true,
  },

  build: {
    // WHY target ES2022?
    //   Matches our tsconfig target. All modern browsers support ES2022.
    //   This allows Vite to output modern syntax (top-level await,
    //   private class fields) without unnecessary transpilation.
    target: 'esnext',

    // WHY sourcemap?
    //   Stack traces in production point to the original TypeScript source,
    //   not the minified bundle. Essential for production debugging.
    sourcemap: true,
  },
});
