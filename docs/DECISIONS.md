# Decisions

Source commit: react-gridwise `aed373c` (`@gridwise/react` 4.7.1). Compared against vue-gridwise `f1723be`, svelte-gridwise `f116893` and angular-gridwise `f6e12e5`.

**D1 — Core has its own framework-free types; the grid packages keep theirs.** `src/types.ts` copies the 23 types the moved functions use. `GridColumnMeta` takes the editor component as a type parameter. A type test in each package will require both declarations to be identical.
Why: `types.ts` is each package's public API and the source of its docs tables, and mixes in `ReactNode`, `Snippet` and `TemplateRef`. Tried on all of `@gridwise/react`: it type-checks, and the public types and generated API docs come out the same.
Rejected: re-exporting every type from core (rewrites the public type files of four packages); making everything generic (spreads type parameters through all signatures).

**D2 — One entry plus `./export-excel`.** The grids `import()` the Excel export on first use. From a single entry it would join their eager bundle.
Rejected: a subpath per module, which would make the file layout part of the contract.

**D3 — Version 0.1.0; the grids depend on `^0.1.0`.** A core minor then never reaches users of the grids until those packages are updated and tested.
Rejected: 1.0.0, where any core minor would be installed by users unannounced.

**D4 — Files that depend on TanStack Table stay in the framework repos** (`features.ts`, `columns.ts`, `layout.ts`, `groupSelection.ts`, `toggleGroup.ts`, `useRowGrouping.ts`). The adapters pin `table-core` exactly (9.3.1 for React, Vue and Angular, 9.3.5 for Svelte), so one copy can't be guaranteed. Measured on 2026-12-26 with an app on `@tanstack/react-table` 9.3.1 and a package needing `table-core` `^9.3.1`:

| | npm | pnpm |
| --- | --- | --- |
| as a dependency | one copy | **two** (9.3.1, 9.3.7) |
| as a peer dependency | **two** (9.3.1, 9.3.8) | one copy |

Also, `gridFeatures` carries `GridColumnMeta`, which holds each framework's editor type, so moving it would change inference for users' columns.

**D5 — `CellSelectionBounds` is declared here.** `pastePlan.ts` and `useCellRange.ts` need only this four-number interface; importing it would bring TanStack back (D4).

**D6 — Svelte kept its own `warnOnce.ts`, `config.ts` and `isViewModified` until core 0.1.1.** The text of `config.ts` is identical in all four repos, but when they moved, Svelte's `warnOnce` was silent in production builds (its D43) and core's wasn't, so Svelte users would have started to see a warning in production. Since D13 both are silent, and Svelte uses core's copies.

**D7 — Also moved, identical in all four repos:** `mergeLocale`, `resolveSidebarTabs`, `serializeViews`, `parseViews`, the navigation key tables, and all of `theme/tokens.ts`. `innerWidth` was in core before Angular had that fix; Angular uses it since its port of React's size and fit changes (2026-12-26). Vue keeps its `presets/index.ts`, which adds an Element Plus theme.

**D8 — `write-excel-file` `^4.1.21`,** the highest of the four packages' ranges, so none goes back to an older version.

**D9 — Relative imports end in `.js`.** Without it, the published types don't resolve under `nodenext`.

**D10 — The framework repos wait for the npm release.** The user asked on 2026-12-26 that core be published and tested before any of them changes. React was tried locally first and put back.

**D11 — A manual workflow tests the grids (`grids.yml`).** It installs this commit's core in each grid repo through the same script people use locally, and runs that repo's checks. Browser tests are left out: they need each repo's Docker image, and run in that repo's own CI.
Rejected: running it on every push, which would make core's CI depend on four other repos.

**D12 — A port's own cases stay with the port.** Tests written as "for each preset" covered Vue's Element Plus theme too, so Vue keeps that test (`themePresets.test.ts`) although the shared presets are tested here. Svelte's markup check compares file by file with React, so the two moved files whose words look like class names are listed there as allowed differences.

**D13 — `warnOnce` reads the literal `process.env.NODE_ENV`, in a `try`.** It read `NODE_ENV` through `globalThis.process`, which no bundler replaces and which doesn't exist in a browser, so React, Vue and Angular users saw development warnings in production. Bundlers replace the literal. Checked on 2026-12-26 with production and development builds from Vite 8, webpack, esbuild and the Angular CLI, and with the Vite and Angular dev servers. Unbundled in a browser, the read throws and the grid stays silent.
Rejected: `esm-env`, as Svelte uses: one more dependency for the same result.

**D14 — Provenance is set with `PNPM_CONFIG_PROVENANCE`.** pnpm 12 ignores `NPM_CONFIG_PROVENANCE` and `publishConfig.provenance` without a message, so every `@gridwise/*` version up to 2026-12-26 was published without provenance. With the `PNPM_` name, a publish that can't be signed fails before it uploads. The workflows also check npm for the attestation afterwards, so a setting that is ignored again shows up as a failed run.

**D15 — Renamed titles are `GridConfig.columnLabels`, optional and left out when empty** (user, 2026-12-26). Column ids never change, so sorting, filters and server requests aren't affected. The field needs no `SCHEMA` bump: a config without it is already valid, and an older grid drops it. Leaving it out when empty keeps views saved before the feature from showing as modified. Because it can be missing, `mergeConfig` treats a whole layout without it as one with no renamed columns; otherwise applying a view would keep the current names.

**D16 — Dates leave the grid as local dates** (user, 2026-12-26). Cells and filters already use the local day; copy, CSV and Excel used the UTC one, a day early for local midnight east of UTC. Copy writes the local day. CSV writes the local day for a date at local midnight, which is how a date without a time is stored, and the exact UTC moment otherwise, as before. The Excel writer reads UTC parts, so `exportExcel` gives it a date whose UTC parts are the local ones.

**D17 — Copy follows `exportValue`, except one marked `exportOnly`** (user, 2026-12-26). The docs always said so; the code used only `valueFormatter`. The tree column's `exportValue` adds indentation for files, which would end up in every copied name, so the grids mark it.

**D18 — Searches ignore accents; column filters don't** (user, 2026-12-26). `toSearchText` drops only U+0300–U+036F: in Korean, Japanese or Hindi a mark makes another letter. Letters without a decomposition (`ø`, `ł`, `ß`) still have to be typed. Text filters keep telling accents apart, because servers copy their semantics.

**D19 — Date `min`/`max` are in `aggregate`, not in `aggregations`** (user, 2026-12-26). `aggregations` is public in the grids and its functions return `number | null`; adding `Date` would break the types of apps that call them. Numbers win when a column has both.

**D20 — A fill continues only an even series, and only when the grid asks for it** (user, 2026-12-26). The grids' `fillHandle` keeps copying with `true`; `'series'` continues. A series needs two or more numbers, `Date`s or `YYYY-MM-DD` strings with the same step all the way; anything else repeats, as before. Numbers are rounded to the values' own decimals. Dates try months first (the same day of the month, or all month ends), then calendar days, then the exact time between them, so a change of clocks doesn't shift a day.
Rejected: a trend line through uneven values, as Excel draws (it writes numbers nobody typed); counting up from a single cell (Excel does it for dates but not for numbers, which is hard to predict); text with a number at its end ("Task 1"), until someone asks.

**D21 — Ready-made languages are plain named exports** (user, 2026-12-27). `de`, `fr`, `es`, `ja` and `ar` sit next to `en`, and the grids re-export them, so `locale={de}` is all an app writes and bundlers drop the ones it doesn't import. A test requires every text in every language, so a new string can't ship untranslated.
- Arabic counts read "label: number": the noun would otherwise need six forms. It uses `ar-EG`, whose digits don't depend on the browser's version as plain `ar`'s do, and says "start" and "end" for left and right, because left columns sit on the right in a right-to-left grid.
- The texts for dragging columns were hard-coded in English in each grid; they are now locale strings with the same English wording.
- The translations were written by an AI and not yet checked by native speakers.
Rejected: a separate entry point per language (one more import path to document in four packages, for no smaller bundle).

**D22 — The selection summary counts data, not totals** (user, 2026-12-27). `summarizeSelection` skips group rows and a tree parent's aggregated cell, because the cells they add up may be selected too. Blank cells aren't counted, text is counted but not summed, and `min`/`max` fall back to dates, with numbers winning (D19). Values keep their column's format while they all come from one column, and are plain numbers otherwise. Sums are rounded to 15 significant digits, as in Excel, so 0.1 + 0.2 shows 0.3.
Rejected: `aggregate` per kind, which needs every value in an array and passes over it five times; adding `count` of numbers and a choice of figures, until someone asks.

**D23 — More conditions extend today's filter, in `join` and `more`** (user, 2026-12-27; design in `superpowers/specs/2026-12-27-two-condition-filters-design.md`). A filter with one condition stays exactly as it was, so saved views, server requests and existing types don't change, and `SCHEMA` needs no bump. The cost: a server that doesn't know `more` applies only the first condition, without an error.
- One `join` for all conditions, so three of them are never ambiguous.
- Matching skips unfinished conditions: with "or", one that matches everything would let every row through.
- `normalizeFilter` runs wherever a filter enters the config. `sanitizeConfig` uses it only for values with `join` or `more`, and passes everything else through as before.
- In a filter with `more`, every condition needs a known op and a value of the right type, and a date that can be read. A malformed one is skipped, because one that matches everything would defeat "or". A filter with one condition keeps its old, looser rules.
Rejected: a new kind, `{ kind: 'multi' }` (breaks apps that switch over every kind, and older grids would show every row); two filters for one column id (every part of the grids expects one).

**D24 — Each language joins two filter conditions itself** (user, 2026-12-27: "fix the translations"). `filterJoined(first, word, second)` replaces the spaces the grids put around "and" and "or", because Spanish changes the word before some sounds ("u hoy") and Arabic writes "and" without a space after it. It gets the word, so an app's own `filterAnd` or `filterOr` still shows.

**D25 — Nine date presets, three offered by default** (user, 2026-12-27).
- The grids' `dateFilterPresets` chooses which ones users see. The six new ones are off until an app asks for them: a server that doesn't know `lastMonth` would filter wrongly after an upgrade.
- Every preset always matches, reads and stays in the menu while in use, so a saved view never filters by something nobody can see.
- `last30Days` includes today, as `last7Days` does. `thisMonth`, `thisQuarter` and `thisYear` include the days still to come.
- No week presets: the week starts on different days in different countries, and `Intl` doesn't say which in every browser.
- The menu's order, its texts and which ops need a value are here, so the four editors and the chips can't differ.

**D26 — Export options: columns, CSV format, sheet name and grid-wide defaults** (user, 2026-12-27).
- Files stay as they were unless an option is set. The delimiter never follows the user's language: the same button would then write different files for two colleagues.
- `mergeExportOptions` leaves out the defaults' `format` and `scope`, which only preselect the export menu. Otherwise "Export to CSV" in the cell menu could write an Excel file.
- `exportable: false` wins over `columns`, so a list of ids can't leak a column the app keeps out of files. Unknown ids are skipped, because saved lists outlive columns.
- `toSheetName` changes a name Excel doesn't accept instead of failing: names often come from a title or a date (`Q1/Q2`).
- A date with a time shows both in Excel, in a column wide enough for it. It showed only the day.
Rejected: putting these choices in the export menu; PDF, Excel colours and formulas, and group totals, until someone asks.

**D27 — Muted text in the default theme meets WCAG AA on every row state** (user, 2026-12-30).
- `#64748b` had 4.34:1 on a hovered row and 3.99:1 on a selected one; `#9ca3af` had 4.08:1 on a selected row in dark mode. They are now `#5a697f` and `#a8afbb`, and `themeContrast.test.ts` checks every surface.
- The Ant Design, Bootstrap and Chakra themes keep their design systems' own greys, some of which are below 4.5:1. They exist to match apps that use those colours.
