import { create } from 'zustand';

/**
 * Transient state for the level being played (not persisted).
 * The physics/game loop fills this in from step 2 onwards.
 */
type GameState = {
  levelId: string | null;
  score: number;
  paused: boolean;
  start: (levelId: string) => void;
  addScore: (points: number) => void;
  setPaused: (paused: boolean) => void;
};

export const useGameStore = create<GameState>()((set) => ({
  levelId: null,
  score: 0,
  paused: false,
  start: (levelId) => set({ levelId, score: 0, paused: false }),
  addScore: (points) => set((s) => ({ score: s.score + points })),
  setPaused: (paused) => set({ paused }),
}));
