/**
 * Tiny CPU particle system for debris, juice and star bursts. Particles are pure visuals
 * (no physics bodies) and live in a fixed pool so rendering can use a fixed set of slots.
 */
export const PARTICLE_POOL = 96;
/** Values per particle in the render array: x, y, rotation, size, alpha, colour index, shape. */
export const PARTICLE_STRIDE = 7;

export const Shape = { Rect: 0, Circle: 1, Star: 2, Shard: 3 } as const;
export type ShapeId = (typeof Shape)[keyof typeof Shape];

/** Every colour a particle can have; the render side indexes into this. */
export const PARTICLE_COLORS = [
  '#B5733B',
  '#8A5428',
  '#D0924F', // wood 0-2
  '#A8E6FF',
  '#FFFFFF',
  '#7CCBF0', // ice 3-5
  '#8D99AE',
  '#5C677D',
  '#B5BFCD', // stone 6-8
  '#FFD23F',
  '#FFF07A', // star 9-10
  '#7BC043', // goblin green 11
  '#E8323C',
  '#FFD93B',
  '#8E44AD',
  '#3FA34D',
  '#FF9F1C', // fruit juice 12-16
  '#E9E2D0', // dust puff 17
];

export const COLOR_SETS = {
  wood: [0, 1, 2],
  ice: [3, 4, 5],
  stone: [6, 7, 8],
  star: [9, 10, 9],
  goblin: [11, 11, 17],
  cherry: [12, 12, 4],
  banana: [13, 13, 4],
  grape: [14, 14, 4],
  watermelon: [12, 15, 4],
  pineapple: [16, 13, 4],
  dust: [17, 17, 8],
  fire: [9, 16, 12],
} as const;

type P = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  size: number;
  life: number;
  max: number;
  color: number;
  shape: ShapeId;
  grav: number;
};

export class Particles {
  private pool: P[] = [];
  private next = 0;

  constructor() {
    for (let i = 0; i < PARTICLE_POOL; i++) this.pool.push({ x: 0, y: 0, vx: 0, vy: 0, rot: 0, vr: 0, size: 0, life: 0, max: 1, color: 0, shape: 0, grav: 0 });
  }

  burst(
    x: number,
    y: number,
    count: number,
    opts: {
      colors: readonly number[];
      shape: ShapeId;
      speed: number;
      size: [number, number];
      life?: number;
      spread?: [number, number];
      gravity?: number;
      up?: number;
    },
  ) {
    for (let i = 0; i < count; i++) {
      const p = this.pool[this.next];
      this.next = (this.next + 1) % PARTICLE_POOL;
      const a = opts.spread ? opts.spread[0] + Math.random() * (opts.spread[1] - opts.spread[0]) : Math.random() * Math.PI * 2;
      const s = opts.speed * (0.35 + Math.random() * 0.65);
      p.x = x + (Math.random() - 0.5) * 10;
      p.y = y + (Math.random() - 0.5) * 10;
      p.vx = Math.cos(a) * s;
      p.vy = Math.sin(a) * s - (opts.up ?? 0);
      p.rot = Math.random() * Math.PI * 2;
      p.vr = (Math.random() - 0.5) * 0.4;
      p.size = opts.size[0] + Math.random() * (opts.size[1] - opts.size[0]);
      p.max = p.life = (opts.life ?? 900) * (0.7 + Math.random() * 0.5);
      p.color = opts.colors[i % opts.colors.length];
      p.shape = opts.shape;
      p.grav = opts.gravity ?? 0.25;
    }
  }

  /** dt in ms. */
  update(dt: number) {
    const k = dt / 16.67;
    for (const p of this.pool) {
      if (p.life <= 0) continue;
      p.life -= dt;
      p.vy += p.grav * k;
      p.vx *= 0.99;
      p.x += p.vx * k;
      p.y += p.vy * k;
      p.rot += p.vr * k;
      if (p.y > -p.size / 2 && p.grav > 0) {
        // bounce/slide on the ground
        p.y = -p.size / 2;
        p.vy *= -0.3;
        p.vx *= 0.7;
      }
    }
  }

  get active() {
    return this.pool.some((p) => p.life > 0);
  }

  write(out: number[]) {
    for (let i = 0; i < PARTICLE_POOL; i++) {
      const p = this.pool[i];
      const o = i * PARTICLE_STRIDE;
      const alive = p.life > 0;
      out[o] = p.x;
      out[o + 1] = p.y;
      out[o + 2] = p.rot;
      out[o + 3] = alive ? p.size : 0;
      out[o + 4] = alive ? Math.min(1, (p.life / p.max) * 2) : 0;
      out[o + 5] = p.color;
      out[o + 6] = p.shape;
    }
  }
}
