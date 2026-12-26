/** The ids in a new order: the photo at `from` moves to place `to` (both 0-based). */
export function moved(ids: readonly string[], from: number, to: number): string[] {
  const next = [...ids];
  const [item] = next.splice(from, 1);
  if (item === undefined || to < 0 || to >= ids.length) return [...ids];
  next.splice(to, 0, item);
  return next;
}
