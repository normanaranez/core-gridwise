# CLAUDE.md

How to work in this repo. `CONTRIBUTING.md` is the human guide; this file adds the rules an agent needs.

`@gridwise/core` holds the framework-free logic shared by `@gridwise/react`, `@gridwise/vue`, `@gridwise/svelte` and `@gridwise/angular`, which live in sibling repos (`../react-gridwise`, …). Code is in `packages/core/src`, in the folders react-gridwise used. Default branch: `master`; work happens on `develop` (see [Branches and releases](#branches-and-releases)).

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

## Branches and releases

Features and fixes collect on `develop`. `master` is what is released (user, 2026-12-27).

- **Branch from `develop`** for every feature and fix, and open the PR into `develop`.
- **Never open a PR into `master`, or merge or push to `master`, unless the user explicitly says "release" in their current message.** "Done", "merge it" and "looks good" do not mean release.
- **When the user says "release"**, open one PR from `develop` into `master`:
  1. On an up-to-date `develop` with green CI, run `GITHUB_TOKEN=$(gh auth token) pnpm version-packages` and commit the result as `chore: version packages`. It uses up the changesets, so the PR carries the version bump and the changelog.
  2. The PR lists all unreleased changes and the expected next version.
  3. Don't merge it: the user does, **with a merge commit, not a squash**, so that the individual commits are kept.
  4. Until it is merged, merge nothing else into `develop`. If something must go in, run step 1 again and update the PR.
- **Merging doesn't publish.** Afterwards, ask the user before starting the Release workflow by hand on `master` (rule 8). A grid can use new core code only once it is on npm, so core is released first.
- **After the release**, check that npm has the new version, then merge `master` back into `develop` and push, so that they stay in sync.

## Definition of done

`pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm check:pack`, all green, with a changeset for any change to published code.
