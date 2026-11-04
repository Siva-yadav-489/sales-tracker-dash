/**
 * High-performance server-side in-memory cache with tag-based invalidation.
 * Bounded with maximum entry limits to prevent unbounded memory growth and DoS.
 */

type CacheEntry<T> = {
  data: T;
  expiresAt: number;
  tags: string[];
};

const MAX_CACHE_ENTRIES = 500;
const store = new Map<string, CacheEntry<unknown>>();

function evictExpiredOrOldest(now: number) {
  // First pass: remove any entries that have already expired
  for (const [key, entry] of store.entries()) {
    if (entry.expiresAt <= now) {
      store.delete(key);
    }
  }

  // Second pass: if still at or exceeding capacity, evict oldest entries
  while (store.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = store.keys().next().value;
    if (!oldestKey) break;
    store.delete(oldestKey);
  }
}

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

  if (store.size >= MAX_CACHE_ENTRIES) {
    evictExpiredOrOldest(now);
  }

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
