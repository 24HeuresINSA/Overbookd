export function* numberGenerator(
  start: number,
  excludes: number[] = [],
): Generator<number> {
  for (let i = start; ; i++) {
    if (excludes.includes(i)) continue;
    yield i;
  }
}
