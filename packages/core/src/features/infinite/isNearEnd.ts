/** True when the last rendered row is within `threshold` rows of the end. */
export function isNearEnd(lastVisibleIndex: number, rowCount: number, threshold: number): boolean {
  return rowCount === 0 || lastVisibleIndex >= rowCount - 1 - threshold;
}
