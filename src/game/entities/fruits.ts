import type { FruitType } from '@/art/Fruit';

/** Physical properties of each Fruit Squad member.  */
export const FRUIT_PHYSICS: Record<FruitType, { radius: number; density: number; restitution: number; friction: number }> = {
  cherry: { radius: 18, density: 0.004, restitution: 0.35, friction: 0.6 },
  banana: { radius: 18, density: 0.0035, restitution: 0.3, friction: 0.5 },
  grape: { radius: 17, density: 0.004, restitution: 0.35, friction: 0.6 },
  watermelon: { radius: 24, density: 0.0075, restitution: 0.15, friction: 0.8 },
  pineapple: { radius: 19, density: 0.0045, restitution: 0.25, friction: 0.6 },
};

/** Tap-in-flight powers. Speeds are world px per physics step (1/60 s). */
export const ABILITY = {
  /** Cherry Bomb: blast radius, velocity kick at the centre, damage at the centre. */
  cherry: { radius: 150, push: 14, damage: 170 },
  /** Banana Boomerang: curves back toward the slingshot for `ms`, pulling `pull` px/step² left. */
  banana: { ms: 1100, pull: 0.75, lift: 3 },
  /** Watermelon Tank: slams straight down and gets heavier. */
  watermelon: { slam: 24, massScale: 3 },
  /** Pineapple Dash: shoots forward at this speed along its current heading. */
  pineapple: { speed: 34 },
} as const;

/** Grape Splitter: splits into this many extra mini grapes, fanned out by `spread` radians. */
export const MINI_GRAPE = { count: 2, radius: 12, spread: 0.2 } as const;

export const ABILITY_HINT: Record<FruitType, string> = {
  cherry: 'Tap to explode!',
  banana: 'Tap to boomerang back!',
  grape: 'Tap to split!',
  watermelon: 'Tap to slam down!',
  pineapple: 'Tap to dash!',
};
