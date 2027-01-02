import type { AudioAdapter } from './types';

function safeCallPromise(fn: () => Promise<void> | void): void {
  try {
    const result = fn();
    if (result && typeof result.catch === 'function') {
      void result.catch(() => {});
    }
  } catch {
    // Ignore synchronous WebView/mock audio lifecycle errors
  }
}

interface AmbientProfile {
  filterType: BiquadFilterType;
  frequency: number;
  q: number;
  gain: number;
}

const AMBIENT_PROFILES: Record<string, AmbientProfile> = {
  camp: { filterType: 'lowpass', frequency: 260, q: 0.7, gain: 0.024 },
  forest: { filterType: 'bandpass', frequency: 480, q: 1.2, gain: 0.03 },
  river: { filterType: 'bandpass', frequency: 900, q: 0.8, gain: 0.04 },
  meadow: { filterType: 'bandpass', frequency: 650, q: 0.9, gain: 0.025 },
  road: { filterType: 'lowpass', frequency: 360, q: 0.7, gain: 0.028 },
  border: { filterType: 'bandpass', frequency: 560, q: 1.6, gain: 0.035 },
  storm: { filterType: 'lowpass', frequency: 420, q: 0.9, gain: 0.055 },
};

export class WebAudioAdapter implements AudioAdapter {
  private muted = false;
  private activeAmbient: string | null = null;
  private context: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private ambientSource: AudioBufferSourceNode | null = null;
  private ambientGain: GainNode | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') {
      return null;
    }
    if (this.context && this.context.state === 'closed') {
      this.context = null;
      this.noiseBuffer = null;
    }
    if (!this.context) {
      const AudioCtx =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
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
      const ctx = this.context;
      safeCallPromise(() => ctx.resume());
    }
    return this.context;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer | null {
    if (this.noiseBuffer) {
      return this.noiseBuffer;
    }
    try {
      const sampleRate = ctx.sampleRate || 44100;
      const length = Math.max(1, Math.floor(sampleRate * 2));
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.18) * 1.4));
      }
      this.noiseBuffer = buffer;
      return buffer;
    } catch {
      return null;
    }
  }

  private stopAmbientNodes(): void {
    try {
      this.ambientSource?.stop();
    } catch {
      // Already stopped
    }
    try {
      this.ambientSource?.disconnect();
    } catch {
      // Ignore
    }
    try {
      this.ambientGain?.disconnect();
    } catch {
      // Ignore
    }
    this.ambientSource = null;
    this.ambientGain = null;
  }

  private startAmbientNodes(id: string): void {
    this.stopAmbientNodes();
    if (this.muted) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }
    const buffer = this.getNoiseBuffer(ctx);
    if (!buffer) {
      return;
    }
    const profile = AMBIENT_PROFILES[id] ?? AMBIENT_PROFILES.forest;
    try {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = profile.filterType;
      filter.frequency.value = profile.frequency;
      filter.Q.value = profile.q;

      const gain = ctx.createGain();
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(profile.gain, now + 0.45);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);

      this.ambientSource = src;
      this.ambientGain = gain;
    } catch {
      this.stopAmbientNodes();
    }
  }

  private playTone(
    ctx: AudioContext,
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    peakGain: number,
    type: OscillatorType = 'triangle',
    delaySec: number = 0,
  ): void {
    try {
      const now = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, freqStart), now);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peakGain, now + Math.min(0.02, durationSec * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch {
      // Ignore synthesis errors in restricted environments
    }
  }

  private playNoiseBurst(
    ctx: AudioContext,
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    peakGain: number,
  ): void {
    const buffer = this.getNoiseBuffer(ctx);
    if (!buffer) {
      return;
    }
    try {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(freqStart, now);
      filter.frequency.exponentialRampToValueAtTime(Math.max(60, freqEnd), now + durationSec);
      filter.Q.value = 1.4;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peakGain, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + durationSec + 0.02);
    } catch {
      // Ignore
    }
  }

  playSfx(id: string, volume: number = 1): void {
    if (this.muted || !id) {
      return;
    }
    const safeVolume = Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : 0;
    if (safeVolume <= 0) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }
    const g = 0.14 * safeVolume;

    switch (id) {
      case 'pounce':
      case 'dodge':
        this.playNoiseBurst(ctx, 900, 320, 0.14, g * 0.85);
        break;
      case 'catch':
      case 'victory':
        this.playTone(ctx, 440, 440, 0.14, g * 0.75, 'triangle', 0);
        this.playTone(ctx, 554, 554, 0.16, g * 0.75, 'triangle', 0.07);
        this.playTone(ctx, 659, 659, 0.24, g * 0.8, 'triangle', 0.14);
        break;
      case 'herb':
      case 'border':
        this.playTone(ctx, 520, 620, 0.12, g * 0.65, 'sine', 0);
        break;
      case 'hit':
        this.playTone(ctx, 180, 65, 0.14, g * 0.9, 'sine', 0);
        break;
      case 'defeat':
        this.playTone(ctx, 280, 210, 0.16, g * 0.75, 'triangle', 0);
        this.playTone(ctx, 200, 120, 0.24, g * 0.75, 'triangle', 0.12);
        break;
      case 'sleep':
      case 'zone':
        this.playTone(ctx, 330, 330, 0.2, g * 0.6, 'sine', 0);
        this.playTone(ctx, 495, 495, 0.26, g * 0.55, 'sine', 0.09);
        break;
      case 'talk':
        this.playTone(ctx, 540, 740, 0.09, g * 0.55, 'triangle', 0);
        this.playTone(ctx, 660, 520, 0.08, g * 0.45, 'triangle', 0.08);
        break;
      default:
        this.playTone(ctx, 460, 380, 0.06, g * 0.4, 'sine', 0);
        break;
    }
  }

  setAmbient(id: string | null): void {
    if (this.activeAmbient === id && (id === null || this.ambientSource !== null)) {
      return;
    }
    this.activeAmbient = id;
    if (id === null || this.muted) {
      this.stopAmbientNodes();
      return;
    }
    this.startAmbientNodes(id);
  }

  getAmbient(): string | null {
    return this.activeAmbient;
  }

  setMuted(muted: boolean): void {
    if (
      this.muted === muted &&
      !(!muted && this.activeAmbient !== null && !this.ambientSource)
    ) {
      return;
    }
    this.muted = muted;
    let triedStartAmbient = false;
    if (muted) {
      this.stopAmbientNodes();
    } else if (this.activeAmbient !== null) {
      triedStartAmbient = true;
      this.startAmbientNodes(this.activeAmbient);
    }
    if (!this.context || this.context.state === 'closed') {
      return;
    }
    const ctx = this.context;
    if (muted && ctx.state === 'running') {
      safeCallPromise(() => ctx.suspend());
    } else if (
      !muted &&
      this.activeAmbient !== null &&
      !triedStartAmbient &&
      ctx.state === 'suspended'
    ) {
      safeCallPromise(() => ctx.resume());
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  dispose(): void {
    this.activeAmbient = null;
    this.stopAmbientNodes();
    this.noiseBuffer = null;
    const ctx = this.context;
    this.context = null;
    if (ctx && ctx.state !== 'closed' && typeof ctx.close === 'function') {
      safeCallPromise(() => ctx.close());
    }
  }
}
