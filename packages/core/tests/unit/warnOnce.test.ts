import { resetWarnings, warnOnce } from '../../src/core/warnOnce';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  resetWarnings();
});

test('a message is logged once', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  warnOnce('a');
  warnOnce('a');
  warnOnce('b');
  expect(warn.mock.calls).toEqual([['a'], ['b']]);
});

test('nothing is logged when NODE_ENV is production', () => {
  vi.stubEnv('NODE_ENV', 'production');
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  warnOnce('a');
  expect(warn).not.toHaveBeenCalled();
});
