# Contributing to @gridwise/core

## What belongs here

Logic that behaves the same in all four grids and needs no framework: pure functions, stores without reactivity, constants. Components, hooks, composables, runes, signals, drag and drop, and anything typed with TanStack's `Row` or `Column` stay in the framework repos.

A change to shared logic starts here. Release core, then raise `@gridwise/core` in each framework repo.

## Setup

```sh
pnpm install
pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm check:pack
```

## Test a change in the grids before releasing it

With the framework repos checked out next to this one:

```sh
node scripts/use-local-core.mjs ../react-gridwise            # pack core and install it there
node scripts/use-local-core.mjs ../react-gridwise --restore  # undo
```

The first command changes `pnpm-workspace.yaml` and `pnpm-lock.yaml` in that repo. Never commit those changes.

## Releasing

1. Add a changeset with your change: `pnpm changeset`. While core is on `0.x`, use `minor` for anything that could break a grid package: they depend on `^0.y.0`, so a minor never reaches them without an update.
2. Run `pnpm version-packages`, and commit the version and changelog.
3. Run the **Release** workflow by hand (Actions → Release → Run workflow). Nothing is published on a push.
