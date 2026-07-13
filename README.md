# @abhishek/monorepo

> A production-grade monorepo for mastering React, TypeScript, Web Components, and modern frontend architecture — calibrated for 5+ years of experience.

## Architecture

```
├── apps/
│   ├── canvas-app/          # Zustand-powered node-based workflow visualizer
│   └── editor-app/          # Lexical block editor with embedded canvas
├── packages/
│   ├── typescript-config/   # Shared strict TypeScript configurations
│   └── ui-library/          # Lit Web Components + React bridge
├── docs/                    # Roadmap & architectural prompts
├── pnpm-workspace.yaml      # Workspace package definitions
└── turbo.json               # Turborepo task orchestration
```

## Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| **Monorepo** | pnpm + Turborepo | Strict dep isolation + parallel cached builds |
| **Language** | TypeScript (strict) | Type safety with `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` |
| **UI Components** | Lit (Web Components) | Framework-agnostic, Shadow DOM encapsulation |
| **State** | Zustand | Selector-based subscriptions for 60fps canvas updates |
| **Editor** | Lexical | Immutable state model, DecoratorNode for embedding |
| **Bundler** | Vite | Native ESM dev server, Rollup production builds |

## Quick Start

```bash
# Install all workspace dependencies
pnpm install

# Run all apps in development mode
pnpm dev

# Run a specific app
pnpm --filter @abhishek/canvas-app dev
pnpm --filter @abhishek/editor-app dev

# Build everything (with Turborepo caching)
pnpm build

# Type-check all packages
pnpm type-check

# Clean all build artifacts
pnpm clean
```

## Project Phases

1. **Phase 1** — Monorepo Foundation (pnpm + Turborepo + shared tsconfig) ✅
2. **Phase 2** — Web Components & Shadow DOM Bridge (Lit + React wrapper)
3. **Phase 3** — Zustand Canvas Engine (graph types + O(1) store + drag)
4. **Phase 4** — Lexical Editor Integration (block plugin + lazy canvas)

## Naming Conventions

| Item | Convention | Example |
|------|-----------|---------|
| Packages | `@abhishek/<kebab-case>` | `@abhishek/ui-library` |
| Directories | `kebab-case` | `canvas-app` |
| Components | `PascalCase.tsx` | `CanvasNode.tsx` |
| Hooks | `use` prefix, `camelCase` | `useDragNode.ts` |
| Types | `PascalCase` | `TriggerNode` |
| Stores | `camelCase` + `Store` suffix | `canvasStore.ts` |
| CSS | `kebab-case.css` | `app.css` |
| Constants | `UPPER_SNAKE_CASE` | `MAX_ZOOM_LEVEL` |
