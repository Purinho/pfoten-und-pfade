import { useEffect, useRef } from 'react';
import { SceneHost } from '../game/SceneHost';

export function GameCanvas() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const host = new SceneHost();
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
      host.destroy();
    };
  }, []);

  return <div ref={containerRef} className="game-canvas-host" />;
}
