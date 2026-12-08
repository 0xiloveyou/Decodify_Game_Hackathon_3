import { describe, expect, it } from 'vitest';
import { computeRank } from '@/systems/Rank';

describe('computeRank', () => {
  it('gives a C for an incomplete run', () => {
    expect(
      computeRank({ complete: false, deaths: 0, shards: 3, shardsTotal: 3, timeMs: 1 }),
    ).toBe('C');
  });

  it('rewards a fast, clean, fully-collected run', () => {
    expect(
      computeRank({ complete: true, deaths: 0, shards: 3, shardsTotal: 3, timeMs: 20_000 }),
    ).toBe('S');
  });

  it('drops a rank when deaths pile up', () => {
    const clean = computeRank({
      complete: true,
      deaths: 0,
      shards: 0,
      shardsTotal: 3,
      timeMs: 90_000,
    });
    const messy = computeRank({
      complete: true,
      deaths: 4,
      shards: 0,
      shardsTotal: 3,
      timeMs: 90_000,
    });
    expect(messy).not.toBe(clean);
    expect(['B', 'C']).toContain(messy);
  });

  it('does not divide by zero when the level has no shards', () => {
    expect(
      computeRank({ complete: true, deaths: 0, shards: 0, shardsTotal: 0, timeMs: 30_000 }),
    ).toBe('S');
  });
});
