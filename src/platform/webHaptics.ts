import type { HapticsAdapter } from './types';

const IMPACT_MS: Record<'light' | 'medium' | 'heavy', number> = {
  light: 12,
  medium: 24,
  heavy: 40,
};

const NOTIFY_PATTERN: Record<'success' | 'warning' | 'error', readonly number[]> = {
  success: [15, 40, 20],
  warning: [25, 50, 25],
  error: [40, 40, 40],
};

function vibrate(pattern: number | readonly number[]): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return;
  }
  try {
    navigator.vibrate(typeof pattern === 'number' ? pattern : [...pattern]);
  } catch {
    // Ignore vibration errors on unsupported browsers or restricted WebViews
  }
}

export class WebHapticsAdapter implements HapticsAdapter {
  async impact(style: 'light' | 'medium' | 'heavy'): Promise<void> {
    const duration = IMPACT_MS[style];
    if (duration === undefined) {
      return;
    }
    vibrate(duration);
  }

  async notify(type: 'success' | 'warning' | 'error'): Promise<void> {
    const pattern = NOTIFY_PATTERN[type];
    if (!pattern) {
      return;
    }
    vibrate(pattern);
  }
}
