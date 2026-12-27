/**
 * In-memory TTL cache for external API responses.
 * Prevents hammering GitHub/LeetCode APIs on repeated analysis.
 */

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

class InMemoryCache {
  private store = new Map<string, CacheEntry<any>>();
  private defaultTTLMs: number;

  constructor(defaultTTLSeconds = 3600) {
    this.defaultTTLMs = defaultTTLSeconds * 1000;
  }

  get<T>(key: string): T | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.data as T;
  }

  set<T>(key: string, data: T, ttlSeconds?: number): void {
    const ttlMs = ttlSeconds ? ttlSeconds * 1000 : this.defaultTTLMs;
    this.store.set(key, { data, expiresAt: Date.now() + ttlMs });
  }

  delete(key: string): void {
    this.store.delete(key);
  }

  size(): number {
    return this.store.size;
  }
}

// Singleton: 1-hour TTL for GitHub & LeetCode
export const apiCache = new InMemoryCache(3600);
