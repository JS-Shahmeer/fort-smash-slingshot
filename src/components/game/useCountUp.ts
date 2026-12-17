import { useEffect, useRef, useState } from 'react';

/** Animates a displayed number toward `value` (ease-out), for score counters. */
export function useCountUp(value: number, durationMs = 500, from?: number) {
  const [shown, setShown] = useState(from ?? value);
  const shownRef = useRef(shown);
  useEffect(() => {
    const start = shownRef.current;
    const t0 = Date.now();
    let raf = 0;
    let lastSet = 0;
    const tick = () => {
      const now = Date.now();
      const k = Math.min(1, (now - t0) / durationMs);
      const v = Math.round(start + (value - start) * (1 - Math.pow(1 - k, 3)));
      shownRef.current = v;
      // ~15 updates a second is plenty for a counter and keeps re-renders off the game's frame budget.
      if (k >= 1 || now - lastSet > 66) {
        lastSet = now;
        setShown(v);
      }
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, durationMs]);
  return shown;
}
