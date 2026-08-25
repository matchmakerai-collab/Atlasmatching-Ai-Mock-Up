export type ScoreTone = 'high' | 'medium' | 'low';

export const getScoreTone = (score: number): ScoreTone => {
  if (score < 50) return 'low';
  if (score < 70) return 'medium';
  return 'high';
};

/** Text-only colour for a score, e.g. a large percentage figure. */
const SCORE_TEXT_CLASSES: Record<ScoreTone, string> = {
  high: 'text-green-600',
  medium: 'text-yellow-600',
  low: 'text-red-600',
};

/** Text + surface colours for a score badge. */
const SCORE_BADGE_CLASSES: Record<ScoreTone, string> = {
  high: 'text-green-600 bg-green-50 ring-green-100',
  medium: 'text-yellow-600 bg-yellow-50 ring-yellow-100',
  low: 'text-red-600 bg-red-50 ring-red-100',
};

export const getScoreTextClass = (score: number): string => SCORE_TEXT_CLASSES[getScoreTone(score)];

export const getScoreBadgeClass = (score: number): string => SCORE_BADGE_CLASSES[getScoreTone(score)];

/** Comparator that sorts highest score first. */
export const byScoreDesc = <T extends { score: number }>(a: T, b: T): number => b.score - a.score;
