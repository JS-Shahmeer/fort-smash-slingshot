import type { GoblinSize } from '../levels/schema';

export const GOBLIN_SPEC: Record<GoblinSize, { radius: number; health: number; density: number }> = {
  small: { radius: 15, health: 28, density: 0.0016 },
  medium: { radius: 21, health: 45, density: 0.0016 },
  large: { radius: 29, health: 85, density: 0.0018 },
};
