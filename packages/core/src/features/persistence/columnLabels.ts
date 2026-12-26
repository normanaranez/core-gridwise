/**
 * `labels` with column `id` renamed to `label`. A missing or empty label, or the column's own title (`original`), removes
 * the entry. Returns `undefined` when none is left, and `labels` itself when nothing changes.
 */
export function setColumnLabel(
  labels: Record<string, string> | undefined,
  id: string,
  label: string | undefined,
  original: string,
): Record<string, string> | undefined {
  const text = label?.trim();
  const next = text && text !== original.trim() ? text : undefined;
  if (labels?.[id] === next) return labels;
  if (next !== undefined) return { ...labels, [id]: next };
  const { [id]: _removed, ...rest } = labels ?? {};
  return Object.keys(rest).length ? rest : undefined;
}
