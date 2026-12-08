import { describe, expect, it } from 'vitest';
import { isGeneratedLevel } from '@/ai/levelGen';
import { proceduralLevel } from '@/ai/proceduralLevel';
import { validateLevel } from '@/utils/validateLevel';

describe('proceduralLevel', () => {
  it('is deterministic for a seed', () => {
    expect(proceduralLevel(20260101)).toEqual(proceduralLevel(20260101));
  });

  it('always passes level validation across many seeds', () => {
    for (let seed = 0; seed < 40; seed++) {
      const level = proceduralLevel(seed * 7919 + 1);
      const { errors } = validateLevel(level, `daily-${seed}`);
      expect(errors).toEqual([]);
    }
  });

  it('has three shards and a gate that needs them', () => {
    const level = proceduralLevel(42);
    const shards = (level.objects ?? []).filter((object) => object.type === 'item.shard');
    const gate = (level.objects ?? []).find((object) => object.type === 'gate.cipher');
    expect(shards).toHaveLength(3);
    expect(gate?.requires).toBe(3);
  });
});

describe('isGeneratedLevel', () => {
  it('accepts a well-formed generated level', () => {
    expect(isGeneratedLevel(proceduralLevel(7))).toBe(true);
  });

  it('rejects unknown entity types', () => {
    const level = proceduralLevel(7);
    const bad = { ...level, objects: [...(level.objects ?? []), { type: 'boss.moon', x: 1, y: 1 }] };
    expect(isGeneratedLevel(bad)).toBe(false);
  });

  it('rejects a level with no goal', () => {
    const level = proceduralLevel(7);
    const bad = {
      ...level,
      objects: (level.objects ?? []).filter((object) => object.type !== 'goal'),
    };
    expect(isGeneratedLevel(bad)).toBe(false);
  });

  it('rejects ragged maps and garbage input', () => {
    const level = proceduralLevel(7);
    expect(isGeneratedLevel({ ...level, map: ['###', '##'] })).toBe(false);
    expect(isGeneratedLevel(null)).toBe(false);
    expect(isGeneratedLevel('level')).toBe(false);
  });
});
