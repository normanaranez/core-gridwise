# Two-condition filters: design

Status: draft, waiting for the user's approval. Covers `@gridwise/core` and the React, Vue, Svelte and Angular grids.

## Why

People who come from Excel or AG Grid expect to filter a column by two conditions: "greater than 10 **and** less than 50", "contains Sales **or** contains Tech". Today a column holds one. `between` covers one common case, for numbers and dates only.

## Goals

- A column's text, number or date filter can hold two conditions joined by *and* or *or*.
- Off by default. An app that doesn't turn it on sees no change in the UI, saved views, server requests, or TypeScript builds.
- The same behaviour, texts and stored format in all four grids.

## Non-goals

- Set filters: they already take several values.
- Conditions across columns ("Age > 10 or City = Lima"), nested groups, mixed joins (`a and b or c`).
- A UI for three or more conditions. The format allows them, so that they need no new format later.
- Setting it per column. It can be added later through column `meta`.

## What must not happen

- A second condition disappears without the user removing it.
- The UI shows one condition while the grid applies another.
- An unfinished condition reaches the server, `onFilterChange` or a saved view.

## Approaches

| | Trade-off |
|---|---|
| **A. Extend today's filter with optional `join` and `more`** — chosen by the user, 2026-12-27 | One-condition filters stay byte-identical and existing code compiles. A server that doesn't know `more` applies only the first condition, without an error. |
| B. A new kind, `{ kind: 'multi', join, conditions }` | A strict server rejects it instead of half-applying it. But a new member of the public union `ColumnFilterValue` breaks builds that switch over every kind, and older grids drop the filter and show every row. |
| C. Two filters for one column id | Every part of the grid expects one filter per column, and there is no place for *or*. |

## Format (core)

```ts
export type FilterJoin = 'and' | 'or';

export interface NumberFilterCondition { op: NumberFilterOp; value?: number; valueTo?: number }
export interface NumberFilterValue extends NumberFilterCondition {
  kind: 'number';
  /** How the conditions are joined. Only with `more`. */
  join?: FilterJoin;
  /** Conditions after the first one. */
  more?: NumberFilterCondition[];
}
```

Text and date get the same pair of types. `SetFilterValue` doesn't change.

```json
{ "id": "age", "value": { "kind": "number", "op": "greaterThan", "value": 10, "join": "and", "more": [{ "op": "lessThan", "value": 50 }] } }
```

- **All conditions share one `kind`.** The first condition stays where it is today; the rest go in `more`, in order.
- **One `join` for all of them**, so three conditions are never ambiguous.
- **No `SCHEMA` version bump:** a config without `more` is already valid. Downgrading an app to an older grid keeps the filter but applies only its first condition.

### Complete conditions

A condition is *complete* when `isFilterEmpty` would be false for it today: it has a value, or its op needs none (`blank`, `notBlank`, `today`, `last7Days`, `thisMonth`).

New in core: `normalizeFilter(value: ColumnFilterValue): ColumnFilterValue | undefined`.

- Drops incomplete conditions. If the first is incomplete, the next complete one takes its place.
- With one condition left, removes `join` and `more`. With none, returns `undefined`.
- With several and a missing or unknown `join`, sets `'and'`.
- Ignores a `more` that isn't an array, and entries in it that aren't objects with a known op for that kind.
- Returns the same object when nothing changes, so one-condition filters pass through untouched.

It runs wherever a filter enters the config: `setColumnFilter`, the table's filter updates, and `sanitizeConfig` (stored configs, views, imports, `initialConfig`). In `sanitizeConfig` it touches only values that have `join` or `more`; everything else is passed through as today.

### Matching

- `matchFilter`, `matchText`, `matchNumber` and `matchDate` apply every complete condition: *and* needs all, *or* needs one. All four are public, and servers call them directly, so none may ignore `more`.
- With no complete condition, a filter matches everything, as today. An incomplete one must be skipped, not treated as a match: with *or* it would let every row through.
- Each condition keeps today's rules, including blanks: a blank cell fails `notEquals 5`, so "not 5 or blank" is how to include blanks.
- `matchDate` uses the same `now` for all conditions.
- `isFilterEmpty` is false when any condition is complete.

## Option (all four grids)

```ts
/** How many conditions a column's text, number or date filter can hold, joined by "and" or "or". @default 1 */
filterConditions?: 1 | 2;
```

It only controls whether the UI **offers** another condition. A filter that already has `more` (from a saved view, `initialConfig` or `setColumnFilter`) is always applied, described and editable, whatever the option says. Otherwise a view saved with the option on would filter by something nobody can see. It is a prop of `<DataGrid>` only; the headless hooks don't need it.

### Columns with their own `filterFn`

An app's `filterFn` gets the raw filter value and doesn't know `more`, so the grid would show two conditions and apply one. Therefore:

- The editor doesn't offer a second condition on a column with its own `filterFn` when the grid filters on the client. With server filtering or tree data the function isn't used, so there the column is like any other.
- If code or a saved view sets `more` on such a column anyway, it is passed to the function as it is, and shown. The docs say that a custom function must handle `more`, for example by calling `matchFilter`.

## UI (all four grids)

```
┌ Age ──────────────────┐
│ Condition [Greater ▾] │
│ Value     [10       ] │
│  (•) And   ( ) Or     │
│ Condition [Less    ▾] │
│ Value     [50       ] │
│      Remove condition │
│          Clear filter │
└───────────────────────┘
```

- **The second block appears once the first condition is complete**, in the header popup and in the sidebar's Filters tab, which share the editor. It starts with the type's default op (`contains`, `equals`, `on`), an empty value, and *And*. It never takes the focus.
- **A filter with three or more conditions**, set from code, shows a block for each. Blocks are only offered up to `filterConditions`.
- **"Remove condition"** is on every block after the first. It is needed because ops such as "Blank" have no value to clear.
- **The date presets** (Today, Last 7 days, This month) set the first condition and keep the second. Later blocks have them in their menu only.
- **Changing a condition** applies at once, as today, and is one undo step, as today.

### The editor keeps a draft

Today the editor shows only what is in the config, and an empty filter isn't stored there. So choosing "Greater than" before typing a value is lost: in React the menu jumps back to "Equals" (confirmed 2026-12-27). A second condition always starts that way, so the editor needs a draft.

- The draft holds every block and the join, complete or not. Each change updates the draft, then sends `normalizeFilter(draft)` to `setColumnFilter`, but only if that differs from the current filter.
- If the first condition is emptied, the second one filters alone, and the blocks stay where they are while the user types. Opened again, the editor shows the remaining condition first.
- The draft is replaced when the filter changes from elsewhere: undo, a view, a chip's ✕, "Clear filter", code. It is not replaced by the editor's own change coming back.
- Closing the popup drops whatever is unfinished. In the sidebar, collapsing the column's section or leaving the Filters tab does.
- **Sidebar sections stay open while they are edited.** Today a section is open exactly while its column is filtered, so emptying the only value would close it in the middle of an edit. Instead, a section starts open when its column is filtered, opens when a filter arrives, and after that only the user closes it.

### Elsewhere in the grid

- **Chips:** `Age > 10 and < 50`, or `Name contains “Sales” or contains “Tech”`: the texts used today, joined by the lower-case join text. The ✕ removes the whole filter.
- **The floating filter row** replaces the whole filter as the user types, which would erase the second condition. For a filter with `more` it shows the chip's description on a button that opens the popup, as set filters do. With one condition it stays an input.
- **"Filter by this value"** in the cell menu replaces the whole filter, as today.

### Texts

Five new locale strings, in all six languages: `filterAnd` ("And"), `filterOr` ("Or"), `filterJoin` ("Combine conditions", the name of the radio group), `filterRemoveCondition` ("Remove condition") and `filterConditionNumber: (n) => string` ("Condition 2", the group name of each later block).

### Accessibility

- The join is a radio group named by the column and `filterJoin`.
- Each later block is a group named by the column and `filterConditionNumber`, and its fields' names include that too, so that no two fields share a name. The first block's names don't change: apps' tests may rely on them.
- After "Remove condition", focus goes to the previous block's op menu.

## Server data

`fetchPage`, `fetchGroups`, `fetchAllForExport` and `getFilterOptions` get the format above in `columnFilters`. Without the option, and without filters set from code, `more` never appears.

The docs must say plainly, next to the option: **turn it on for a server grid only when the server handles `join` and `more`; one that ignores them applies the first condition only.** The docs' mock server uses `matchFilter`, so it works unchanged.

## Order of work

1. **Fix the lost op in all four grids**, with the draft for one condition and the sidebar sections that stay open. No core change, so it is its own patch PR in each grid. Vue and Angular bind the menu differently, and may show the chosen op while filtering by the default one: write the failing test first in each grid.
2. **Core:** the format, `normalizeFilter`, matching, `sanitizeConfig`, texts, decision D23. Minor version.
3. **Grids:** option, editor, chips, floating row, docs, parity docs, on the linked local core. Minor version.

All of it goes to `develop`. The grids' PRs for step 3 can't pass CI until the new core is on npm, so core needs a release (the user's call) between steps 2 and 3.

## Tests

- **Core:** *and*/*or* for each kind; blanks; incomplete conditions in each position; malformed `more`; three conditions; `normalizeFilter` returns the same object for one-condition filters; a config round trip; every matcher honours `more`.
- **Each grid:** op chosen before value, in both blocks; the second block appears only with the option, or with a filter that has `more`; removing and emptying each block; undo; applying a view while the popup is open; the chip; the floating row doesn't erase a condition; a column with its own `filterFn` isn't offered a second one; a sidebar section stays open when its value is emptied, and drops its draft when collapsed; `fetchPage` never gets an incomplete condition; without the option, `onFilterChange` gets exactly what it gets today.
- **Browser:** two conditions set from the header popup, in one light and one right-to-left page; axe on the open popup.

## Left to the builder

Component names and split, how the draft is held in each framework, classes and spacing (Vue's stylesheet is at its size limit, so reuse classes), and size limits, raised by the usual rule.
