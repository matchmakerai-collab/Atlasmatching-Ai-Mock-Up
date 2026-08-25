/** Random integer in [0, maxExclusive). */
export const randomInt = (maxExclusive: number): number =>
  Math.floor(Math.random() * maxExclusive);

/** Random integer in [min, max] inclusive. */
export const randomBetween = (min: number, max: number): number =>
  min + randomInt(max - min + 1);

export const randomItem = <T>(items: readonly T[]): T => items[randomInt(items.length)];
