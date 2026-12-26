import { isNearEnd } from '../../src/features/infinite/isNearEnd';

describe('isNearEnd', () => {
  it('is true when there are no rows', () => {
    expect(isNearEnd(-1, 0, 10)).toBe(true);
  });

  it('is true once the last visible row is within the threshold of the end', () => {
    expect(isNearEnd(89, 100, 10)).toBe(true);
    expect(isNearEnd(88, 100, 10)).toBe(false);
    expect(isNearEnd(99, 100, 0)).toBe(true);
    expect(isNearEnd(98, 100, 0)).toBe(false);
  });

  it('is true when the threshold is larger than the row count', () => {
    expect(isNearEnd(0, 5, 10)).toBe(true);
  });
});
