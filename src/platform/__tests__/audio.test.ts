import { describe, expect, it } from 'vitest';
import { WebAudioAdapter } from '../webAudio';

describe('WebAudioAdapter', () => {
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
});
