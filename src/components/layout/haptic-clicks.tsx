import { useEffect } from 'react';
import { useHaptics } from '@/hooks/use-haptics';
import type { HapticLevel } from '@/utils/haptics';

/**
 * Vibrates for every control with a `data-haptic` attribute. It listens for clicks
 * rather than touches, so scrolling over a button stays quiet.
 */
export function HapticClicks() {
  const { fire } = useHaptics();
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const level = event.target.closest<HTMLElement>('[data-haptic]')?.dataset.haptic;
      if (level && level !== 'none') fire(level as HapticLevel);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [fire]);
  return null;
}
