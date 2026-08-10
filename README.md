# Office Tycoon

Single-player office tycoon foundation built with Phaser 4, TypeScript, Vite, and Dexie.

Phaser's official AI skills are installed with the Phaser package at
`node_modules/phaser/skills/`. Project-level usage rules are in `AGENTS.md`.

## Commands

```bash
npm install
npm run dev
npm run build
npm test
```

## Structure

- `src/scenes`: Phaser lifecycle, rendering, and input entry points.
- `src/game/domain`: serializable game state and game rules.
- `src/game/persistence`: IndexedDB save repository boundary.
- `src/ui`: reusable Phaser canvas UI components.
- `src/assets`: source assets used by the game.

No gameplay, placement, or persistence behavior has been implemented yet.

## Tests

Unit tests use Vitest with a Node environment. Keep game-rule tests next to the
corresponding source file as `*.test.ts`. Phaser scene, input, and rendering
tests will be added later with a browser-test layer when those behaviors exist.
