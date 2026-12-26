import { buildColumnTree, type ColumnLike } from '../src/core/columnTree';
import { CONFIG_VERSION, type ConfigDefaults } from '../src/features/persistence/config';

/* -------------------------------------------------------------------------- */
/* Column tree fixtures for the pure column helpers                            */
/* -------------------------------------------------------------------------- */

/** Short-hand to build a `ColumnLike` (the TanStack column shape the tree needs). */
export function col(id: string, children: ColumnLike[] = [], depth = 0): ColumnLike {
  const withDepth = (c: ColumnLike, d: number): ColumnLike => ({
    id: c.id,
    depth: d,
    columns: c.columns.map((child) => withDepth(child, d + 1)),
  });
  return withDepth({ id, depth, columns: children }, depth);
}

/**
 * A grouped hierarchy:
 *   name    → firstName, lastName
 *   details → age, city
 *   joined
 */
export const groupedColumnLikes: ColumnLike[] = [
  col('name', [col('firstName'), col('lastName')]),
  col('details', [col('age'), col('city')]),
  col('joined'),
];

export const groupedLeafOrder = ['firstName', 'lastName', 'age', 'city', 'joined'];

/** Config defaults for the grouped column tree. */
export const makeDefaults = (overrides: Partial<ConfigDefaults> = {}): ConfigDefaults => ({
  tree: buildColumnTree(groupedColumnLikes),
  alignment: {},
  columnVisibility: {},
  density: 'standard',
  sidebarOpen: false,
  version: CONFIG_VERSION,
  ...overrides,
});
