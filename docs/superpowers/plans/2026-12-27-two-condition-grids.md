# Two-condition filters in the grids (step 3) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** `filterConditions={2}` lets users filter a column by two conditions, in all four grids.

**Architecture:** `ColumnFilter` splits its draft into one value per condition, shows the existing editors once per condition, and joins them again on every edit. `setFiltersConfig` normalizes every filter that enters the config. Chips and the floating row describe filters with `more`.

**Spec:** `docs/superpowers/specs/2026-12-27-two-condition-filters-design.md`. **Needs:** `@gridwise/core` 0.7.0; built on the local core until it is on npm.

## Global Constraints

- Branch `feat/two-condition-filters` from `develop` in each grid, minor changeset, PR into `develop`. CI passes only once core 0.7.0 is on npm. Never commit the local core link.
- `filterConditions?: 1 | 2`, default 1, a `<DataGrid>` prop only. Without it, and without `more` in a filter, nothing changes.
- Names of the first block's fields don't change. Later blocks: `<column> <filterConditionNumber(n)>`, for the group and in its fields' names.
- Size limits by the usual rule. No new Tailwind classes in Vue.

## Decided here

- `features/filter/conditions.ts` in each grid: `splitConditions(value): ConditionValue[]` and `joinConditions(conditions, join): ConditionValue`, used by the editor and by `describeFilter`.
- An offered block that hasn't been touched has no "Remove condition": there is nothing to remove.
- The And/Or choice shows once, after the first block, because all conditions share one join.
- A custom `filterFn` counts when `column.columnDef.filterFn !== 'grid'` and `!table.options.manualFiltering` (true for server filtering and tree data).
- The popup is placed again when its size changes, so a growing editor stays on the screen.
- Exports: the types `FilterJoin` and `TextFilterCondition`, `NumberFilterCondition`, `DateFilterCondition`; `normalizeFilter` from the headless entry.

## Tasks

1. **React.** Tests in `tests/components/FilterConditions.test.tsx` and `tests/unit/describeFilter.test.ts`, seen to fail first. Then the option, `conditions.ts`, `ColumnFilter`, `DateFilter` (`presets`), chips, floating row, `setFiltersConfig`, `Popover`, docs, changeset.
2. **Vue, 3. Svelte, 4. Angular.** The same tests and files, plus `DECISIONS.md`, `FEATURE_PARITY.md` and the drift record.
5. **Browser test** in each grid: two conditions from the header popup, left-to-right and right-to-left; axe on the open popup; the popup stays inside the window.
6. **Review** by a fresh reader, then full checks. PRs wait for core 0.7.0 on npm.
