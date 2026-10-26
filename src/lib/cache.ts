/**
 * High-performance server-side in-memory cache with tag-based invalidation.
 * Reduces database load and roundtrips for directory summaries, statistics, and daily trackers.
 */

type CacheEntry<T> = {
  data: T;
  expiresAt: number;
  tags: string[];
};

const store = new Map<string, CacheEntry<unknown>>();

export async function cachedQuery<T>(
  key: string,
  fn: () => Promise<T>,
  options: { ttlSeconds?: number; tags?: string[] } = {}
): Promise<T> {
  const now = Date.now();
  const entry = store.get(key) as CacheEntry<T> | undefined;

  if (entry && entry.expiresAt > now) {
    return entry.data;
  }

  const data = await fn();
  const ttl = (options.ttlSeconds ?? 30) * 1000;

  store.set(key, {
    data,
    expiresAt: now + ttl,
    tags: options.tags ?? [],
  });

  return data;
}

export function invalidateCacheTag(...tags: string[]) {
  const tagSet = new Set(tags);
  for (const [key, entry] of store.entries()) {
    if (entry.tags.some((t) => tagSet.has(t))) {
      store.delete(key);
    }
  }
}

export function clearCache() {
  store.clear();
}
