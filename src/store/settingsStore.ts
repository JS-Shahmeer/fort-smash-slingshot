import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistStorage } from './storage';

type SettingsState = {
  music: boolean;
  sfx: boolean;
  haptics: boolean;
  toggle: (key: 'music' | 'sfx' | 'haptics') => void;
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      music: true,
      sfx: true,
      haptics: true,
      toggle: (key) => set((s) => ({ [key]: !s[key] }) as Pick<SettingsState, typeof key>),
    }),
    { name: 'fort-smash/settings', storage: persistStorage, version: 1 },
  ),
);
