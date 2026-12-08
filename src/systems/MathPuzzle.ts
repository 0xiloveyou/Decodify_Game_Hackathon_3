import type { Difficulty } from '@/types';

/**
 * Pure saw-lock puzzle generator.
 *
 * The math is always local and deterministic for a given seed. The UI and the
 * gate entity only consume this shape, so the generator can be tested without
 * Phaser, a browser or the AI gateway.
 */

export type PuzzleTopic = 'add' | 'mul' | 'mix' | 'equation';

export interface MathPuzzle {
  question: string;
  answer: number;
  /** Empty on Hard, where the player types the answer instead. */
  choices: number[];
  /** null = untimed (Easy). */
  timeLimitSec: number | null;
}

type Family = 'add' | 'sub' | 'mul' | 'addSub' | 'missing' | 'paren' | 'mulSub' | 'equation';

/** mulberry32: tiny, deterministic, good enough for puzzle variation. */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function int(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function pick<T>(rng: () => number, values: readonly T[]): T {
  return values[Math.floor(rng() * values.length)] as T;
}

function shuffle<T>(rng: () => number, values: T[]): T[] {
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [values[i], values[j]] = [values[j] as T, values[i] as T];
  }
  return values;
}

function familyFor(difficulty: Difficulty, topic: PuzzleTopic, rng: () => number): Family {
  if (difficulty === 'easy') return pick(rng, ['add', 'sub'] as const);

  if (difficulty === 'normal') {
    if (topic === 'add') return pick(rng, ['addSub', 'missing'] as const);
    if (topic === 'mul') return 'mul';
    if (topic === 'equation') return 'missing';
    return pick(rng, ['mul', 'addSub', 'missing'] as const);
  }

  if (topic === 'add') return pick(rng, ['missing', 'equation'] as const);
  if (topic === 'mul') return 'mulSub';
  if (topic === 'equation') return 'equation';
  return pick(rng, ['paren', 'mulSub', 'equation'] as const);
}

function plausibleWrongAnswers(answer: number, rng: () => number): number[] {
  const candidates = new Set<number>();
  for (const delta of [1, -1, 2, -2, 3, -3]) {
    const value = answer + delta;
    if (value >= 0) candidates.add(value);
  }

  const digits = String(Math.abs(answer));
  if (digits.length === 2) {
    const swapped = Number(`${digits[1]}${digits[0]}`);
    if (swapped !== answer) candidates.add(swapped);
  }

  candidates.delete(answer);
  const pool = shuffle(rng, [...candidates]);
  while (pool.length < 3) {
    const value = Math.max(0, answer + int(rng, -6, 6));
    if (value !== answer && !pool.includes(value)) pool.push(value);
  }
  return pool.slice(0, 3);
}

function choicesFor(answer: number, rng: () => number): number[] {
  return shuffle(rng, [answer, ...plausibleWrongAnswers(answer, rng)]);
}

function makePuzzle(
  difficulty: Difficulty,
  family: Family,
  rng: () => number,
): Omit<MathPuzzle, 'choices' | 'timeLimitSec'> {
  if (difficulty === 'easy') {
    if (family === 'sub') {
      const a = int(rng, 1, 20);
      const b = int(rng, 1, a);
      return { question: `${a} - ${b}`, answer: a - b };
    }
    const a = int(rng, 1, 20);
    const b = int(rng, 1, 20);
    return { question: `${a} + ${b}`, answer: a + b };
  }

  if (difficulty === 'normal') {
    if (family === 'mul') {
      const a = int(rng, 2, 12);
      const b = int(rng, 2, 12);
      return { question: `${a} × ${b}`, answer: a * b };
    }
    if (family === 'missing') {
      const b = int(rng, 2, 12);
      const answer = int(rng, 2, 20);
      return { question: `? + ${b} = ${answer + b}`, answer };
    }
    const a = int(rng, 5, 25);
    const b = int(rng, 5, 25);
    const c = int(rng, 1, Math.min(10, a + b));
    return { question: `${a} + ${b} - ${c}`, answer: a + b - c };
  }

  if (family === 'paren') {
    const a = int(rng, 2, 9);
    const b = int(rng, 2, 9);
    const c = int(rng, 2, 4);
    return { question: `(${a} + ${b}) × ${c}`, answer: (a + b) * c };
  }
  if (family === 'mulSub') {
    const a = int(rng, 2, 9);
    const b = int(rng, 2, 9);
    const c = int(rng, 1, a * b - 1);
    return { question: `${a} × ${b} - ${c}`, answer: a * b - c };
  }
  const coefficient = int(rng, 2, 6);
  const answer = int(rng, 1, 9);
  const add = int(rng, 1, 15);
  return {
    question: `${coefficient}x + ${add} = ${coefficient * answer + add}`,
    answer,
  };
}

function parseTopic(topic: string | undefined): PuzzleTopic {
  if (topic === 'add' || topic === 'mul' || topic === 'equation') return topic;
  return 'mix';
}

export function generateMathPuzzle(
  difficulty: Difficulty,
  seed: number,
  topic?: string,
): MathPuzzle {
  const rng = mulberry32(seed);
  const family = familyFor(difficulty, parseTopic(topic), rng);
  const base = makePuzzle(difficulty, family, rng);
  const timed = difficulty !== 'easy';
  return {
    ...base,
    choices: difficulty === 'hard' ? [] : choicesFor(base.answer, rng),
    timeLimitSec: timed ? (difficulty === 'hard' ? 20 : 30) : null,
  };
}

/** Wrong answers lock the saws for 2 s; Hard adds a third second. */
export function puzzleLockoutMs(difficulty: Difficulty): number {
  return difficulty === 'hard' ? 3000 : 2000;
}
