---
'@gridwise/core': minor
---

Text, number and date filters can hold several conditions, joined by "and" or "or": `{ kind: 'number', op: 'greaterThan', value: 10, join: 'and', more: [{ op: 'lessThan', value: 50 }] }`. `matchFilter`, `matchText`, `matchNumber`, `matchDate` and `isFilterEmpty` read them, and saved layouts keep them. New `normalizeFilter` drops unfinished conditions. Five new texts in all six languages. Filters with one condition don't change, except that a number "between" whose end is `null` (what `NaN` becomes in JSON) now means "from the start value", as `NaN` does.
