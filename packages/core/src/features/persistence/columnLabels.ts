import type { GridConfig } from '../../types.js';

/**
 * `config` with column `id` renamed to `label`. A missing or empty label, or the column's own title (`original`),
 * restores the column. Returns `config` itself when nothing changes, and leaves `columnLabels` out when it is empty.
 */
export function setColumnLabel(config: GridConfig, id: string, label?: string, original = ''): GridConfig {
  const text = label?.trim();
  const next = text && text !== original.trim() ? text : undefined;
  if (config.columnLabels?.[id] === next) return config;
  const { columnLabels, ...rest } = config;
  if (next !== undefined) return { ...rest, columnLabels: { ...columnLabels, [id]: next } };
  const { [id]: _restored, ...labels } = columnLabels ?? {};
  return Object.keys(labels).length ? { ...rest, columnLabels: labels } : rest;
}
