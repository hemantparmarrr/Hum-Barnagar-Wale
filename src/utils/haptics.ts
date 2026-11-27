/**
 * Lightweight, safe mobile haptic feedback helper using the Web Vibration API.
 * Gracefully no-ops on unsupported devices (desktop, iOS Safari) and respects
 * user reduced-motion preferences.
 */

export type HapticStyle = 'selection' | 'soft' | 'light' | 'medium';

const HAPTIC_PATTERNS: Record<HapticStyle, number | number[]> = {
  /** Subtle tick ideal for switching bottom navigation tabs */
  selection: 10,
  /** Very gentle micro-pulse for re-tapping active tab or opening drawers */
  soft: 6,
  /** Light tactile tap for secondary buttons */
  light: 14,
  /** Noticeable short double-tap for confirmations */
  medium: [12, 24, 8],
};

export function triggerHaptic(style: HapticStyle = 'selection'): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }

  // Respect user's reduced-motion / minimal-sensory preference
  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return false;
    }
  } catch {
    // Ignore matchMedia errors in restricted environments
  }

  const vibrateFn = navigator.vibrate?.bind(navigator);
  if (typeof vibrateFn !== 'function') {
    return false;
  }

  try {
    return Boolean(vibrateFn(HAPTIC_PATTERNS[style]));
  } catch {
    return false;
  }
}
