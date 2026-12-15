import { useClock } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

/** Seconds since mount, updated every frame on the UI thread. */
export function useSeconds(): SharedValue<number> {
  const clock = useClock();
  return useDerivedValue(() => clock.value / 1000);
}

/**
 * Eye openness (1 open → 0 closed) that blinks every few seconds.
 * `offset` staggers characters so they don't blink in unison.
 */
export function useBlink(seconds: SharedValue<number>, period = 3.4, offset = 0): SharedValue<number> {
  return useDerivedValue(() => {
    const t = (seconds.value + offset) % period;
    const blink = 0.14;
    if (t > blink) return 1;
    return Math.abs(t / blink - 0.5) * 2;
  });
}
