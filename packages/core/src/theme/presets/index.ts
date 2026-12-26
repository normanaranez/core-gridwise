import { antdTheme } from './antd.js';
import { bootstrapTheme } from './bootstrap.js';
import { chakraTheme } from './chakra.js';
import { defaultTheme } from './default.js';
import { materialTheme } from './material.js';
import { shadcnTheme } from './shadcn.js';

export { antdTheme, bootstrapTheme, chakraTheme, defaultTheme, materialTheme, shadcnTheme };

/** All built-in theme presets, keyed by name. */
export const themes = {
  default: defaultTheme,
  material: materialTheme,
  antd: antdTheme,
  bootstrap: bootstrapTheme,
  chakra: chakraTheme,
  shadcn: shadcnTheme,
} as const;

export type ThemeName = keyof typeof themes;
