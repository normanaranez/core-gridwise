# Plan: share framework-free logic through @gridwise/core

| Phase | Work | State |
| --- | --- | --- |
| 0 | Audit and baseline of the four repos | Done |
| 1 | This repo: code, tests, checks, workflows | Done |
| — | Publish 0.1.0 to npm | Done (2026-12-26) |
| — | Publish 0.1.1 to npm (no development warnings in production, provenance) | Done (2026-12-26) |
| 2 | Switch React | Done on `refactor/gridwise-core` |
| 3 | Switch Vue, then Svelte, then Angular | Done on `refactor/gridwise-core` |
| 4 | Move TanStack-dependent files | Not doing it: D4 |
| 5 | Docs in every repo, manual CI job for all four packages, final gate | Done; pull requests wait for review |

## Baseline (2026-12-26)

Lint, typecheck, tests, build, size, drift check and e2e passed in every repo.

| Repo | Unit tests | Full bundle | Headless |
| --- | --- | --- | --- |
| React | 828 | 127.52 kB of 128 | 45 kB |
| Vue | 1019 | 150.07 kB of 154 | 45.11 kB |
| Svelte | 1437 | 153.37 kB of 154 | 53.49 kB |
| Angular | 1031 | 138.72 kB of 139 | 49.3 kB |

## Files

| Files | Depend on | Phase | Risk |
| --- | --- | --- | --- |
| `columnTree`, `editHistory`, `planFill`, `filterFns`, `groupInsertIndex`, `clipboard`, `dropSlots` | nothing | 1 | Low |
| `format`, `storageAdapters`, `aggregations`, `serverGroups`, `sidebarTabs`, `buildExportTable`, `exportModel`, `exportCsv`, `locales/en`, `theme/*` | `types.ts` | 1 | Low |
| `exportExcel` | `write-excel-file` | 1 | Medium: must stay lazy (D2) |
| `overlay` | `parse` (split: the editor type stays) | 1 | Low |
| `treeData` | `selection` (split from `useRowSelection`) | 1 | Low |
| `config`, `views` | `warnOnce` (split from its hook) | 1 | Medium: differs in Svelte (D6) |
| `pastePlan`, `useCellRange` | one TanStack type | 1 | Low (D5) |
| `hotkeys`, `isNearEnd`, `innerWidth`, `mergeLocale` | split from hooks and components | 1 | Low; not `innerWidth` in Angular (D7) |
| `features`, `columns`, `layout`, `groupSelection`, `toggleGroup`, `useRowGrouping` | TanStack Table | stay | D4 |
