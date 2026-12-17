import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { create } from 'zustand';

/**
 * Catches JavaScript errors so the game shows them on screen instead of closing.
 * The last error is also saved, so if the app does still close it is shown on the next launch.
 * If the app closes and nothing is shown next time, the crash happened in native code.
 */
export type CrashInfo = { message: string; stack: string; where: string; at: string; fromLastLaunch?: boolean; later?: number };

const KEY = 'fortsmash:lastCrash';

export const useCrashStore = create<{ crash: CrashInfo | null; clear: () => void }>((set) => ({
  crash: null,
  clear: () => {
    set({ crash: null });
    AsyncStorage.removeItem(KEY).catch(() => {});
  },
}));

const info = (e: unknown, where: string): CrashInfo => {
  const err = e instanceof Error ? e : new Error(String(e));
  return {
    message: `${err.name}: ${err.message}`,
    stack: (err.stack ?? '').split('\n').slice(0, 12).join('\n'),
    where,
    at: new Date().toISOString(),
  };
};

/** Record an error: shows the crash panel and saves it for the next launch. */
export function reportError(e: unknown, where: string) {
  const c = info(e, where);
  console.error('[FortSmash]', where, c.message, c.stack);
  // Keep the FIRST error: later ones are usually knock-on effects of it.
  const first = useCrashStore.getState().crash;
  if (first && !first.fromLastLaunch) {
    useCrashStore.setState({ crash: { ...first, later: (first.later ?? 0) + 1 } });
    return;
  }
  useCrashStore.setState({ crash: c });
  AsyncStorage.setItem(KEY, JSON.stringify(c)).catch(() => {});
}

let installed = false;

export function installCrashReporter() {
  if (installed || Platform.OS === 'web') return;
  installed = true;
  const EU = (globalThis as { ErrorUtils?: { setGlobalHandler: (h: (e: unknown, fatal?: boolean) => void) => void } }).ErrorUtils;
  // Keep the app alive: record and show the error instead of passing it to the default handler, which exits.
  EU?.setGlobalHandler((e, fatal) => reportError(e, fatal ? 'fatal JS error' : 'JS error'));
  AsyncStorage.getItem(KEY)
    .then((raw) => {
      if (!raw || useCrashStore.getState().crash) return;
      useCrashStore.setState({ crash: { ...(JSON.parse(raw) as CrashInfo), fromLastLaunch: true } });
    })
    .catch(() => {});
}
