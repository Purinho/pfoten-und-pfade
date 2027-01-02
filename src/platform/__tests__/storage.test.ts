import { afterEach, describe, expect, it, vi } from 'vitest';
import { createEmptySave, deserializeSave, serializeSave } from '../../engine/save';
import { WebAudioAdapter } from '../webAudio';
import { WebHapticsAdapter } from '../webHaptics';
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
    expect(adapter.hasFallbackData()).toBe(false);

    await adapter.removeItem('slot:2');
    expect(await adapter.getItem('slot:2')).toBeNull();
    expect(mock.raw.get('other-app:key')).toBe('keep-me');
  });

  it('keeps fallback reads consistent when setItem throws QuotaExceededError', async () => {
    const mock = createMockStorage();
    let failWrites = false;
    const flakyStorage: StorageLike = {
      get length() {
        return mock.length;
      },
      getItem: (key) => mock.getItem(key),
      setItem: (key, value) => {
        if (failWrites) {
          throw new Error('QuotaExceededError');
        }
        mock.setItem(key, value);
      },
      removeItem: (key) => mock.removeItem(key),
      key: (index) => mock.key(index),
    };

    const adapter = new WebStorageAdapter(flakyStorage);
    await adapter.setItem('slot:1', '{"day":1}');
    expect(await adapter.getItem('slot:1')).toBe('{"day":1}');

    // Quota hit: newer write must shadow stale persistent value
    failWrites = true;
    await adapter.setItem('slot:1', '{"day":2}');
    await adapter.setItem('slot:3', '{"day":5}');
    expect(adapter.hasFallbackData()).toBe(true);
    expect(await adapter.getItem('slot:1')).toBe('{"day":2}');
    expect(await adapter.getItem('slot:3')).toBe('{"day":5}');
    expect(await adapter.listKeys('slot:')).toEqual(['slot:1', 'slot:3']);

    // Once space is freed, writing persists again and clears fallback flag
    failWrites = false;
    await adapter.setItem('slot:1', '{"day":3}');
    await adapter.setItem('slot:3', '{"day":6}');
    expect(adapter.hasFallbackData()).toBe(false);
    expect(mock.getItem(`${DEFAULT_STORAGE_PREFIX}slot:1`)).toBe('{"day":3}');

    // Removal clears both fallback and underlying storage
    failWrites = true;
    await adapter.setItem('slot:2', '{"day":9}');
    await adapter.removeItem('slot:2');
    expect(await adapter.getItem('slot:2')).toBeNull();
    expect(adapter.hasFallbackData()).toBe(false);
  });

  it('falls back safely when storage is null or read throws', async () => {
    const nullAdapter = new WebStorageAdapter(null);
    await nullAdapter.setItem('slot:1', 'memory-only');
    expect(await nullAdapter.getItem('slot:1')).toBe('memory-only');
    expect(nullAdapter.hasFallbackData()).toBe(true);

    const broken: StorageLike = {
      get length(): number {
        throw new Error('SecurityError');
      },
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('SecurityError');
      },
      removeItem: () => {
        throw new Error('SecurityError');
      },
      key: () => {
        throw new Error('SecurityError');
      },
    };
    const brokenAdapter = new WebStorageAdapter(broken);
    await brokenAdapter.setItem('slot:2', 'safe');
    expect(await brokenAdapter.getItem('slot:2')).toBe('safe');
    expect(await brokenAdapter.listKeys('slot:')).toEqual(['slot:2']);
    await brokenAdapter.removeItem('slot:2');
    expect(await brokenAdapter.getItem('slot:2')).toBeNull();
  });

  it('prevents stale persistent saves from resurrecting when removeItem throws', async () => {
    const mock = createMockStorage();
    let failRemove = false;
    const flakyRemoveStorage: StorageLike = {
      get length() {
        return mock.length;
      },
      getItem: (key) => mock.getItem(key),
      setItem: (key, value) => mock.setItem(key, value),
      removeItem: (key) => {
        if (failRemove) {
          throw new Error('SecurityError');
        }
        mock.removeItem(key);
      },
      key: (index) => mock.key(index),
    };

    const adapter = new WebStorageAdapter(flakyRemoveStorage);
    await adapter.setItem('slot:1', '{"day":1}');
    expect(await adapter.getItem('slot:1')).toBe('{"day":1}');

    failRemove = true;
    await adapter.removeItem('slot:1');
    expect(await adapter.getItem('slot:1')).toBeNull();
    expect(await adapter.listKeys('slot:')).toEqual([]);

    // Re-writing clears the tombstone cleanly
    await adapter.setItem('slot:1', '{"day":2}');
    expect(await adapter.getItem('slot:1')).toBe('{"day":2}');
    expect(await adapter.listKeys('slot:')).toEqual(['slot:1']);
  });

  it('isolates corrupt JSON in one save slot without affecting the other two slots', async () => {
    const adapter = new WebStorageAdapter(createMockStorage());
    const slot1 = createEmptySave(1, 'Moosclan', '2026-12-27T10:00:00.000Z');
    const slot3 = createEmptySave(3, 'Bachclan', '2026-12-27T12:00:00.000Z');

    await adapter.setItem('slot:1', serializeSave(slot1));
    await adapter.setItem('slot:2', '{corrupt json!!!');
    await adapter.setItem('slot:3', serializeSave(slot3));

    expect(deserializeSave((await adapter.getItem('slot:1')) ?? '')).toEqual(slot1);
    expect(deserializeSave((await adapter.getItem('slot:2')) ?? '')).toBeNull();
    expect(deserializeSave((await adapter.getItem('slot:3')) ?? '')).toEqual(slot3);
  });
});

describe('audio and haptics adapters', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('handles missing, suspending, rejecting, and disposed AudioContext safely', () => {
    const audio = new WebAudioAdapter();
    expect(() => audio.playSfx('paw', 0.8)).not.toThrow();
    expect(() => audio.playSfx('', 1)).not.toThrow();
    expect(() => audio.playSfx('paw', Number.NaN)).not.toThrow();
    audio.setAmbient('forest');
    expect(audio.getAmbient()).toBe('forest');
    audio.setMuted(true);
    expect(audio.isMuted()).toBe(true);
    audio.setMuted(false);
    expect(audio.isMuted()).toBe(false);
    audio.dispose();
    expect(audio.getAmbient()).toBeNull();

    let createdCount = 0;
    const resume = vi.fn(() => Promise.reject(new Error('Autoplay blocked')));
    const suspend = vi.fn(() => {
      throw new Error('Suspend failed');
    });
    const close = vi.fn(() => Promise.resolve());

    class MockAudioContext {
      state: AudioContextState = 'suspended';
      constructor() {
        createdCount += 1;
      }
      resume = resume;
      suspend = suspend;
      close = close;
    }

    vi.stubGlobal('window', { AudioContext: MockAudioContext });
    const webAudio = new WebAudioAdapter();
    webAudio.setAmbient('river');
    expect(createdCount).toBe(1);
    expect(resume).toHaveBeenCalledTimes(1);

    webAudio.setMuted(true);
    webAudio.dispose();
    expect(close).toHaveBeenCalledTimes(1);

    // Re-acquires fresh AudioContext after dispose
    webAudio.setMuted(false);
    webAudio.setAmbient('camp');
    expect(createdCount).toBe(2);
  });

  it('handles missing and throwing navigator.vibrate safely', async () => {
    const haptics = new WebHapticsAdapter();
    await expect(haptics.impact('light')).resolves.toBeUndefined();
    await expect(haptics.notify('warning')).resolves.toBeUndefined();

    const vibrate = vi.fn(() => true);
    vi.stubGlobal('navigator', { vibrate });
    await haptics.impact('heavy');
    await haptics.notify('success');
    expect(vibrate).toHaveBeenNthCalledWith(1, 40);
    expect(vibrate).toHaveBeenNthCalledWith(2, [15, 40, 20]);

    vibrate.mockImplementation(() => {
      throw new Error('NotAllowedError');
    });
    await expect(haptics.impact('medium')).resolves.toBeUndefined();
    await expect(haptics.notify('error')).resolves.toBeUndefined();
  });
});
