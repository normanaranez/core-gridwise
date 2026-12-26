import { expect, test } from 'vitest';
import { createDefaultConfig, setColumnLabel, type GridConfig } from '../../src';
import { makeDefaults } from '../fixtures';

const base = createDefaultConfig(makeDefaults());
const renamed = (columnLabels: Record<string, string>): GridConfig => ({ ...base, columnLabels });

test('adds a trimmed title without changing the input', () => {
  const config = renamed({ city: 'Town' });
  expect(setColumnLabel(config, 'age', '  Years ', 'Age')).toEqual(renamed({ city: 'Town', age: 'Years' }));
  expect(config).toEqual(renamed({ city: 'Town' }));
  expect(setColumnLabel(base, 'age', 'Years', 'Age')).toEqual(renamed({ age: 'Years' }));
});

test('an empty, missing or original title restores the column', () => {
  for (const label of [undefined, '', '   ', 'Age', ' Age ']) {
    expect(setColumnLabel(renamed({ age: 'Years', city: 'Town' }), 'age', label, 'Age')).toEqual(renamed({ city: 'Town' }));
  }
});

test('leaves columnLabels out when no renamed column is left', () => {
  expect(setColumnLabel(renamed({ age: 'Years' }), 'age')).not.toHaveProperty('columnLabels');
});

test('returns the same config when nothing changes', () => {
  const config = renamed({ age: 'Years' });
  expect(setColumnLabel(config, 'age', 'Years ', 'Age')).toBe(config);
  expect(setColumnLabel(config, 'city')).toBe(config);
  expect(setColumnLabel(base, 'age', 'Age', 'Age')).toBe(base);
});
