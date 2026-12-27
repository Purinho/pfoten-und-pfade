import { useState } from 'react';
import type { PlatformServices } from '../platform';

interface HudShellProps {
  platform: PlatformServices;
}

export function HudShell({ platform }: HudShellProps) {
  const [muted, setMuted] = useState<boolean>(() => platform.audio.isMuted());

  const handleToggleMute = () => {
    const nextMuted = !muted;
    platform.audio.setMuted(nextMuted);
    setMuted(nextMuted);
    void platform.haptics.impact('light');
  };

  return (
    <div className="hud-overlay">
      <header className="hud-top-bar">
        <div className="hud-badge">
          <h1 className="hud-title">Pfoten und Pfade</h1>
          <p className="hud-subtitle">Tag 1 · Frühling</p>
        </div>

        <div className="hud-right-group">
          <span className="hud-status-pill">Phase 0 · 2.5D-Basis</span>
          <button
            type="button"
            className="hud-button"
            aria-pressed={muted}
            onClick={handleToggleMute}
          >
            {muted ? 'Ton: Aus' : 'Ton: An'}
          </button>
        </div>
      </header>
    </div>
  );
}
