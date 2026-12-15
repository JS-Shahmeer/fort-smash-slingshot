/** Physics + gameplay tuning in one place. Velocities are in units per 1/60 s step. */
export const STEP_MS = 1000 / 60;
export const MAX_STEPS_PER_FRAME = 4;

/** Gravity added to vertical speed each step (matter's default 0.001 * 16.67²). */
export const GRAVITY_PER_STEP = 0.001 * STEP_MS * STEP_MS;
export const FRUIT_AIR_FRICTION = 0.004;

export const SLING = {
  x: 180,
  /** Height of the pouch at rest, above the ground. */
  restY: 116,
  forkHeight: 124,
  /** Half the gap between the fork's arm tips. */
  armSpread: 24,
  /** Longest pull, in world units. */
  maxPull: 100,
  /** Pull shorter than this cancels the shot. */
  minPull: 18,
  /** Launch speed per unit of pull. */
  power: 0.25,
  /** Touch radius (screen px) for grabbing the fruit. */
  grabRadius: 70,
} as const;

/** Damage = max(0, impulse − threshold) × scale, impulse = reduced mass × impact speed. */
export const DAMAGE = {
  threshold: 4,
  scale: 7,
  /** Ignore impacts this long after a level starts while stacks settle (ms). */
  settleGraceMs: 1500,
  /** Fruit hitting a goblin directly counts extra. */
  directHitBonus: 1.8,
};

export const SCORE = {
  goblin: 5000,
  unusedFruit: 10000,
};

/** How long a fruit can stay in play after launch before the next turn starts (ms). */
export const MAX_FLIGHT_MS = 9000;
/** Speed below which a fruit counts as stopped. */
export const REST_SPEED = 0.25;
