const pad = (n: number, length = 2) => String(n).padStart(length, '0');

/** The local calendar day as `YYYY-MM-DD`, or '' for an invalid date. `toISOString()` gives the UTC day, which can differ. */
export function localDay(d: Date): string {
  return Number.isNaN(d.getTime()) ? '' : `${pad(d.getFullYear(), 4)}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Text for a date in a file: the local day at local midnight (a date without a time), else the exact moment in UTC. */
export function dateToText(d: Date): string {
  if (Number.isNaN(d.getTime())) return '';
  const midnight = !d.getHours() && !d.getMinutes() && !d.getSeconds() && !d.getMilliseconds();
  return midnight ? localDay(d) : d.toISOString();
}
