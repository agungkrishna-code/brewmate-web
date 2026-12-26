/**
 * Vibration, where the device has it.
 *
 * In practice that means Android browsers: desktop Chrome has the function but no
 * motor, and iOS has neither. Callers check the Settings switch first, through
 * `useHaptics()` or the timer's own option.
 */

export type HapticLevel = 'tick' | 'selection' | 'light' | 'medium' | 'heavy';

const PULSES: Record<HapticLevel, number> = { tick: 4, selection: 6, light: 8, medium: 14, heavy: 28 };

export const canVibrate: boolean =
  typeof navigator !== 'undefined' &&
  typeof navigator.vibrate === 'function' &&
  typeof matchMedia === 'function' &&
  matchMedia('(pointer: coarse)').matches;

function vibrate(pattern: number | number[]): void {
  // Browsers refuse, and complain, until the page has been touched once.
  if (canVibrate && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate(pattern);
}

export const triggerHaptic = (level: HapticLevel): void => vibrate(PULSES[level]);
export const hapticSuccess = (): void => vibrate([12, 60, 24]);
export const hapticError = (): void => vibrate([24, 50, 24, 50, 24]);
/** One long pulse, so a stage change is never mistaken for a tap. */
export const hapticWarning = (): void => vibrate(220);
