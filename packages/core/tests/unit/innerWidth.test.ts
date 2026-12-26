import { innerWidth } from '../../src/features/resize/innerWidth';

const element = (clientWidth: number, probeWidth: number) => {
  const el = document.createElement('div');
  Object.defineProperty(el, 'clientWidth', { configurable: true, value: clientWidth });
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ width: probeWidth } as DOMRect);
  return el;
};
afterEach(() => vi.restoreAllMocks());

test('a fractional width is floored, even when clientWidth rounds it up', () => {
  expect(innerWidth(element(1858, 1857.35))).toBe(1857);
});

test('without layout it falls back to clientWidth', () => {
  expect(innerWidth(element(640, 0))).toBe(640);
});

test('the probe element is removed again', () => {
  const el = element(100, 100);
  innerWidth(el);
  expect(el.childElementCount).toBe(0);
});
