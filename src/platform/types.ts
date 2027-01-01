export interface StorageAdapter {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
  listKeys(prefix?: string): Promise<string[]>;
}

export interface HapticsAdapter {
  impact(style: 'light' | 'medium' | 'heavy'): Promise<void>;
  notify(type: 'success' | 'warning' | 'error'): Promise<void>;
}

export interface AudioAdapter {
  playSfx(id: string, volume?: number): void;
  setAmbient(id: string | null): void;
  setMuted(muted: boolean): void;
  isMuted(): boolean;
  dispose?(): void;
}

export interface PlatformServices {
  storage: StorageAdapter;
  haptics: HapticsAdapter;
  audio: AudioAdapter;
}
