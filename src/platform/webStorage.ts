import type { StorageAdapter } from './types';

export const DEFAULT_STORAGE_PREFIX = 'pfoten-und-pfade:';

export class MemoryStorageAdapter implements StorageAdapter {
  private readonly store = new Map<string, string>();

  async getItem(key: string): Promise<string | null> {
    return this.store.get(key) ?? null;
  }

  async setItem(key: string, value: string): Promise<void> {
    this.store.set(key, value);
  }

  async removeItem(key: string): Promise<void> {
    this.store.delete(key);
  }

  async listKeys(prefix: string = ''): Promise<string[]> {
    const keys: string[] = [];
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        keys.push(key);
      }
    }
    return keys.sort();
  }
}

export interface StorageLike {
  readonly length: number;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  key(index: number): string | null;
}

export class WebStorageAdapter implements StorageAdapter {
  private readonly storage: StorageLike | null;
  private readonly prefix: string;
  private readonly fallback = new MemoryStorageAdapter();
  private readonly fallbackKeys = new Set<string>();

  constructor(storage?: StorageLike | null, prefix: string = DEFAULT_STORAGE_PREFIX) {
    this.prefix = prefix;
    if (storage !== undefined) {
      this.storage = storage;
      return;
    }
    try {
      this.storage = typeof window !== 'undefined' ? window.localStorage : null;
    } catch {
      this.storage = null;
    }
  }

  private fullKey(key: string): string {
    return `${this.prefix}${key}`;
  }

  /** True when at least one write fell back to memory because persistent storage threw. */
  hasFallbackData(): boolean {
    return this.fallbackKeys.size > 0;
  }

  async getItem(key: string): Promise<string | null> {
    if (!this.storage || this.fallbackKeys.has(key)) {
      return this.fallback.getItem(key);
    }
    try {
      return this.storage.getItem(this.fullKey(key));
    } catch {
      return this.fallback.getItem(key);
    }
  }

  async setItem(key: string, value: string): Promise<void> {
    if (!this.storage) {
      await this.fallback.setItem(key, value);
      this.fallbackKeys.add(key);
      return;
    }
    try {
      this.storage.setItem(this.fullKey(key), value);
      this.fallbackKeys.delete(key);
      await this.fallback.removeItem(key);
    } catch {
      await this.fallback.setItem(key, value);
      this.fallbackKeys.add(key);
    }
  }

  async removeItem(key: string): Promise<void> {
    await this.fallback.removeItem(key);
    if (!this.storage) {
      this.fallbackKeys.delete(key);
      return;
    }
    try {
      this.storage.removeItem(this.fullKey(key));
      this.fallbackKeys.delete(key);
    } catch {
      // Keep fallback suppression tombstone so stale persistent data cannot resurrect
      this.fallbackKeys.add(key);
    }
  }

  async listKeys(prefix: string = ''): Promise<string[]> {
    const merged = new Set<string>(await this.fallback.listKeys(prefix));
    if (this.storage) {
      try {
        const targetPrefix = this.fullKey(prefix);
        const len = this.storage.length;
        for (let i = 0; i < len; i += 1) {
          const key = this.storage.key(i);
          if (key && key.startsWith(targetPrefix)) {
            const shortKey = key.slice(this.prefix.length);
            if (!this.fallbackKeys.has(shortKey)) {
              merged.add(shortKey);
            }
          }
        }
      } catch {
        // Return whatever keys are available in fallback memory
      }
    }
    return Array.from(merged).sort();
  }
}
