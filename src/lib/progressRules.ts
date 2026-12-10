// Stars and unlock rules. Pure so they can be tested.

export const MAX_STARS = 3;

/**
 * 3 stars for a clean solve.
 * Using the last (biggest) hint costs one star. Peeking at the solution costs one star.
 * You always get at least 1 star for finishing.
 */
export function computeStars(hintsUsed: number, solutionShown: boolean): number {
  let s = MAX_STARS;
  if (hintsUsed >= 3) s -= 1;
  if (solutionShown) s -= 1;
  return Math.max(1, s);
}

/** First challenge of a group is always open; each next one opens when the previous is solved. */
export function isUnlocked(indexInGroup: number, solvedInGroup: boolean[]): boolean {
  if (indexInGroup === 0) return true;
  return !!solvedInGroup[indexInGroup - 1];
}
