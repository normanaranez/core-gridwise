const warned = new Set<string>();

declare const process: { env: { NODE_ENV?: string } };

// Bundlers replace exactly `process.env.NODE_ENV`, so it must be written out in full: read any other way it is never
// 'production' in a browser, where `process` doesn't exist. Unreplaced there, it throws, and we stay silent.
const isDev = (): boolean => {
  try {
    return process.env.NODE_ENV !== 'production';
  } catch {
    return false;
  }
};

/** Logs `message` once per page load, in development only. */
export function warnOnce(message: string): void {
  if (warned.has(message) || !isDev()) return;
  warned.add(message);
  console.warn(message);
}

/** Test helper: forget which warnings were logged. */
export function resetWarnings(): void {
  warned.clear();
}
