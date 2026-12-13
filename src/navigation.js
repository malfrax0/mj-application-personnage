export function wrappedIndex(index, offset, count) {
  if (!count) return 0;
  return ((index + offset) % count + count) % count;
}

export function swipeOffset(start, end) {
  if (!start || !end) return 0;
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  if (Math.abs(dx) < 60 || Math.abs(dx) <= Math.abs(dy) * 1.5) return 0;
  return dx < 0 ? 1 : -1;
}
