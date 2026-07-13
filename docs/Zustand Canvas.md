"We are working on Phase 3: The Canvas Processing Engine (`@apps/canvas-app`). 
1. Provide the TypeScript interfaces for a directed graph node/edge system using Discriminated Unions to differentiate between 'Trigger' nodes and 'Action' nodes.
2. Write a Zustand store that handles adding, moving, and connecting these nodes efficiently using an object-map lookup table ($O(1)$ updates) rather than filtering flat arrays.
3. Explain the optimization pattern to prevent React from re-rendering the whole tree 60 times a second when a user drags a node across the canvas viewport."