export function getBalancedGridCols(count: number): string {
  if (count === 1) return 'max-w-xl';
  if (count === 2 || count === 4) return 'sm:grid-cols-2';
  return 'sm:grid-cols-2 lg:grid-cols-3';
}
