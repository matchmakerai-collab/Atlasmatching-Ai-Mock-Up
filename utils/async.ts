/** Resolves after `ms` milliseconds. */
export const wait = (ms: number): Promise<void> =>
  new Promise(resolve => setTimeout(resolve, ms));

/** Resolves with `value` after `ms` milliseconds (simulates a network round trip). */
export const resolveAfter = <T>(value: T, ms: number): Promise<T> =>
  new Promise(resolve => setTimeout(() => resolve(value), ms));
