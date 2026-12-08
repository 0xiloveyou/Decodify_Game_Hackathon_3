const CACHE_KEY = 'decodify.daily.cache.v1';

interface CachedLevel {
  seed: number;
  level: unknown;
}

/** Store the last good AI level so the next visit starts instantly. */
export function saveCachedLevel(seed: number, level: unknown): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const payload: CachedLevel = { seed, level };
    localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Private mode / quota — caching is optional.
  }
}

/** Read the cached level for this seed, or null. Never throws. */
export function loadCachedLevel<T>(seed: number, guard: (value: unknown) => value is T): T | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedLevel>;
    if (parsed.seed !== seed) return null;
    return guard(parsed.level) ? parsed.level : null;
  } catch {
    return null;
  }
}
