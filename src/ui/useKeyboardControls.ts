import { useEffect, useRef } from 'react';
import type { SceneHost } from '../game/SceneHost';

interface KeyboardControlOptions {
  host: SceneHost | null;
  movementBlocked?: boolean;
  hotkeysBlocked?: boolean;
  onPawAction: () => void;
  onToggleCrouch: () => void;
  onToggleHerbBook: () => void;
  onToggleClan: () => void;
  onToggleQuests: () => void;
  onToggleMenu: () => void;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

function isButtonTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) {
    return false;
  }
  return Boolean(target.closest('button, [role="button"]'));
}

export function useKeyboardControls({
  host,
  movementBlocked = false,
  hotkeysBlocked = false,
  onPawAction,
  onToggleCrouch,
  onToggleHerbBook,
  onToggleClan,
  onToggleQuests,
  onToggleMenu,
}: KeyboardControlOptions): void {
  const pressedRef = useRef<Set<string>>(new Set());

  // Stop any held movement immediately when a modal or menu blocks gameplay
  useEffect(() => {
    if (movementBlocked && host) {
      pressedRef.current.clear();
      host.setKeyboardInput(0, 0);
    }
  }, [movementBlocked, host]);

  useEffect(() => {
    const pressed = pressedRef.current;

    const pushVector = () => {
      if (!host) return;
      if (movementBlocked) {
        host.setKeyboardInput(0, 0);
        return;
      }
      let x = 0;
      let y = 0;
      if (pressed.has('arrowleft') || pressed.has('a')) x -= 1;
      if (pressed.has('arrowright') || pressed.has('d')) x += 1;
      if (pressed.has('arrowup') || pressed.has('w')) y -= 1;
      if (pressed.has('arrowdown') || pressed.has('s')) y += 1;
      host.setKeyboardInput(x, y);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }
      const key = e.key.toLowerCase();

      if (isEditableTarget(e.target)) {
        return;
      }

      // Escape always delegates to the app (closes topmost modal or toggles menu)
      if (key === 'escape') {
        if (!e.repeat) {
          e.preventDefault();
          onToggleMenu();
        }
        return;
      }

      const isMoveKey =
        key === 'w' ||
        key === 'a' ||
        key === 's' ||
        key === 'd' ||
        key === 'arrowup' ||
        key === 'arrowdown' ||
        key === 'arrowleft' ||
        key === 'arrowright';

      if (isMoveKey) {
        if (movementBlocked) {
          return;
        }
        if (key.startsWith('arrow')) {
          e.preventDefault();
        }
        if (!e.repeat) {
          pressed.add(key);
          pushVector();
        }
        return;
      }

      if (e.repeat) return;

      if (key === ' ' || key === 'e') {
        if (movementBlocked) {
          // Let native button activation work when a modal/button has focus
          return;
        }
        if (key === ' ' && isButtonTarget(e.target)) {
          // Let Space activate the focused HUD button instead of triggering Paw
          return;
        }
        if (key === ' ') {
          e.preventDefault();
        }
        onPawAction();
        return;
      }
      if (key === 'shift' || key === 'c') {
        if (movementBlocked) return;
        onToggleCrouch();
        return;
      }

      if (hotkeysBlocked) {
        return;
      }
      if (key === 'h' || key === 'b') {
        onToggleHerbBook();
        return;
      }
      if (key === 'k') {
        onToggleClan();
        return;
      }
      if (key === 'q') {
        onToggleQuests();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (pressed.delete(e.key.toLowerCase())) {
        pushVector();
      }
    };

    const clearAll = () => {
      pressed.clear();
      pushVector();
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        clearAll();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', clearAll);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', clearAll);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      pressed.clear();
      if (host) host.setKeyboardInput(0, 0);
    };
  }, [
    host,
    movementBlocked,
    hotkeysBlocked,
    onPawAction,
    onToggleCrouch,
    onToggleHerbBook,
    onToggleClan,
    onToggleQuests,
    onToggleMenu,
  ]);
}
