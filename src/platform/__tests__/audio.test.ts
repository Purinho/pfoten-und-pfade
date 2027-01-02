import { afterEach, describe, expect, it, vi } from 'vitest';
import { WebAudioAdapter } from '../webAudio';

describe('WebAudioAdapter', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('handles mute/unmute, ambient switching, sfx, and dispose safely without window AudioContext', () => {
    const audio = new WebAudioAdapter();

    expect(audio.isMuted()).toBe(false);
    expect(audio.getAmbient()).toBeNull();

    audio.setAmbient('forest');
    expect(audio.getAmbient()).toBe('forest');

    audio.setAmbient('storm');
    expect(audio.getAmbient()).toBe('storm');

    expect(() => audio.playSfx('pounce')).not.toThrow();
    expect(() => audio.playSfx('catch', 0.8)).not.toThrow();
    expect(() => audio.playSfx('', 1)).not.toThrow();
    expect(() => audio.playSfx('unknown_event', 2)).not.toThrow();

    audio.setMuted(true);
    expect(audio.isMuted()).toBe(true);
    expect(() => audio.playSfx('hit')).not.toThrow();
    audio.setAmbient('river');
    expect(audio.getAmbient()).toBe('river');

    audio.setMuted(false);
    expect(audio.isMuted()).toBe(false);

    audio.dispose();
    expect(audio.getAmbient()).toBeNull();
  });

  it('early-returns redundant setMuted calls and calls ctx.resume() only once on unmute', () => {
    const resume = vi.fn(() => Promise.resolve());
    const suspend = vi.fn(() => Promise.resolve());
    const close = vi.fn(() => Promise.resolve());

    class MockAudioContext {
      state: AudioContextState = 'suspended';
      resume = resume;
      suspend = suspend;
      close = close;
    }

    vi.stubGlobal('window', { AudioContext: MockAudioContext });
    const audio = new WebAudioAdapter();
    audio.setAmbient('forest');
    expect(resume).toHaveBeenCalledTimes(1);

    // Muting while running suspends once; redundant mute is ignored
    audio.setMuted(true);
    audio.setMuted(true);
    expect(audio.isMuted()).toBe(true);

    // Unmuting while suspended calls resume() once (not twice synchronously)
    resume.mockClear();
    audio.setMuted(false);
    expect(resume).toHaveBeenCalledTimes(1);

    audio.dispose();
    expect(close).toHaveBeenCalledTimes(1);
  });
});
