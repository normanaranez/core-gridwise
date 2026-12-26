/**
 * The whole pixels a scroll element's content can fill without overflowing. `clientWidth` rounds, sometimes up: at 150%
 * display scale a 17.33px scrollbar leaves e.g. 1857.35px, which it reports as 1858, and columns fitted to that showed
 * a horizontal scrollbar. A block child's width is the unrounded inner width.
 */
export function innerWidth(el: HTMLElement): number {
  const probe = el.appendChild(document.createElement('div'));
  const width = probe.getBoundingClientRect().width;
  probe.remove();
  // No box means no layout (jsdom): fall back to the rounded width.
  return width > 0 ? Math.floor(width) : el.clientWidth;
}
