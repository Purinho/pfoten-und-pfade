import type { HapticsAdapter } from './types';

const IMPACT_MS: Record<'light' | 'medium' | 'heavy', number> = {
  light: 12,
  medium: 24,
  heavy: 40,
};

const NOTIFY_PATTERN: Record<'success' | 'warning' | 'error', number[]> = {
  success: [15, 40, 20],
  warning: [25, 50, 25],
  error: [40, 40, 40],
};

function vibrate(pattern: number | number[]): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return;
  }
  try {
    navigator.vibrate(pattern);
  } catch {
    // Ignore vibration errors on unsupported browsers
  }
}

export class WebHapticsAdapter implements HapticsAdapter {
  async impact(style: 'light' | 'medium' | 'heavy'): Promise<void> {
    vibrate(IMPACT_MS[style]);
  }

  async notify(type: 'success' | 'warning' | 'error'): Promise<void> {
    vibrate(NOTIFY_PATTERN[type]);
  }
}
