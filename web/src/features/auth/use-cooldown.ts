import { useCallback, useEffect, useState } from 'react';

/** `45` → `0:45`, `125` → `2:05`. */
export function formatCountdown(seconds: number): string {
  const whole = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(whole / 60))}:${String(whole % 60).padStart(2, '0')}`;
}

export interface Cooldown {
  /** Whole seconds left (0 when idle). */
  remaining: number;
  active: boolean;
  /** Begin (or restart) a countdown of `seconds`. */
  start: (seconds: number) => void;
}

/**
 * A visible "try again in …" countdown (resend e-mail, lock-out). It is computed from a deadline
 * rather than by counting ticks, so a throttled background tab still shows the right number when it
 * wakes up; the one-second interval only runs while a countdown is active.
 */
export function useCooldown(): Cooldown {
  const [deadline, setDeadline] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(0);

  const start = useCallback((seconds: number): void => {
    const wanted = Math.max(0, Math.ceil(seconds));
    setRemaining(wanted);
    setDeadline(wanted > 0 ? Date.now() + wanted * 1000 : null);
  }, []);

  useEffect(() => {
    if (deadline === null) return undefined;
    const tick = (): void => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0) setDeadline(null);
    };
    const timer = window.setInterval(tick, 1000);
    return () => {
      window.clearInterval(timer);
    };
  }, [deadline]);

  return { remaining, active: remaining > 0, start };
}
