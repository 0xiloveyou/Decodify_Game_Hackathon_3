import { aiStatus } from '@/ai/aiStatus';
import { askLines } from '@/ai/client';

export interface OracleContext {
  levelName: string;
  deaths: number;
  shards: number;
  shardsTotal: number;
  timeSec: number;
  lastDeathCause?: string;
}

const MAX_LINE = 70;
const MAX_LINES = 4;

/**
 * Clean a model reply into short, safe speech-bubble lines.
 * Pure function so the guard rails are unit-tested without a network.
 */
export function sanitizeLines(lines: readonly string[]): string[] {
  const cleaned: string[] = [];
  for (const raw of lines) {
    const line = raw
      .replace(/```/g, '')
      .replace(/[*_`#>]/g, '')
      .replace(/^[-•\d.)\s]+/, '')
      .replace(/^["'“”‘’]+|["'“”‘’]+$/g, '')
      .trim();
    if (!line) continue;
    const short = line.length > MAX_LINE ? `${line.slice(0, MAX_LINE - 1)}…` : line;
    cleaned.push(short);
    if (cleaned.length >= MAX_LINES) break;
  }
  return cleaned;
}

/** Hand-written, situation-aware lines used whenever the model is unavailable. */
export function fallbackLines(ctx: OracleContext): string[] {
  if (ctx.shardsTotal > 0 && ctx.shards >= ctx.shardsTotal) {
    return ['All shards recovered. The gate remembers you.', 'Move on and decode the Core.'];
  }
  if (ctx.deaths >= 3) {
    return [
      'Falling twice is data. Falling thrice is a pattern.',
      'Check the block colour before you shift.',
      'Breathe. The Archive is not going anywhere.',
    ];
  }
  if (ctx.timeSec > 90) {
    return ['Shards first, style later.', 'The gate counts shards, not seconds.'];
  }
  return [
    `${ctx.levelName} is still encoded.`,
    'Shift reality when the path disappears.',
    'I will keep the lights on. Mostly.',
  ];
}

export function buildOraclePrompt(ctx: OracleContext, hints: readonly string[] = []): string {
  const hintBlock = hints.length > 0 ? `Known hints: ${hints.join(' | ')}` : '';
  return [
    'You are ORACLE, the surviving AI of a frozen archive, speaking to BYTE.',
    'Voice: calm, faintly witty, uses a code pun only occasionally.',
    'Write exactly 3 short lines, each 12 words or fewer, no markdown.',
    `Level: ${ctx.levelName}. Deaths: ${ctx.deaths}. Shards: ${ctx.shards}/${ctx.shardsTotal}. Time: ${Math.round(ctx.timeSec)}s.`,
    ctx.lastDeathCause ? `Last death: ${ctx.lastDeathCause}.` : '',
    hintBlock,
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Ask the model for lines, falling back cleanly. Never throws, never waits on a
 * slow gateway: if the probe says offline we do not even call the model.
 */
export async function getOracleLines(
  ctx: OracleContext,
  hints: readonly string[] = [],
): Promise<string[]> {
  const online = aiStatus.online ?? (await aiStatus.probe());
  if (!online) return ctx.deaths >= 3 && hints.length > 0 ? [...hints] : fallbackLines(ctx);

  const reply = await askLines(
    buildOraclePrompt(ctx, hints),
    { temperature: 0.7, system: 'Reply with 3 short lines. No markdown, no quotes.' },
  );
  const lines = reply ? sanitizeLines(reply) : [];
  if (lines.length > 0) return lines;
  return ctx.deaths >= 3 && hints.length > 0 ? [...hints] : fallbackLines(ctx);
}
