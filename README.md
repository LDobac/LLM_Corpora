# Office Tycoon

Single-player office tycoon foundation built with Phaser 4, TypeScript, Vite, and Dexie.

Phaser's official AI skills are installed with the Phaser package at
`node_modules/phaser/skills/`. Project-level usage rules are in `AGENTS.md`.

## Content and balance editing

Gameplay content and placeholder balance values are assembled in
`src/game/content/InitialGameContent.ts` and validated across catalogs by
`src/game/content/GameContent.ts`. Before adjusting values or adding/removing
content, read the Korean LLM workflow and schema guide at
`LLM_Corpora_Docs/technical/콘텐츠_데이터_편집_가이드.md`.

Any change to a content field, supported content kind, ID reference rule, or
add/remove procedure must update that guide in the same change. Keep runtime
data, tests, and documentation synchronized.

## Git LFS

Install Git LFS before checking out this repository, then fetch the managed
document-production assets:

```bash
git lfs install
git lfs pull
```

`LLM_Corpora_Docs` production sources (`.blend`, `.wav`, `.mp4`, and
`.otf`) use Git LFS. Raster assets in that directory are added to LFS by
exact path once they reach 1 MiB, so small images and all runtime inputs under
`public/assets/runtime` remain in regular Git. When a tracked raster crosses
that threshold, update `.gitattributes` and run
`git add --renormalize -- <path>`.

History migration with `git lfs migrate` rewrites commit IDs and must be
coordinated separately before use.

## Docker + VS Code development

Install [Docker Desktop](https://www.docker.com/products/docker-desktop/) and
VS Code's **Dev Containers** extension. Node.js is not required on the host.

1. In VS Code, run **Dev Containers: Reopen in Container**.
2. The first container creation installs dependencies with `npm ci`.
3. In the integrated container terminal, run `npm run dev -- --host 0.0.0.0`.
   VS Code forwards the Vite server on port 5173 automatically.

The `node_modules` directory is a Docker named volume, so host and Linux
container dependencies remain separate. To run verification commands, use the
same container terminal:

```bash
npm test
npm run build
```

Without VS Code, start the environment with `docker compose up -d`, then use
`docker compose exec -u node app npm test` or
`docker compose exec -u node app npm run build`.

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
- `src/game/content`: centralized game content, balance data, and cross-catalog validation.
- `src/game/persistence`: IndexedDB save repository boundary.
- `src/ui`: reusable Phaser canvas UI components.
- `src/assets`: source assets used by the game.
- `LLM_Corpora_Docs`: gameplay specifications, implementation checkpoints, research, and source/review asset records.

The current build includes the playable management loop through bankruptcy or
the singularity ending, persistence with three save slots, isometric placement,
the in-game management UI, and implemented options and credits screens with
audio mixer controls and attribution. See `LLM_Corpora_Docs/TODO.md` for
completed checkpoints and the documentation directory for the current
specification.

## Tests

Unit tests use Vitest with a Node environment. Keep game-rule tests next to the
corresponding source file as `*.test.ts`. Pure Phaser presentation and input
policies are tested separately from the scenes, while rendered scene flows are
verified in a browser when they change.
