# CLAUDE.md

How to work in this repo. `CONTRIBUTING.md` is the human guide; this file adds the rules an agent needs.

`@gridwise/core` holds the framework-free logic shared by `@gridwise/react`, `@gridwise/vue`, `@gridwise/svelte` and `@gridwise/angular`, which live in sibling repos (`../react-gridwise`, …). Code is in `packages/core/src`, in the folders react-gridwise used. Default branch: `master`.

## Rules

1. **No framework.** Never import React, Vue, Svelte, Angular or a `@tanstack/<framework>-*` package (`scripts/check-framework-free.mjs`, part of `pnpm lint`).
2. **No TanStack Table at run time.** Its adapters pin `@tanstack/table-core` exactly, so a dependency here gives some apps two copies (D4 in `docs/DECISIONS.md`).
3. **Nothing at import time.** No DOM, `window` or storage outside functions: core runs during server rendering (`importSafety.test.ts`).
4. **A change here reaches four packages.** Names and behaviour are semver-relevant to them even though apps never import core. Before a release, test all four with `scripts/use-local-core.mjs` or the manual **Test the grids** workflow.
5. `types.ts` mirrors framework-free types that each package also declares in its own `types.ts`. Change both.
6. `exportExcel.ts` is only reachable through `@gridwise/core/export-excel`, so the grids load it on demand. Never export it from `index.ts`.
7. Relative imports in `src` end in `.js`, or the published types break under `moduleResolution: nodenext` (`check:pack` catches it).
8. Never publish, and never make the release workflow run on a push, without the user's yes.
9. Never add Claude attribution to commits or PRs. Conventional Commits.
10. Write the failing test first; never weaken a test to get to green.

## Definition of done

`pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm check:pack`, all green, with a changeset for any change to published code.
