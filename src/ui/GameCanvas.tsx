import { useEffect, useRef } from 'react';
import { type HudSnapshot, SceneHost } from '../game/SceneHost';
import type { AudioAdapter } from '../platform';

interface GameCanvasProps {
  audio?: AudioAdapter;
  onHostReady?: (host: SceneHost | null) => void;
  onHudSnapshot?: (snapshot: HudSnapshot) => void;
}

export function GameCanvas({ audio, onHostReady, onHudSnapshot }: GameCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef(audio);
  const onHostReadyRef = useRef(onHostReady);
  const onHudSnapshotRef = useRef(onHudSnapshot);

  audioRef.current = audio;
  onHostReadyRef.current = onHostReady;
  onHudSnapshotRef.current = onHudSnapshot;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const host = new SceneHost(audioRef.current);
    host.onStateChange((snapshot) => {
      onHudSnapshotRef.current?.(snapshot);
    });
    onHostReadyRef.current?.(host);
    void host.init(container);

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        host.resize(width, height);
      }
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
      onHostReadyRef.current?.(null);
      host.destroy();
    };
  }, []);

  return <div ref={containerRef} className="game-canvas-host" aria-label="2.5D-Spielwelt Pfoten und Pfade" />;
}
