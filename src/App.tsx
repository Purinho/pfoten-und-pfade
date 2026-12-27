import { useMemo } from 'react';
import { createWebPlatform } from './platform';
import { GameCanvas } from './ui/GameCanvas';
import { HudShell } from './ui/HudShell';

export function App() {
  const platform = useMemo(() => createWebPlatform(), []);

  return (
    <main className="game-root">
      <GameCanvas />
      <HudShell platform={platform} />
    </main>
  );
}
