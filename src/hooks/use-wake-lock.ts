import { useEffect } from 'react';

/** Keeps the screen on while `active`. The browser drops the lock whenever the tab is hidden. */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return;
    let released = false;
    let lock: WakeLockSentinel | null = null;

    const request = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const next = await navigator.wakeLock.request('screen');
        if (released) await next.release();
        else lock = next;
      } catch {
        // Refused, for example on a low battery. The timer itself is unaffected.
      }
    };

    void request();
    document.addEventListener('visibilitychange', request);
    return () => {
      released = true;
      document.removeEventListener('visibilitychange', request);
      lock?.release().catch(() => undefined);
    };
  }, [active]);
}
