import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistStorage } from './storage';
import { LEVELS_PER_WORLD, WORLDS, levelId, type WorldId } from '@/game/levels/worlds';

export type StarCount = 0 | 1 | 2 | 3;

type LevelRecord = { stars: StarCount; bestScore: number };

type ProgressState = {
  levels: Record<string, LevelRecord>;
  /** Record a finished level. Only ever improves stars and best score. */
  completeLevel: (id: string, stars: StarCount, score: number) => void;
  resetProgress: () => void;
};

export const useProgressStore = create<ProgressState>()(
  persist(
    (set) => ({
      levels: {},
      completeLevel: (id, stars, score) =>
        set((s) => {
          const prev = s.levels[id];
          return {
            levels: {
              ...s.levels,
              [id]: {
                stars: Math.max(prev?.stars ?? 0, stars) as StarCount,
                bestScore: Math.max(prev?.bestScore ?? 0, score),
              },
            },
          };
        }),
      resetProgress: () => set({ levels: {} }),
    }),
    { name: 'fort-smash/progress', storage: persistStorage, version: 1 },
  ),
);

// ---------- selectors (pure helpers so screens stay simple)

type Levels = ProgressState['levels'];

export const starsFor = (levels: Levels, world: WorldId, index: number): StarCount => levels[levelId(world, index)]?.stars ?? 0;

/** A level is playable if it is the very first one, or the level before it has been beaten. */
export function isLevelUnlocked(levels: Levels, world: WorldId, index: number): boolean {
  if (world === 1 && index === 1) return true;
  if (index > 1) return starsFor(levels, world, index - 1) > 0;
  return starsFor(levels, (world - 1) as WorldId, LEVELS_PER_WORLD) > 0;
}

export const isWorldUnlocked = (levels: Levels, world: WorldId) => isLevelUnlocked(levels, world, 1);

export function worldStars(levels: Levels, world: WorldId): number {
  let total = 0;
  for (let i = 1; i <= LEVELS_PER_WORLD; i++) total += starsFor(levels, world, i);
  return total;
}

export const totalStars = (levels: Levels) => WORLDS.reduce((sum, w) => sum + worldStars(levels, w.id), 0);
