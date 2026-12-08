export type Rank = 'S' | 'A' | 'B' | 'C';

export interface RankInput {
  complete: boolean;
  deaths: number;
  shards: number;
  shardsTotal: number;
  timeMs: number;
}

/**
 * Transparent, testable ranking. Collecting shards and finishing quickly helps;
 * each death costs a chunk. Game over is always a C.
 */
export function computeRank(input: RankInput): Rank {
  if (!input.complete) return 'C';

  const ratio = input.shardsTotal > 0 ? Math.min(1, Math.max(0, input.shards / input.shardsTotal)) : 1;
  const timeBonus = Math.max(0, 40 - input.timeMs / 1000 / 3);
  const score = 50 + ratio * 25 + timeBonus - input.deaths * 12;

  if (score >= 95) return 'S';
  if (score >= 80) return 'A';
  if (score >= 60) return 'B';
  return 'C';
}

export const RANK_COLOR: Record<Rank, string> = {
  S: '#ffd166',
  A: '#7ef2d0',
  B: '#8fd3ff',
  C: '#c9d6e8',
};
