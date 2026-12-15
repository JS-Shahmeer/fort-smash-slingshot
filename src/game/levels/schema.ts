import type { Material } from '@/art/Block';
import type { FruitType } from '@/art/Fruit';

/**
 * Level file format (src/game/levels/data/<world>-<level>.json).
 *
 * Coordinates are in world units (≈ px at zoom 1). x grows to the right, y is the height ABOVE the
 * ground (y = 0 is the ground surface), and every position is the CENTRE of the object.
 * So a 20×80 post standing on the ground has y = 40, and a plank lying on top of it has y = 80 + h/2.
 *
 * Tips for building levels:
 *  - The slingshot sits at x ≈ 180. Put forts between x ≈ 800 and `width - 150`.
 *  - Leave ~1 unit of slack between stacked pieces; the physics settles them.
 *  - Star thresholds: 1 star ≈ just winning, 3 stars ≈ winning with fruit to spare.
 */
export type BlockDef = {
  /** Material: wood (medium), ice (fragile), stone (strong, heavy). */
  m: Material;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Rotation in degrees (optional). */
  a?: number;
  /** Static scenery that can't move or break (cliffs, platforms). */
  fixed?: boolean;
};

export type GoblinSize = 'small' | 'medium' | 'large';

export type GoblinDef = {
  x: number;
  y: number;
  size?: GoblinSize;
  hat?: 'none' | 'helmet' | 'crown';
};

export type LevelData = {
  id: string;
  name: string;
  /** Total world width. The camera never scrolls past it. */
  width: number;
  /** Fruit lineup, first to last. */
  fruits: FruitType[];
  blocks: BlockDef[];
  goblins: GoblinDef[];
  /** Score needed for 1, 2 and 3 stars. */
  stars: [number, number, number];
  /** Optional one-line tip shown on the level intro. */
  hint?: string;
};
