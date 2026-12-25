export function formatProductCount(count: number): string {
  return count === 1 ? "1 produto" : `${count} produtos`;
}
