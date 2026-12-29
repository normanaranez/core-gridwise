# CLAUDE.md

How to work in this repo. `CONTRIBUTING.md` is the human guide; this file adds the rules an agent needs.

`@gridwise/core` holds the framework-free logic shared by `@gridwise/react`, `@gridwise/vue`, `@gridwise/svelte`, `@gridwise/angular` and `@gridwise/solid`, which live in sibling repos (`../react-gridwise`, …). Code is in `packages/core/src`, in the folders react-gridwise used. Default branch: `master`.

## Rules

1. **No framework.** Never import React, Vue, Svelte, Angular, Solid or a `@tanstack/<framework>-*` package (`scripts/check-framework-free.mjs`, part of `pnpm lint`).
2. **No TanStack Table at run time.** Its adapters pin `@tanstack/table-core` exactly, so a dependency here gives some apps two copies (D4 in `docs/DECISIONS.md`).
3. **Nothing at import time.** No DOM, `window` or storage outside functions: core runs during server rendering (`importSafety.test.ts`).
4. **A change here reaches five packages.** Names and behaviour are semver-relevant to them even though apps never import core. Before a release, test all five with `scripts/use-local-core.mjs` or the manual **Test the grids** workflow.
5. `types.ts` mirrors framework-free types that each package also declares in its own `types.ts`. Change both.
6. `exportExcel.ts` is only reachable through `@gridwise/core/export-excel`, so the grids load it on demand. Never export it from `index.ts`.
7. Relative imports in `src` end in `.js`, or the published types break under `moduleResolution: nodenext` (`check:pack` catches it).
8. Never make the release workflow run on a push. Publishing follows "Branches and releases" below.
9. Never add Claude attribution to commits or PRs. Conventional Commits.
10. Write the failing test first; never weaken a test to get to green.

## Branches and releases

- **Branch from `master` and open the PR into `master`.** There is no `develop` step (user, 2026-12-27).
- **Before a PR is merged, everything has been tested:** every check in the definition of done and the browser tests ran on the final code, and CI is green. A failure is fixed or explained to the user first, never waved through.
- **Release core whenever `master` has unreleased changes to published code, without asking each time** (user, 2026-12-27: "always release it when has new changes so the four repo can pickup the latest"). This is for core only. Changes to docs, tests or CI alone need no release.
- **To release:** run `GITHUB_TOKEN=$(gh auth token) pnpm version-packages`, commit the result as `chore: version packages` and take it into `master` with a PR, or with the PR of the change itself. Once that is merged, start the Release workflow by hand on `master`, and check that npm has the new version. Merging alone doesn't publish.
- **Test the grids first**, with `scripts/use-local-core.mjs` or the **Test the grids** workflow. A grid can use new core code only once it is on npm, so core is released before the grids.
- `master` asks for another person's approval, so merging takes `gh pr merge --admin`.

## Definition of done

`pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm check:pack`, all green, with a changeset for any change to published code.
