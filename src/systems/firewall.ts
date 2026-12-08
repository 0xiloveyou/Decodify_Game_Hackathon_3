/** Timing rules for the Firewall hazard, kept Phaser-free and testable. */

export interface FirewallTiming {
  /** Milliseconds the beam is dangerous. */
  on: number;
  /** Milliseconds the beam is safe. */
  off: number;
  /** Shift the whole cycle, in milliseconds. */
  offset?: number;
}

const MIN_PHASE_MS = 200;

function cycle(timing: FirewallTiming): { on: number; off: number; period: number; offset: number } {
  const on = Math.max(MIN_PHASE_MS, timing.on);
  const off = Math.max(MIN_PHASE_MS, timing.off);
  return { on, off, period: on + off, offset: timing.offset ?? 0 };
}

function wrapped(timeMs: number, offset: number, period: number): number {
  return ((timeMs + offset) % period + period) % period;
}

/** True while the beam is on (and therefore lethal). */
export function firewallOnAt(timeMs: number, timing: FirewallTiming): boolean {
  const { on, period, offset } = cycle(timing);
  return wrapped(timeMs, offset, period) < on;
}

/**
 * True during the last `warningMs` of the safe window, i.e. the beam is about
 * to turn on. Used for the amber telegraph flicker.
 */
export function firewallWarningAt(
  timeMs: number,
  timing: FirewallTiming,
  warningMs = 300,
): boolean {
  const { on, period, offset } = cycle(timing);
  const t = wrapped(timeMs, offset, period);
  return t >= on && t >= period - Math.max(0, warningMs);
}

/** How long until the beam next changes state, for optional UI/debug use. */
export function firewallTimeToChange(timeMs: number, timing: FirewallTiming): number {
  const { on, period, offset } = cycle(timing);
  const t = wrapped(timeMs, offset, period);
  return t < on ? on - t : period - t;
}
