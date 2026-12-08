import { seededRandom } from '@/utils/math';
import type { LevelDef, SpawnSpec } from '@/types';

const WIDTH = 64;
const HEIGHT = 15;

/**
 * Deterministic offline Daily Cipher.
 *
 * Built on a guaranteed-flat floor with reachable ledges, so it always passes
 * `validateLevel` and is always beatable without a model or network.
 */
export function proceduralLevel(seed: number): LevelDef {
  const rand = seededRandom(seed >>> 0);
  const grid = Array.from({ length: HEIGHT }, () => Array.from({ length: WIDTH }, () => '.'));

  for (let x = 0; x < WIDTH; x++) {
    grid[13][x] = '#';
    grid[14][x] = '#';
  }

  const platformX = 12 + Math.floor(rand() * 6) * 2;
  for (let x = platformX; x < platformX + 4; x++) grid[11][x] = '=';

  // A flavour-only encrypted wall; never required to finish.
  if (Math.floor(rand() * 2) === 1) {
    for (let y = 10; y <= 12; y++) grid[y][32] = 'A';
  }

  const objects: SpawnSpec[] = [
    {
      type: 'npc.oracle',
      x: 4,
      y: 12,
      name: 'ORACLE',
      lines: ['A fresh cipher today.', 'The seeded path is stable.', 'Three shards, one gate.'],
    },
    { type: 'item.shard', x: 7, y: 12 },
    { type: 'item.shard', x: platformX + 1, y: 10 },
    { type: 'item.shard', x: 46, y: 12 },
    { type: 'checkpoint.terminal', x: 26, y: 12 },
    { type: 'gate.cipher', x: 50, y: 12, requires: 3 },
    { type: 'goal', x: 60, y: 12 },
  ];

  const coinCount = 5 + Math.floor(rand() * 4);
  for (let i = 0; i < coinCount; i++) {
    objects.push({ type: 'coin', x: 8 + i * 4, y: 12 });
  }

  if (Math.floor(rand() * 2) === 1) {
    objects.push({ type: 'enemy.glitch', x: 36, y: 12 });
  } else {
    objects.push({ type: 'enemy.walker', x: 36, y: 12 });
  }

  return {
    id: 'daily',
    world: 0,
    name: 'Daily Cipher',
    theme: 'frost',
    playerStart: { x: 2, y: 12 },
    legend: { '#': 'solid', '=': 'oneway', A: 'phaseA', B: 'phaseB' },
    hint: 'Today\u2019s cipher was generated deterministically. Beat it as fast as you can.',
    map: grid.map((row) => row.join('')),
    objects,
  };
}
