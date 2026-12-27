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

  async getItem(key: string): Promise<string | null> {
    if (!this.storage) {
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
      return;
    }
    try {
      this.storage.setItem(this.fullKey(key), value);
    } catch {
      await this.fallback.setItem(key, value);
    }
  }

  async removeItem(key: string): Promise<void> {
    if (!this.storage) {
      await this.fallback.removeItem(key);
      return;
    }
    try {
      this.storage.removeItem(this.fullKey(key));
    } catch {
      await this.fallback.removeItem(key);
    }
  }

  async listKeys(prefix: string = ''): Promise<string[]> {
    if (!this.storage) {
      return this.fallback.listKeys(prefix);
    }
    try {
      const targetPrefix = this.fullKey(prefix);
      const keys: string[] = [];
      for (let i = 0; i < this.storage.length; i += 1) {
        const key = this.storage.key(i);
        if (key && key.startsWith(targetPrefix)) {
          keys.push(key.slice(this.prefix.length));
        }
      }
      return keys.sort();
    } catch {
      return this.fallback.listKeys(prefix);
    }
  }
}
