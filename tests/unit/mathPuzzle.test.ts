import { describe, expect, it } from 'vitest';
import {
  generateMathPuzzle,
  puzzleLockoutMs,
  type MathPuzzle,
} from '@/systems/MathPuzzle';
import type { Difficulty } from '@/types';

const DIFFICULTIES: readonly Difficulty[] = ['easy', 'normal', 'hard'];

function numbersIn(question: string): number[] {
  return [...question.matchAll(/\d+/g)].map((match) => Number(match[0]));
}

describe('generateMathPuzzle', () => {
  it('is deterministic for the same difficulty, seed and topic', () => {
    for (const difficulty of DIFFICULTIES) {
      const a = generateMathPuzzle(difficulty, 12345, 'mix');
      const b = generateMathPuzzle(difficulty, 12345, 'mix');
      expect(a).toEqual(b);
    }
  });

  it('produces variety across seeds', () => {
    const questions = new Set(
      Array.from({ length: 12 }, (_, seed) => generateMathPuzzle('normal', seed, 'mix').question),
    );
    expect(questions.size).toBeGreaterThan(1);
  });

  it('keeps Easy numbers at 1-20 with no negatives', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const puzzle = generateMathPuzzle('easy', seed * 97, 'add');
      expect(puzzle.timeLimitSec).toBeNull();
      expect(puzzle.choices).toHaveLength(4);
      expect(Number.isInteger(puzzle.answer)).toBe(true);
      expect(puzzle.answer).toBeGreaterThanOrEqual(0);
      for (const value of numbersIn(puzzle.question)) {
        expect(value).toBeGreaterThanOrEqual(1);
        expect(value).toBeLessThanOrEqual(20);
      }
    }
  });

  it('includes the answer once and only unique choices for Easy/Normal', () => {
    for (const difficulty of ['easy', 'normal'] as const) {
      for (let seed = 1; seed <= 40; seed++) {
        const puzzle = generateMathPuzzle(difficulty, seed + 800, 'mix');
        expect(puzzle.choices).toHaveLength(4);
        expect(new Set(puzzle.choices).size).toBe(4);
        expect(puzzle.choices.filter((choice) => choice === puzzle.answer)).toHaveLength(1);
        expect(puzzle.choices.every(Number.isInteger)).toBe(true);
      }
    }
  });

  it('uses a 30 s limit on Normal and a 20 s limit on Hard', () => {
    expect(generateMathPuzzle('normal', 3).timeLimitSec).toBe(30);
    expect(generateMathPuzzle('hard', 3).timeLimitSec).toBe(20);
  });

  it('asks Hard for a typed integer with no choice buttons', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const puzzle: MathPuzzle = generateMathPuzzle('hard', seed, 'mix');
      expect(puzzle.choices).toEqual([]);
      expect(puzzle.answer).toBeGreaterThanOrEqual(0);
      expect(Number.isInteger(puzzle.answer)).toBe(true);
    }
  });

  it('keeps Hard equations internally consistent', () => {
    const puzzle = generateMathPuzzle('hard', 4242, 'equation');
    const match = /^(\d+)x \+ (\d+) = (\d+)$/.exec(puzzle.question);
    expect(match).not.toBeNull();
    if (!match) return;
    const coefficient = Number(match[1]);
    const add = Number(match[2]);
    const total = Number(match[3]);
    expect(coefficient * puzzle.answer + add).toBe(total);
  });

  it('keeps every difficulty result integer and within the intended content ranges', () => {
    for (let seed = 0; seed < 160; seed++) {
      const easy = generateMathPuzzle('easy', seed, 'mix');
      expect(Number.isInteger(easy.answer)).toBe(true);
      expect(easy.answer).toBeGreaterThanOrEqual(0);
      expect(easy.answer).toBeLessThanOrEqual(40);

      const normal = generateMathPuzzle('normal', seed, 'mix');
      expect(Number.isInteger(normal.answer)).toBe(true);
      expect(normal.choices).toContain(normal.answer);
      expect(new Set(normal.choices).size).toBe(4);

      const hard = generateMathPuzzle('hard', seed, 'mix');
      expect(Number.isInteger(hard.answer)).toBe(true);
      expect(hard.answer).toBeGreaterThanOrEqual(0);
      expect(hard.answer).toBeLessThanOrEqual(72);
    }
  });

  it('changes lockout by difficulty, not by seed', () => {
    expect(puzzleLockoutMs('easy')).toBe(2000);
    expect(puzzleLockoutMs('normal')).toBe(2000);
    expect(puzzleLockoutMs('hard')).toBe(3000);
  });
});
