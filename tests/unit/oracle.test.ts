import { describe, expect, it } from 'vitest';
import { buildOraclePrompt, fallbackLines, sanitizeLines } from '@/ai/oracle';

describe('sanitizeLines', () => {
  it('strips markdown, bullets and wrapping quotes', () => {
    expect(sanitizeLines(['**Shift** the `world`.', '- "Breathe."', ''])).toEqual([
      'Shift the world.',
      'Breathe.',
    ]);
  });

  it('caps line count and length', () => {
    const lines = sanitizeLines(['a'.repeat(200), 'two', 'three', 'four', 'five']);
    expect(lines).toHaveLength(4);
    expect(lines[0].length).toBeLessThanOrEqual(70);
    expect(lines[0].endsWith('…')).toBe(true);
  });

  it('returns an empty array for blank input', () => {
    expect(sanitizeLines(['', '   ', '###'])).toEqual([]);
  });
});

describe('fallbackLines', () => {
  const base = {
    levelName: 'The Frozen Archive',
    deaths: 0,
    shards: 0,
    shardsTotal: 3,
    timeSec: 10,
  };

  it('acknowledges full shard collection', () => {
    expect(fallbackLines({ ...base, shards: 3 }).join(' ')).toMatch(/shard|gate/i);
  });

  it('offers coach lines after repeated deaths', () => {
    const lines = fallbackLines({ ...base, deaths: 4 });
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.join(' ')).toMatch(/shift|pattern|Breathe/i);
  });

  it('always returns at least one line', () => {
    expect(fallbackLines(base).length).toBeGreaterThan(0);
  });
});

describe('buildOraclePrompt', () => {
  it('includes level context and hints', () => {
    const prompt = buildOraclePrompt(
      { levelName: 'First Steps', deaths: 2, shards: 1, shardsTotal: 3, timeSec: 45 },
      ['Check the block colour'],
    );
    expect(prompt).toContain('First Steps');
    expect(prompt).toContain('Shards: 1/3');
    expect(prompt).toContain('Check the block colour');
  });
});
