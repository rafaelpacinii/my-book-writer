export interface Point { x: number; y: number }

const edgeSpeed = (point: number, start: number, end: number) => {
  const edge = Math.min(40, (end - start) / 4);
  if (point < start + edge) return -Math.ceil((start + edge - point) / 3);
  if (point > end - edge) return Math.ceil((point - end + edge) / 3);
  return 0;
};

export function scrollAtEdge(point: Point) {
  for (let node = document.elementFromPoint(point.x, point.y); node; node = node.parentElement) {
    if (!(node instanceof HTMLElement)) continue;
    const { overflowY, overflowX } = getComputedStyle(node);
    const viewport = node === document.scrollingElement;
    const rect = viewport ? new DOMRect(0, 0, innerWidth, innerHeight) : node.getBoundingClientRect();
    const x = viewport || /auto|scroll/.test(overflowX) ? edgeSpeed(point.x, rect.left, rect.right) : 0;
    const y = viewport || /auto|scroll/.test(overflowY) ? edgeSpeed(point.y, rect.top, rect.bottom) : 0;
    const before = [node.scrollLeft, node.scrollTop];
    if (x || y) node.scrollBy({ left: x, top: y, behavior: "instant" });
    if (before[0] !== node.scrollLeft || before[1] !== node.scrollTop) return true;
  }
  return false;
}
