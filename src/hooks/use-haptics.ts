/**
 * Result cues, gated by the switch in Settings. Presses need no code: put
 * `data-haptic` on the control and `HapticClicks` does the rest.
 */

import { useMemo } from 'react';
import { useSettings } from '@/contexts/settings-context';
import { hapticError, hapticSuccess, hapticWarning, triggerHaptic } from '@/utils/haptics';

const silent = () => undefined;

export function useHaptics() {
  const { preferences, ready } = useSettings();
  const enabled = ready && preferences.haptics;

  return useMemo(
    () => ({
      fire: enabled ? triggerHaptic : silent,
      success: enabled ? hapticSuccess : silent,
      warning: enabled ? hapticWarning : silent,
      error: enabled ? hapticError : silent,
    }),
    [enabled]
  );
}
