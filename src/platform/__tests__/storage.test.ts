import { describe, expect, it } from 'vitest';
import {
  DEFAULT_STORAGE_PREFIX,
  MemoryStorageAdapter,
  WebStorageAdapter,
  type StorageLike,
} from '../webStorage';

function createMockStorage(): StorageLike & { raw: Map<string, string> } {
  const raw = new Map<string, string>();
  return {
    raw,
    get length() {
      return raw.size;
    },
    getItem(key: string) {
      return raw.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      raw.set(key, value);
    },
    removeItem(key: string) {
      raw.delete(key);
    },
    key(index: number) {
      return Array.from(raw.keys())[index] ?? null;
    },
  };
}

describe('storage adapters', () => {
  it('stores, lists, and removes values in MemoryStorageAdapter', async () => {
    const adapter = new MemoryStorageAdapter();

    await adapter.setItem('slot:2', 'data-2');
    await adapter.setItem('slot:1', 'data-1');
    await adapter.setItem('settings:audio', 'muted');

    expect(await adapter.getItem('slot:1')).toBe('data-1');
    expect(await adapter.getItem('missing')).toBeNull();
    expect(await adapter.listKeys('slot:')).toEqual(['slot:1', 'slot:2']);

    await adapter.removeItem('slot:1');
    expect(await adapter.getItem('slot:1')).toBeNull();
    expect(await adapter.listKeys('slot:')).toEqual(['slot:2']);
  });

  it('namespaces keys inside WebStorageAdapter without leaking unprefixed keys', async () => {
    const mock = createMockStorage();
    mock.raw.set('other-app:key', 'keep-me');

    const adapter = new WebStorageAdapter(mock);
    await adapter.setItem('slot:1', '{"day":1}');
    await adapter.setItem('slot:2', '{"day":3}');
    await adapter.setItem('prefs', 'ok');

    expect(mock.raw.has(`${DEFAULT_STORAGE_PREFIX}slot:1`)).toBe(true);
    expect(await adapter.getItem('slot:1')).toBe('{"day":1}');
    expect(await adapter.listKeys('slot:')).toEqual(['slot:1', 'slot:2']);
    expect(await adapter.listKeys()).toEqual(['prefs', 'slot:1', 'slot:2']);

    await adapter.removeItem('slot:2');
    expect(await adapter.getItem('slot:2')).toBeNull();
    expect(mock.raw.get('other-app:key')).toBe('keep-me');
  });
});
