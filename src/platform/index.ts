import type { PlatformServices } from './types';
import { WebAudioAdapter } from './webAudio';
import { WebHapticsAdapter } from './webHaptics';
import { DEFAULT_STORAGE_PREFIX, MemoryStorageAdapter, WebStorageAdapter, type StorageLike } from './webStorage';

export type {
  AudioAdapter,
  HapticsAdapter,
  PlatformServices,
  StorageAdapter,
} from './types';

export {
  DEFAULT_STORAGE_PREFIX,
  MemoryStorageAdapter,
  WebAudioAdapter,
  WebHapticsAdapter,
  WebStorageAdapter,
  type StorageLike,
};

export function createWebPlatform(): PlatformServices {
  return {
    storage: new WebStorageAdapter(),
    haptics: new WebHapticsAdapter(),
    audio: new WebAudioAdapter(),
  };
}
