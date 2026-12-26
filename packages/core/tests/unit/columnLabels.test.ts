import { expect, test } from 'vitest';
import { setColumnLabel } from '../../src';

test('adds a trimmed title without changing the input', () => {
  const labels = { city: 'Town' };
  expect(setColumnLabel(labels, 'age', '  Years ', 'Age')).toEqual({ city: 'Town', age: 'Years' });
  expect(labels).toEqual({ city: 'Town' });
  expect(setColumnLabel(undefined, 'age', 'Years', 'Age')).toEqual({ age: 'Years' });
});

test('an empty, missing or original title restores the column', () => {
  for (const label of [undefined, '', '   ', 'Age', ' Age ']) {
    expect(setColumnLabel({ age: 'Years', city: 'Town' }, 'age', label, 'Age')).toEqual({ city: 'Town' });
  }
});

test('is undefined when no renamed column is left', () => {
  expect(setColumnLabel({ age: 'Years' }, 'age', undefined, 'Age')).toBeUndefined();
  expect(setColumnLabel(undefined, 'age', 'Age', 'Age')).toBeUndefined();
});

test('returns the same object when nothing changes', () => {
  const labels = { age: 'Years' };
  expect(setColumnLabel(labels, 'age', 'Years ', 'Age')).toBe(labels);
  expect(setColumnLabel(labels, 'city', undefined, 'City')).toBe(labels);
});
