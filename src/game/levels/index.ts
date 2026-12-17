import { LEVELS_PER_WORLD, WORLDS, levelId, type WorldId } from './worlds';
import type { LevelData } from './schema';

/**
 * Level registry. To add a level: drop a JSON file in ./data (see schema.ts for the format)
 * and add one line here. Metro can't import a folder dynamically, so the list is explicit.
 */
const LEVELS: Record<string, LevelData> = {
  '1-1': require('./data/1-1.json'),
  '1-2': require('./data/1-2.json'),
  '1-3': require('./data/1-3.json'),
  '1-4': require('./data/1-4.json'),
  '1-5': require('./data/1-5.json'),
  '1-6': require('./data/1-6.json'),
  '1-7': require('./data/1-7.json'),
  '1-8': require('./data/1-8.json'),
  '1-9': require('./data/1-9.json'),
  '1-10': require('./data/1-10.json'),
  '2-1': require('./data/2-1.json'),
  '2-2': require('./data/2-2.json'),
  '2-3': require('./data/2-3.json'),
  '2-4': require('./data/2-4.json'),
  '2-5': require('./data/2-5.json'),
  '2-6': require('./data/2-6.json'),
  '2-7': require('./data/2-7.json'),
  '2-8': require('./data/2-8.json'),
  '2-9': require('./data/2-9.json'),
  '2-10': require('./data/2-10.json'),
  '3-1': require('./data/3-1.json'),
  '3-2': require('./data/3-2.json'),
  '3-3': require('./data/3-3.json'),
  '3-4': require('./data/3-4.json'),
  '3-5': require('./data/3-5.json'),
  '3-6': require('./data/3-6.json'),
  '3-7': require('./data/3-7.json'),
  '3-8': require('./data/3-8.json'),
  '3-9': require('./data/3-9.json'),
  '3-10': require('./data/3-10.json'),
};

export const getLevel = (id: string): LevelData | undefined => LEVELS[id];

export const hasLevel = (id: string) => id in LEVELS;

/** The id of the level after `id`, crossing into the next world; undefined after the last one. */
export function nextLevelId(id: string): string | undefined {
  const [w, i] = id.split('-').map(Number);
  if (i < LEVELS_PER_WORLD) return levelId(w as WorldId, i + 1);
  if (w < WORLDS.length) return levelId((w + 1) as WorldId, 1);
  return undefined;
}

export type { LevelData } from './schema';
