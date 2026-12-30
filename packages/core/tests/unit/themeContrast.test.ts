import { describe, expect, it } from 'vitest';
import { defaultTheme } from '../../src/index.js';

/** Relative luminance of `#rrggbb` (WCAG 2). */
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y) as [number, number];
  return (high + 0.05) / (low + 0.05);
};

// Muted text is on every surface: row counts, group counts, placeholders and tree lines. WCAG AA asks for 4.5:1.
describe.each(['light', 'dark'] as const)('the default theme, %s', (mode) => {
  const colors = defaultTheme[mode];
  it.each(['bg', 'headerBg', 'rowHover', 'rowStripe', 'rowSelected', 'menuBg', 'inputBg'] as const)('muted text is readable on %s', (surface) => {
    expect(contrast(colors.textMuted, colors[surface])).toBeGreaterThanOrEqual(4.5);
  });
});
