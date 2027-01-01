import { useCallback, useEffect, useRef, useState } from 'react';
import type { InputVector } from '../engine';

interface VirtualJoystickProps {
  onChange: (vec: InputVector) => void;
}

const OUTER_RADIUS = 58;
const MAX_TRAVEL = 38;

export function VirtualJoystick({ onChange }: VirtualJoystickProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const onChangeRef = useRef(onChange);
  const [knobOffset, setKnobOffset] = useState<InputVector>({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  onChangeRef.current = onChange;

  const resetStick = useCallback(() => {
    const hadActive = pointerIdRef.current !== null;
    pointerIdRef.current = null;
    setActive(false);
    setKnobOffset({ x: 0, y: 0 });
    if (hadActive) {
      onChangeRef.current({ x: 0, y: 0 });
    }
  }, []);

  const updateFromClientPos = useCallback((clientX: number, clientY: number) => {
    const base = baseRef.current;
    if (!base) {
      return;
    }
    const rect = base.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const dx = clientX - centerX;
    const dy = clientY - centerY;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, MAX_TRAVEL);
    const nx = dist > 0 ? dx / dist : 0;
    const ny = dist > 0 ? dy / dist : 0;

    setKnobOffset({ x: nx * clamped, y: ny * clamped });
    onChangeRef.current({
      x: (nx * clamped) / MAX_TRAVEL,
      y: (ny * clamped) / MAX_TRAVEL,
    });
  }, []);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        resetStick();
      }
    };
    window.addEventListener('blur', resetStick);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('blur', resetStick);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (pointerIdRef.current !== null) {
        pointerIdRef.current = null;
        onChangeRef.current({ x: 0, y: 0 });
      }
    };
  }, [resetStick]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) {
      return;
    }
    if (pointerIdRef.current !== null) {
      return;
    }
    e.preventDefault();
    pointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on browsers/WebViews that reject synthetic pointers.
    }
    setActive(true);
    updateFromClientPos(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) {
      return;
    }
    updateFromClientPos(e.clientX, e.clientY);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) {
      return;
    }
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Pointer capture may already have been released.
    }
    resetStick();
  };

  return (
    <div
      ref={baseRef}
      className={`joystick-base ${active ? 'joystick-base--active' : ''}`}
      role="group"
      aria-label="Virtueller Joystick zum Bewegen"
      style={{ width: OUTER_RADIUS * 2, height: OUTER_RADIUS * 2 }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onLostPointerCapture={handlePointerEnd}
    >
      <div className="joystick-ring" aria-hidden="true" />
      <span className="joystick-tick joystick-tick--n" aria-hidden="true" />
      <span className="joystick-tick joystick-tick--s" aria-hidden="true" />
      <span className="joystick-tick joystick-tick--w" aria-hidden="true" />
      <span className="joystick-tick joystick-tick--e" aria-hidden="true" />
      <div
        className={`joystick-knob ${active ? '' : 'joystick-knob--returning'}`}
        aria-hidden="true"
        style={{
          transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
        }}
      />
    </div>
  );
}
