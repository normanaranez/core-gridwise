# Filter editor draft (step 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A condition chosen before its value is kept, and a sidebar filter section doesn't close while it is being edited, in all four grids.

**Architecture:** `ColumnFilter` keeps the last edited value as a draft and shows it until the column's filter changes to something the editor didn't send. `FiltersPanel` keeps its own open state per column. The editors in `filters/` stay controlled by `value`/`onChange`.

**Tech Stack:** React, Vue, Svelte 5, Angular signals; `isFilterEmpty` and `stableStringify` from `@gridwise/core` (already published).

**Spec:** `docs/superpowers/specs/2026-12-27-two-condition-filters-design.md`, "The editor keeps a draft" and step 1 of "Order of work".

## Global Constraints

- One patch PR per grid, branch `fix/filter-editor-draft` from `develop`, into `develop`. No core change, no new public API, no new text.
- Failing test first in each grid. No test, lint or type rule is weakened.
- Size limits stay as they are: React 132 kB, Vue 154 kB, Svelte 158 kB, Angular 143 kB. No new Tailwind classes.

## The draft rule (all grids)

- State: `draft: { value: ColumnFilterValue | undefined; sent: string } | null`, where `sent` is the key of the filter sent to the grid.
- `keyOf(v) = v && !isFilterEmpty(v) ? stableStringify(v) : ''`.
- On an edit: store the draft; call `setColumnFilter` only if `keyOf(v)` differs from what was sent last (`draft.sent`, or without a draft the key of the current filter). An app may not have applied the last change yet.
- When the key of the column's filter **changes** and the new key isn't `draft.sent`, drop the draft. (Compare on change, not on every render, so an app that applies its `config` prop later doesn't lose the draft.)
- When the new prop `active` (default `true`) is false, drop the draft. "Clear filter" drops it too.
- Editors get `draft ? draft.value : value`. "Clear filter" is enabled when there is a filter, as today.
- Set filters are always complete, so they don't use the draft.

## The section rule (all grids)

Open at first when `getIsFiltered()`; set open when it goes from false to true; otherwise only the `toggle` event changes it. `ColumnFilter` gets `active = open`.

## Review Focus

- Undo with the popup open: the editor shows the restored filter, not the draft.
- A view or code sets a filter while a draft is unfinished: the editor shows the new filter, and clearing that doesn't bring the old draft back.
- Collapsing a section that still has a filter: it stays closed when another column changes.
- Emptying a value: the filter goes, the condition stays, and typing again uses it.
- "Between" typed without an end value: works as today.

---

### Task 1: React

**Files:** Modify `react-gridwise/packages/datagrid/src/features/filter/ColumnFilter.tsx`, `src/components/Sidebar/FiltersPanel.tsx`. Test: `tests/components/FilterDraft.test.tsx`. Changeset: patch, `@gridwise/react`.

**Produces:** `ColumnFilter({ column, active = true })`; the test names that tasks 2 to 4 copy.

- [ ] **Step 1: Write the failing tests**
  - `keeps a number condition chosen before its value`: choose `greaterThan`, menu shows it, `onFilterChange` not called; type 30; the last call has `{ kind: 'number', op: 'greaterThan', value: 30 }`.
  - The same for text (`startsWith`) and date (`before`).
  - `keeps the condition when the value is emptied`: menu still `greaterThan`, all rows back.
  - `shows the filter set from elsewhere instead of the draft`: draft `greaterThan`, `setColumnFilter` to `lessThan 5` from the ref, editor shows it; cleared from the ref, menu shows `equals`.
  - `undo replaces the draft`.
  - `closing the popup drops an unfinished condition`.
  - `a sidebar section stays open when its value is emptied`.
  - `collapsing a sidebar section drops its unfinished condition`.
  - `a section opens when a filter arrives, and stays closed once the user closes it`.
- [ ] **Step 2:** `pnpm --filter @gridwise/react exec vitest run tests/components/FilterDraft.test.tsx`. Expected: the tests fail on the lost condition and the closing section.
- [ ] **Step 3:** Implement the two rules above.
- [ ] **Step 4:** Same command. Expected: all pass.
- [ ] **Step 5:** Changeset, `CLAUDE.md` lesson, full gate, commit `fix(filter): keep a condition chosen before its value`.

### Tasks 2, 3 and 4: Vue, Svelte, Angular

**Files:** the same two components (`.vue`, `.svelte`, `.ts`) and a twin of the React test. Svelte also drops `resync` from `filters/` if nothing needs it any more. Changeset, `docs/DECISIONS.md`, `docs/FEATURE_PARITY.md`, drift record.

- [ ] **Step 1:** Port the React tests with the same names. Expected: they fail, and show whether the menu and the applied condition disagree.
- [ ] **Step 2:** Implement the two rules with a `watch` / derived state / `linkedSignal`.
- [ ] **Step 3:** The new tests pass, then the full gate. Commit with the same message.

### Task 5: Review and PRs

- [ ] A fresh reviewer reads the four diffs against this plan. Fix what matters, test first.
- [ ] Push, open four PRs into `develop`, wait for green CI, then ask the user before merging.
