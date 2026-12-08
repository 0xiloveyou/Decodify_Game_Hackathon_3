import { aiConfigured } from '@/ai/client';
import { bus } from '@/core/EventBus';

/**
 * One-time, non-blocking probe of the optional AI gateway.
 *
 * Judges run without `.env.local` (and the deployed build has no `/llm`
 * proxy), so "offline" is the normal, fully-supported state — not an error.
 * A 3 s timeout keeps the game snappy; every failure is swallowed.
 */
let cached: boolean | null = null;
let inFlight: Promise<boolean> | null = null;

async function runProbe(): Promise<boolean> {
  // No configured gateway: go straight to local mode without a request, so
  // the console stays clean for judges and default deployments.
  if (!aiConfigured()) {
    cached = false;
    bus.emit('ai:status', { online: false });
    return false;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  try {
    const response = await fetch('/llm/v1/models', { signal: controller.signal });
    cached = response.ok;
  } catch {
    cached = false;
  } finally {
    clearTimeout(timeout);
  }
  bus.emit('ai:status', { online: cached === true });
  return cached === true;
}

export const aiStatus = {
  /** Cached result, or null before the first probe finishes. */
  get online(): boolean | null {
    return cached;
  },

  get known(): boolean {
    return cached !== null;
  },

  /** Probe once. Concurrent callers share the same promise. */
  probe(): Promise<boolean> {
    if (cached !== null) return Promise.resolve(cached);
    if (inFlight) return inFlight;
    inFlight = runProbe().finally(() => {
      inFlight = null;
    });
    return inFlight;
  },
};
