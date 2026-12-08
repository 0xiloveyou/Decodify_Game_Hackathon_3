import { aiStatus } from '@/ai/aiStatus';
import { loadCachedLevel, saveCachedLevel } from '@/ai/cache';
import { askJson } from '@/ai/client';
import { proceduralLevel } from '@/ai/proceduralLevel';
import { validateLevel } from '@/utils/validateLevel';
import type { LevelDef } from '@/types';

const ALLOWED_TYPES = new Set([
  'coin',
  'item.shard',
  'gate.cipher',
  'checkpoint.terminal',
  'enemy.walker',
  'enemy.glitch',
  'npc.oracle',
  'goal',
]);

const MAX_WIDTH = 120;
const MAX_HEIGHT = 17;
const MAX_OBJECTS = 80;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Strict guard for model-generated levels: shape, size, entity whitelist, then
 * the same structural validator the hand-authored levels use. Anything odd is
 * rejected so the procedural fallback takes over.
 */
export function isGeneratedLevel(value: unknown): value is LevelDef {
  if (!isRecord(value)) return false;
  if (typeof value.id !== 'string' || !value.id.trim()) return false;
  if (typeof value.name !== 'string' || !value.name.trim()) return false;
  if (typeof value.world !== 'number' || !Number.isFinite(value.world)) return false;

  if (!Array.isArray(value.map) || value.map.length === 0 || value.map.length > MAX_HEIGHT) {
    return false;
  }
  if (value.map.some((row) => typeof row !== 'string')) return false;
  const width = (value.map[0] as string).length;
  if (width === 0 || width > MAX_WIDTH) return false;
  if (value.map.some((row) => row.length !== width)) return false;

  if (!isRecord(value.legend)) return false;
  const start = value.playerStart;
  if (!isRecord(start) || typeof start.x !== 'number' || typeof start.y !== 'number') {
    return false;
  }

  if (!Array.isArray(value.objects) || value.objects.length > MAX_OBJECTS) return false;
  let hasGoal = false;
  for (const object of value.objects) {
    if (!isRecord(object)) return false;
    if (typeof object.type !== 'string' || !ALLOWED_TYPES.has(object.type)) return false;
    if (typeof object.x !== 'number' || typeof object.y !== 'number') return false;
    if (object.type === 'goal') hasGoal = true;
  }
  if (!hasGoal) return false;

  return validateLevel(value).errors.length === 0;
}

export interface DailyResult {
  level: LevelDef;
  source: 'ai' | 'procedural';
}

const SYSTEM_PROMPT = [
  'You generate ONE playable 2D platformer level as JSON.',
  'Use only these object types: coin, item.shard, gate.cipher, checkpoint.terminal, enemy.walker, enemy.glitch, npc.oracle, goal.',
  'Legend keys are single characters mapping to solid, oneway, spike, spring, phaseA, phaseB.',
  'Ground must be reachable and rectangular. Always include exactly one goal object.',
  'Output JSON only, no markdown.',
  'Shape example: {"id":"daily","world":0,"name":"Daily Cipher","theme":"frost","playerStart":{"x":2,"y":12},"legend":{"#":"solid","=":"oneway"},"map":["########","#......#","########"],"objects":[{"type":"coin","x":3,"y":1},{"type":"goal","x":6,"y":1}]}',
].join('\n');

/** Today's seed, `YYYYMMDD`, in local time. */
export function dailySeed(date = new Date()): number {
  return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
}

/**
 * Try the model, then always fall back to a deterministic procedural level.
 * Never throws and never leaves the caller without a playable level.
 */
export async function generateDailyLevel(seed = dailySeed()): Promise<DailyResult> {
  const cached = loadCachedLevel(seed, isGeneratedLevel);
  if (cached) return { level: cached, source: 'ai' };

  const online = await aiStatus.probe();
  if (!online) return { level: proceduralLevel(seed), source: 'procedural' };

  const prompt = `Generate a short frost-themed platformer level for seed ${seed}. Width 40-80, height 12-16.`;

  try {
    let generated = await askJson(prompt, isGeneratedLevel, {
      temperature: 0.8,
      system: SYSTEM_PROMPT,
    });

    // One retry with a simpler brief; the guard already rejected the shape.
    if (!generated) {
      generated = await askJson(
        `${prompt} The previous attempt was invalid. Return a simpler level: flat floor, 3 shards, one gate, one goal.`,
        isGeneratedLevel,
        { temperature: 0.5, system: SYSTEM_PROMPT },
      );
    }

    if (generated) {
      saveCachedLevel(seed, generated);
      return { level: generated, source: 'ai' };
    }
  } catch {
    // fall through
  }

  return { level: proceduralLevel(seed), source: 'procedural' };
}
