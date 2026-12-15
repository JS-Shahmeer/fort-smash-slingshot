import type { FruitType } from '@/art/Fruit';

/** Physical properties of each Fruit Squad member. Abilities arrive in step 3. */
export const FRUIT_PHYSICS: Record<FruitType, { radius: number; density: number; restitution: number; friction: number }> = {
  cherry: { radius: 18, density: 0.004, restitution: 0.35, friction: 0.6 },
  banana: { radius: 18, density: 0.0035, restitution: 0.3, friction: 0.5 },
  grape: { radius: 17, density: 0.004, restitution: 0.35, friction: 0.6 },
  watermelon: { radius: 24, density: 0.0075, restitution: 0.15, friction: 0.8 },
  pineapple: { radius: 19, density: 0.0045, restitution: 0.25, friction: 0.6 },
};
