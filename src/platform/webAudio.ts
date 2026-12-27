import type { AudioAdapter } from './types';

export class WebAudioAdapter implements AudioAdapter {
  private muted = false;
  private activeAmbient: string | null = null;
  private context: AudioContext | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') {
      return null;
    }
    if (!this.context) {
      const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        return null;
      }
      try {
        this.context = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.context.state === 'suspended') {
      void this.context.resume().catch(() => {});
    }
    return this.context;
  }

  playSfx(_id: string, _volume: number = 1): void {
    if (this.muted) {
      return;
    }
    // Prepare AudioContext lazily; concrete nature SFX will be added in Phase 5.
    this.ensureContext();
  }

  setAmbient(id: string | null): void {
    this.activeAmbient = id;
    if (!this.muted && id !== null) {
      this.ensureContext();
    }
  }

  getAmbient(): string | null {
    return this.activeAmbient;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.context && muted && this.context.state === 'running') {
      void this.context.suspend().catch(() => {});
    } else if (this.context && !muted && this.activeAmbient !== null && this.context.state === 'suspended') {
      void this.context.resume().catch(() => {});
    }
  }

  isMuted(): boolean {
    return this.muted;
  }
}
