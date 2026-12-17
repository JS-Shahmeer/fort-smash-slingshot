import Matter from 'matter-js';
import type { SharedValue } from 'react-native-reanimated';
import type { Material } from '@/art/Block';
import type { FruitType } from '@/art/Fruit';
import { playSfx } from '@/audio/AudioManager';
import { reportError } from '@/diagnostics/crashReporter';
import type { SoundName } from '@/audio/sounds';
import { haptics } from '@/audio/haptics';
import { Camera } from './camera/Camera';
import { ABILITY, FRUIT_PHYSICS, MINI_GRAPE } from './entities/fruits';
import { GOBLIN_SPEC } from './entities/goblins';
import type { LevelData } from './levels/schema';
import { COLOR_SETS, PARTICLE_POOL, PARTICLE_STRIDE, Particles, Shape } from './Particles';
import { DAMAGE, FRUIT_AIR_FRICTION, GRAVITY_PER_STEP, MAX_FLIGHT_MS, REST_SPEED, SCORE, SLING } from './physics/constants';
import { MATERIALS, blockHealth, blockPoints } from './physics/materials';
import { PhysicsWorld } from './physics/PhysicsWorld';

const { Bodies, Body } = Matter;

/** Values per entity in the pose array: x, y, angle, vx, vy, extra (fruit squash). */
export const POSE_STRIDE = 6;
export const TRAJECTORY_DOTS = 22;
/** Screen pixels of finger travel for a full-power pull. */
const PULL_PX = 120;

export type Phase = 'intro' | 'aiming' | 'flying' | 'settling' | 'won' | 'lost';

export type BlockModel = { id: number; slot: number; m: Material; w: number; h: number; damage: 0 | 1 | 2; fixed: boolean };
export type GoblinModel = { id: number; slot: number; r: number; hat: 'none' | 'helmet' | 'crown'; hurt: boolean };
/** `ability`: 'ready' while a launched fruit can still use its power, 'used' after. `mini`: a split-off grape. */
export type FruitModel = { id: number; slot: number; type: FruitType; state: FruitState; mini: boolean; ability: 'ready' | 'used' | 'none' };
export type FruitState = 'queued' | 'loaded' | 'flying' | 'spent';
export type RenderModel = { blocks: BlockModel[]; goblins: GoblinModel[]; fruits: FruitModel[] };
export type FloatText = { id: number; x: number; y: number; text: string; color: string; born: number; big?: boolean };
export type LevelResult = { won: boolean; score: number; stars: 0 | 1 | 2 | 3 };

export type SessionOutputs = {
  /** POSE_STRIDE numbers per slot. */
  poses: SharedValue<number[]>;
  /** [x, y, zoom] */
  camera: SharedValue<number[]>;
  /** [pouchX, pouchY, pulling 0/1, stretch 0..1, lookX, lookY] */
  aim: SharedValue<number[]>;
  /** x,y pairs; NaN marks unused dots. */
  trajectory: SharedValue<number[]>;
  particles: SharedValue<number[]>;
};

export type SessionEvents = {
  onModel: (m: RenderModel) => void;
  onScore: (score: number) => void;
  onPhase: (p: Phase) => void;
  onFloat: (f: FloatText) => void;
  onResult: (r: LevelResult) => void;
};

type BlockEnt = BlockModel & { kind: 'block'; body: Matter.Body; hp: number; maxHp: number; points: number; alive: boolean };
type GoblinEnt = GoblinModel & { kind: 'goblin'; body: Matter.Body; hp: number; maxHp: number; alive: boolean };
type FruitEnt = FruitModel & {
  kind: 'fruit';
  body: Matter.Body | null;
  launchedAt: number;
  slowSince: number;
  hit: boolean;
  squash: number;
  boomerangUntil: number;
};
type Ent = BlockEnt | GoblinEnt | FruitEnt;

const deg = Math.PI / 180;

/**
 * Runs one attempt at a level: physics, turn flow, scoring and camera. Lives on the JS thread and
 * pushes per-frame data to the UI thread through shared values; React only re-renders on structural
 * changes (a block cracks or breaks, a fruit is loaded, …).
 */
export class GameSession {
  readonly camera: Camera;
  private world: PhysicsWorld;
  private particles = new Particles();
  private blocks: BlockEnt[] = [];
  private goblins: GoblinEnt[] = [];
  private fruits: FruitEnt[] = [];
  private byBody = new Map<number, Ent>();
  private slots = 0;

  phase: Phase = 'intro';
  score = 0;
  paused = false;

  /** Game time in ms (stops while paused). */
  private time = 0;
  private lastFrame = 0;
  private raf = 0;
  private phaseStart = 0;
  private winAt = -1;
  private slowMoUntil = -1;
  private resultSent = false;
  private floatId = 0;
  private lastSound: Partial<Record<SoundName, number>> = {};
  private fortX: number;

  // aiming
  private pulling = false;
  private pouch: { x: number; y: number } = { x: SLING.x, y: -SLING.restY };
  private pouchVel = { x: 0, y: 0 };
  private pointerMode: 'none' | 'pull' | 'pan' = 'none';
  private trajectoryShown = true;
  private particlesShown = true;

  constructor(
    private level: LevelData,
    width: number,
    height: number,
    private out: SessionOutputs,
    private events: SessionEvents,
  ) {
    const xs = [...level.blocks.map((b) => b.x + b.w / 2), ...level.goblins.map((g) => g.x + 30)];
    const xsLeft = level.blocks.map((b) => b.x - b.w / 2);
    const fortRight = xs.length ? Math.max(...xs) : level.width - 200;
    const fortTop = Math.max(0, ...level.blocks.map((b) => b.y + b.h / 2), ...level.goblins.map((g) => g.y + 30));
    this.fortX = xsLeft.length ? (Math.min(...xsLeft) + fortRight) / 2 : level.width - 400;
    this.camera = new Camera(width, height, level.width, fortRight, fortTop);
    this.world = new PhysicsWorld((a, b, s) => this.onImpact(a, b, s));
    this.build();
    // Intro: start close on the fort, then pull back to the aiming view that shows it all.
    this.camera.targetLookAt(this.fortX, 2.5, this.camera.baseZoom);
    this.camera.snap();
    this.emitModel();
    this.writeOutputs();
  }

  // ================================================================== setup

  private build() {
    let id = 0;
    for (const d of this.level.blocks) {
      const spec = MATERIALS[d.m];
      const body = Bodies.rectangle(d.x, -d.y, d.w, d.h, {
        angle: (d.a ?? 0) * deg,
        density: spec.density,
        friction: spec.friction,
        frictionStatic: 1,
        restitution: spec.restitution,
        isStatic: !!d.fixed,
        sleepThreshold: 40,
        slop: 0.02,
        chamfer: { radius: 1.5 },
      });
      const hp = blockHealth(d.m, d.w, d.h);
      const ent: BlockEnt = {
        kind: 'block',
        id: id++,
        slot: this.slots++,
        m: d.m,
        w: d.w,
        h: d.h,
        damage: 0,
        fixed: !!d.fixed,
        body,
        hp,
        maxHp: hp,
        points: blockPoints(d.m, d.w, d.h),
        alive: true,
      };
      this.blocks.push(ent);
      this.byBody.set(body.id, ent);
      this.world.add(body);
    }
    for (const g of this.level.goblins) {
      const spec = GOBLIN_SPEC[g.size ?? 'medium'];
      const body = Bodies.circle(g.x, -g.y, spec.radius, { density: spec.density, friction: 0.8, restitution: 0.15, sleepThreshold: 40 });
      const ent: GoblinEnt = {
        kind: 'goblin',
        id: id++,
        slot: this.slots++,
        r: spec.radius,
        hat: g.hat ?? (g.size === 'large' ? 'helmet' : 'none'),
        hurt: false,
        body,
        hp: spec.health,
        maxHp: spec.health,
        alive: true,
      };
      this.goblins.push(ent);
      this.byBody.set(body.id, ent);
      this.world.add(body);
    }
    const fruit = (type: FruitType, state: FruitState, mini: boolean): FruitEnt => ({
      kind: 'fruit',
      id: id++,
      slot: this.slots++,
      type,
      state,
      mini,
      ability: 'none',
      body: null,
      launchedAt: 0,
      slowSince: -1,
      hit: false,
      squash: 0,
      boomerangUntil: -1,
    });
    for (const type of this.level.fruits) this.fruits.push(fruit(type, 'queued', false));
    // Split grapes get their render slots up front; they stay 'spent' (hidden) until the split.
    const grapes = this.level.fruits.filter((t) => t === 'grape').length;
    for (let i = 0; i < grapes * MINI_GRAPE.count; i++) this.fruits.push(fruit('grape', 'spent', true));
  }

  private disposed = false;
  private lastPoses: number[] = [];
  private lastCam: number[] = [];
  private lastAim: number[] = [];

  start() {
    this.lastFrame = Date.now();
    const loop = () => {
      if (this.disposed) return;
      const now = Date.now();
      const dt = Math.min(50, now - this.lastFrame);
      this.lastFrame = now;
      try {
        this.frame(dt);
      } catch (e) {
        // Report once and stop this attempt rather than closing the app.
        reportError(e, `game loop (level ${this.level.id}, phase ${this.phase})`);
        this.disposed = true;
        return;
      }
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.world.dispose();
  }

  setPaused(p: boolean) {
    this.paused = p;
  }

  // ================================================================== per frame

  private frame(dt: number) {
    if (!this.paused) {
      this.time += dt;
      this.world.timeScale = this.time < this.slowMoUntil ? 0.3 : 1;
      this.applyFruitForces(dt * this.world.timeScale);
      this.world.advance(dt);
      this.particles.update(dt * this.world.timeScale);
      this.updateTurn();
      this.updatePouch(dt);
    }
    this.updateCamera(dt);
    this.writeOutputs();
  }

  private setPhase(p: Phase) {
    this.phase = p;
    this.phaseStart = this.time;
    this.events.onPhase(p);
  }

  private get flyingFruit() {
    return this.fruits.find((f) => f.state === 'flying');
  }

  private updateTurn() {
    const t = this.time - this.phaseStart;

    // Fruits: squash decay, out-of-play detection.
    for (const f of this.fruits) {
      f.squash *= 0.86;
      if (f.state !== 'flying' || !f.body) continue;
      const b = f.body;
      const out = b.position.x < -400 || b.position.x > this.level.width + 300;
      if (b.speed < REST_SPEED) {
        if (f.slowSince < 0) f.slowSince = this.time;
      } else f.slowSince = -1;
      const rested = f.slowSince >= 0 && this.time - f.slowSince > 800;
      if (out || rested || this.time - f.launchedAt > MAX_FLIGHT_MS) this.retireFruit(f);
    }

    // Goblins pushed off the map count as defeated.
    for (const g of this.goblins) {
      if (g.alive && (g.body.position.x < -300 || g.body.position.x > this.level.width + 300)) this.defeatGoblin(g);
    }

    // Win: short slow-mo, let things tumble, then tally.
    if (this.winAt < 0 && this.goblins.every((g) => !g.alive) && this.phase !== 'won') {
      this.winAt = this.time;
      this.slowMoUntil = this.time + 500 * 0.3; // 0.5 s of real time at 0.3× speed
    }
    if (this.winAt >= 0 && this.phase !== 'won' && this.time - this.winAt > 1700) {
      this.finishWin();
      return;
    }

    switch (this.phase) {
      case 'intro':
        if (t > 1000 && t < 1100) this.camera.targetSling(1.8);
        if (t > 2300) this.beginAiming();
        break;
      case 'flying':
        if (!this.flyingFruit) this.setPhase('settling');
        break;
      case 'settling': {
        const calm = this.dynamicBodies().every((b) => b.isSleeping || b.speed < 0.3);
        if ((t > 800 && calm) || t > 3500) {
          if (this.winAt >= 0) return; // win tally will take over
          if (this.fruits.some((f) => f.state === 'queued')) this.beginAiming();
          else this.finishLoss();
        }
        break;
      }
      case 'won':
        if (!this.resultSent && t > 1400) {
          this.resultSent = true;
          this.events.onResult({ won: true, score: this.score, stars: this.starsFor(this.score) });
        }
        break;
      case 'lost':
        if (!this.resultSent && t > 900) {
          this.resultSent = true;
          this.events.onResult({ won: false, score: this.score, stars: 0 });
        }
        break;
    }
  }

  private dynamicBodies() {
    const list: Matter.Body[] = [];
    for (const b of this.blocks) if (b.alive && !b.fixed) list.push(b.body);
    for (const g of this.goblins) if (g.alive) list.push(g.body);
    return list;
  }

  private beginAiming() {
    const next = this.fruits.find((f) => f.state === 'queued');
    if (!next) return;
    next.state = 'loaded';
    this.pouch = { x: SLING.x, y: -SLING.restY };
    this.pouchVel = { x: 0, y: 0 };
    this.camera.releaseManual();
    this.camera.targetSling();
    this.setPhase('aiming');
    this.emitModel();
  }

  private finishWin() {
    this.setPhase('won');
    const left = this.fruits.filter((f) => f.state === 'queued' || f.state === 'loaded');
    left.forEach((f, i) => {
      this.addScore(SCORE.unusedFruit);
      this.float(SLING.x + 10 + i * 40, -SLING.restY - 60 - i * 30, `+${SCORE.unusedFruit}`, '#FFD23F', true);
      f.state = 'spent';
    });
    this.emitModel();
    playSfx('winJingle');
    haptics.success();
  }

  private finishLoss() {
    this.setPhase('lost');
    playSfx('goblinLaugh');
    haptics.error();
  }

  starsFor(score: number): 0 | 1 | 2 | 3 {
    const [a, b, c] = this.level.stars;
    return score >= c ? 3 : score >= b ? 2 : score >= a ? 1 : 0;
  }

  // ================================================================== aiming & input

  private get loaded() {
    return this.fruits.find((f) => f.state === 'loaded');
  }

  /** Touch down (screen px). Returns what the touch will do. */
  pointerDown(sx: number, sy: number): 'pull' | 'pan' {
    if (this.paused) return (this.pointerMode = 'pan');
    if (this.phase === 'intro' && this.time > 400) {
      // Tap to skip the fly-over.
      this.beginAiming();
      this.pointerMode = 'none';
      return 'pan';
    }
    if (this.phase === 'flying') {
      const f = this.fruits.find((x) => x.state === 'flying' && x.ability === 'ready');
      if (f) {
        this.useAbility(f);
        this.pointerMode = 'none';
        return 'pan';
      }
    }
    const p = this.camera.toScreen(this.pouch.x, this.pouch.y);
    const near = Math.hypot(sx - p.x, sy - p.y) < SLING.grabRadius;
    if (this.phase === 'aiming' && this.loaded && near) {
      this.pointerMode = 'pull';
      this.pulling = true;
      this.camera.releaseManual();
      this.camera.targetSling(6);
      playSfx('stretch', 0.7);
      haptics.tap();
      return 'pull';
    }
    this.pointerMode = 'pan';
    this.camera.beginPan();
    return 'pan';
  }

  pointerMove(sx: number, sy: number, tx: number, ty: number) {
    if (this.pointerMode === 'pan') {
      this.camera.pan(tx, ty);
      return;
    }
    if (this.pointerMode !== 'pull' || !this.loaded) return;
    // Finger travel maps to pull at a fixed rate, whatever the zoom: a full pull is PULL_PX of drag.
    const rest = this.camera.toScreen(SLING.x, -SLING.restY);
    const restX = SLING.x;
    const restY = -SLING.restY;
    const k = SLING.maxPull / PULL_PX;
    let dx = (sx - rest.x) * k;
    let dy = (sy - rest.y) * k;
    const len = Math.hypot(dx, dy);
    if (len > SLING.maxPull) {
      dx = (dx / len) * SLING.maxPull;
      dy = (dy / len) * SLING.maxPull;
    }
    const r = FRUIT_PHYSICS[this.loaded.type].radius;
    const y = Math.min(restY + dy, -r - 2);
    const prev = Math.hypot(this.pouch.x - restX, this.pouch.y - restY);
    this.pouch = { x: restX + dx, y };
    const now = Math.hypot(dx, y - restY);
    // A soft tick as the band passes the halfway mark.
    if (prev < SLING.maxPull * 0.5 && now >= SLING.maxPull * 0.5) haptics.tap();
    if (prev < SLING.maxPull * 0.97 && now >= SLING.maxPull * 0.97) haptics.medium();
  }

  pointerUp() {
    if (this.pointerMode === 'pull') this.release();
    this.pointerMode = 'none';
  }

  beginPinch(fx: number, fy: number) {
    if (this.pointerMode === 'pull') return;
    this.camera.beginPinch(fx, fy);
  }

  pinch(scale: number, fx: number, fy: number) {
    if (this.pointerMode === 'pull') return;
    this.camera.pinch(scale, fx, fy);
  }

  private release() {
    this.pulling = false;
    const f = this.loaded;
    if (!f) return;
    const dx = this.pouch.x - SLING.x;
    const dy = this.pouch.y + SLING.restY;
    const pull = Math.hypot(dx, dy);
    if (pull < SLING.minPull) return; // too short: band springs back, no shot
    const spec = FRUIT_PHYSICS[f.type];
    const body = Bodies.circle(this.pouch.x, this.pouch.y, spec.radius, {
      density: spec.density,
      restitution: spec.restitution,
      friction: spec.friction,
      frictionAir: FRUIT_AIR_FRICTION,
      sleepThreshold: 1e9, // a fruit never sleeps; we retire it ourselves
    });
    this.world.add(body);
    Body.setVelocity(body, { x: -dx * SLING.power, y: -dy * SLING.power });
    f.body = body;
    f.state = 'flying';
    f.ability = 'ready';
    f.launchedAt = this.time;
    f.squash = -0.6; // negative = stretch along the launch direction
    this.byBody.set(body.id, f);
    this.pouchVel = { x: -dx * 0.5, y: -dy * 0.5 };
    playSfx('whoosh');
    haptics.medium();
    this.camera.releaseManual();
    this.setPhase('flying');
    this.emitModel();
  }

  /** Spring the empty pouch back to rest after a shot or a cancelled pull. */
  private updatePouch(dt: number) {
    if (this.pulling) return;
    const k = dt / 16.67;
    const rx = SLING.x;
    const ry = -SLING.restY;
    this.pouchVel.x = (this.pouchVel.x + (rx - this.pouch.x) * 0.3 * k) * 0.78;
    this.pouchVel.y = (this.pouchVel.y + (ry - this.pouch.y) * 0.3 * k) * 0.78;
    this.pouch.x += this.pouchVel.x * k;
    this.pouch.y += this.pouchVel.y * k;
  }

  private retireFruit(f: FruitEnt) {
    if (!f.body) return;
    const { x, y } = f.body.position;
    this.particles.burst(x, y, 10, { colors: COLOR_SETS.dust, shape: Shape.Circle, speed: 3, size: [6, 14], life: 600, gravity: -0.02 });
    playSfx('pop', 0.6);
    this.world.remove(f.body);
    this.byBody.delete(f.body.id);
    f.body = null;
    f.state = 'spent';
    if (f.ability === 'ready') f.ability = 'used';
    this.emitModel();
  }

  // ================================================================== damage

  private onImpact(a: Matter.Body, b: Matter.Body, speed: number) {
    const ea = this.byBody.get(a.id);
    const eb = this.byBody.get(b.id);
    if (!ea && !eb) return;

    // Fruit squash + juice on any solid hit.
    for (const [e, other] of [
      [ea, b],
      [eb, a],
    ] as const) {
      if (e?.kind === 'fruit' && speed > 2) {
        // After the first solid hit only the Cherry Bomb can still go off.
        if (!e.hit && e.ability === 'ready' && e.type !== 'cherry') {
          e.ability = 'used';
          this.emitModel();
        }
        e.hit = true;
        e.squash = Math.min(1, speed / 14);
        if (speed > 5 && e.body) {
          this.particles.burst(e.body.position.x, e.body.position.y, 6, {
            colors: COLOR_SETS[e.type],
            shape: Shape.Circle,
            speed: speed * 0.35,
            size: [4, 8],
            life: 500,
          });
          this.sound('splat', Math.min(1, speed / 15));
        }
        if (other.label === 'ground' && speed > 4) haptics.tap();
      }
    }

    if (this.time < DAMAGE.settleGraceMs) return;
    const ma = a.isStatic ? Infinity : a.mass;
    const mb = b.isStatic ? Infinity : b.mass;
    const reduced = ma === Infinity ? mb : mb === Infinity ? ma : (ma * mb) / (ma + mb);
    const impulse = reduced * speed;
    let dmg = Math.max(0, impulse - DAMAGE.threshold) * DAMAGE.scale;
    if (dmg <= 0) return;
    const fruitGoblin = (ea?.kind === 'fruit' && eb?.kind === 'goblin') || (eb?.kind === 'fruit' && ea?.kind === 'goblin');
    if (fruitGoblin) dmg *= DAMAGE.directHitBonus;
    if (ea) this.damage(ea, dmg);
    if (eb) this.damage(eb, dmg);
    if (impulse > 60) {
      haptics.heavy();
      this.camera.shake(Math.min(8, impulse / 20));
    }
  }

  private damage(e: Ent, dmg: number) {
    if (e.kind === 'fruit') return;
    if (e.kind === 'block') {
      if (!e.alive || e.fixed) return;
      e.hp -= dmg;
      if (e.hp <= 0) return this.breakBlock(e);
      const ratio = e.hp / e.maxHp;
      const stage: 0 | 1 | 2 = ratio < 0.35 ? 2 : ratio < 0.72 ? 1 : 0;
      if (stage !== e.damage) {
        e.damage = stage;
        this.sound(MATERIALS[e.m].crackSound, 0.45);
        this.emitModel();
      }
      return;
    }
    if (!e.alive) return;
    e.hp -= dmg;
    if (e.hp <= 0) this.defeatGoblin(e);
    else if (!e.hurt) {
      e.hurt = true;
      this.emitModel();
    }
  }

  private breakBlock(e: BlockEnt) {
    e.alive = false;
    const { x, y } = e.body.position;
    this.world.remove(e.body);
    this.byBody.delete(e.body.id);
    const count = Math.min(14, 5 + Math.round((e.w * e.h) / 500));
    const shape = e.m === 'ice' ? Shape.Shard : e.m === 'stone' ? Shape.Circle : Shape.Rect;
    this.particles.burst(x, y, count, { colors: COLOR_SETS[e.m], shape, speed: 5, size: e.m === 'stone' ? [5, 11] : [6, 14], life: 1000, up: 2 });
    if (e.m === 'stone') this.particles.burst(x, y, 6, { colors: COLOR_SETS.dust, shape: Shape.Circle, speed: 1.5, size: [12, 22], life: 700, gravity: -0.01 });
    this.sound(MATERIALS[e.m].crackSound, 1);
    this.addScore(e.points);
    this.float(x, y - 10, `+${e.points}`, '#FFFFFF');
    this.emitModel();
  }

  private defeatGoblin(g: GoblinEnt) {
    g.alive = false;
    const { x, y } = g.body.position;
    this.world.remove(g.body);
    this.byBody.delete(g.body.id);
    this.particles.burst(x, y, 10, { colors: COLOR_SETS.star, shape: Shape.Star, speed: 6, size: [10, 16], life: 900, gravity: 0.08, up: 1 });
    this.particles.burst(x, y, 8, { colors: COLOR_SETS.goblin, shape: Shape.Circle, speed: 2.5, size: [10, 20], life: 650, gravity: -0.03 });
    this.sound('goblinDefeat', 1);
    haptics.medium();
    this.addScore(SCORE.goblin);
    this.float(x, y - g.r - 10, `+${SCORE.goblin}`, '#B8F07A', true);
    if (this.goblins.every((o) => !o.alive)) {
      // Last goblin: zoom punch, a heavy thump and a burst of stars.
      this.camera.punch(0.14);
      this.camera.shake(8);
      haptics.heavy();
      this.particles.burst(x, y, 14, { colors: COLOR_SETS.star, shape: Shape.Star, speed: 9, size: [12, 20], life: 1100, gravity: 0.06, up: 2 });
      playSfx('starChime', 0.8);
    } else this.camera.punch(0.04);
    this.emitModel();
  }

  private addScore(p: number) {
    this.score += p;
    this.events.onScore(this.score);
  }

  private float(x: number, y: number, text: string, color: string, big = false) {
    this.events.onFloat({ id: this.floatId++, x, y, text, color, born: Date.now(), big });
  }

  private sound(name: SoundName, volume: number) {
    const now = Date.now();
    if (now - (this.lastSound[name] ?? 0) < 70) return;
    this.lastSound[name] = now;
    playSfx(name, volume);
  }

  // ================================================================== abilities

  /** Tap while a fruit is flying: each Fruit Squad member has one power. */
  private useAbility(f: FruitEnt) {
    const b = f.body;
    if (!b) return;
    f.ability = 'used';
    const { x, y } = b.position;
    const v = b.velocity;
    const speed = Math.hypot(v.x, v.y) || 1;
    haptics.medium();
    switch (f.type) {
      case 'cherry':
        this.explode(f);
        return; // explode emits the model
      case 'banana':
        f.boomerangUntil = this.time + ABILITY.banana.ms;
        Body.setVelocity(b, { x: v.x * 1.1, y: Math.min(v.y, 0) - ABILITY.banana.lift });
        Body.setAngularVelocity(b, -0.45);
        this.particles.burst(x, y, 8, { colors: COLOR_SETS.banana, shape: Shape.Star, speed: 3, size: [6, 10], life: 450 });
        playSfx('boost', 0.7);
        break;
      case 'grape': {
        const ang = Math.atan2(v.y, v.x);
        const minis = this.fruits.filter((m) => m.mini && m.state === 'spent' && !m.body).slice(0, MINI_GRAPE.count);
        minis.forEach((m, i) => {
          const a = ang + (i % 2 === 0 ? -1 : 1) * MINI_GRAPE.spread * (1 + Math.floor(i / 2));
          const body = Bodies.circle(x, y, MINI_GRAPE.radius, {
            density: FRUIT_PHYSICS.grape.density,
            restitution: FRUIT_PHYSICS.grape.restitution,
            friction: FRUIT_PHYSICS.grape.friction,
            frictionAir: FRUIT_AIR_FRICTION,
            sleepThreshold: 1e9,
          });
          this.world.add(body);
          Body.setVelocity(body, { x: Math.cos(a) * speed, y: Math.sin(a) * speed });
          m.body = body;
          m.state = 'flying';
          m.launchedAt = this.time;
          m.hit = false;
          m.slowSince = -1;
          m.squash = -0.4;
          this.byBody.set(body.id, m);
        });
        this.particles.burst(x, y, 10, { colors: COLOR_SETS.grape, shape: Shape.Circle, speed: 3.5, size: [5, 10], life: 450 });
        playSfx('pop', 0.9);
        break;
      }
      case 'watermelon':
        Body.setMass(b, b.mass * ABILITY.watermelon.massScale);
        Body.setVelocity(b, { x: v.x * 0.35, y: Math.max(v.y, 0) + ABILITY.watermelon.slam });
        f.squash = -0.5;
        this.particles.burst(x, y, 8, { colors: COLOR_SETS.watermelon, shape: Shape.Circle, speed: 2.5, size: [6, 12], life: 400 });
        playSfx('whoosh', 1);
        break;
      case 'pineapple': {
        const k = Math.max(speed, ABILITY.pineapple.speed) / speed;
        Body.setVelocity(b, { x: v.x * k, y: v.y * k });
        f.squash = -0.8;
        this.particles.burst(x, y, 12, { colors: COLOR_SETS.fire, shape: Shape.Star, speed: 4, size: [6, 12], life: 500 });
        playSfx('boost', 1);
        break;
      }
    }
    this.emitModel();
  }

  /** Cherry Bomb: blast that shoves and damages everything nearby, then the cherry is gone. */
  private explode(f: FruitEnt) {
    const b = f.body;
    if (!b) return;
    const { x, y } = b.position;
    const { radius, push, damage } = ABILITY.cherry;
    for (const e of [...this.blocks, ...this.goblins]) {
      if (!e.alive) continue;
      const p = e.body.position;
      const dx = p.x - x;
      const dy = p.y - y;
      const d = Math.hypot(dx, dy);
      if (d > radius) continue;
      const fall = 1 - d / radius;
      if (!e.body.isStatic) {
        const kick = (push * fall) / Math.max(1, Math.sqrt(e.body.mass / 3));
        Matter.Sleeping.set(e.body, false);
        Body.setVelocity(e.body, { x: e.body.velocity.x + (dx / (d || 1)) * kick, y: e.body.velocity.y + (dy / (d || 1)) * kick - kick * 0.3 });
        Body.setAngularVelocity(e.body, e.body.angularVelocity + (Math.random() - 0.5) * 0.2 * fall);
      }
      this.damage(e, damage * fall);
    }
    this.particles.burst(x, y, 18, { colors: COLOR_SETS.fire, shape: Shape.Star, speed: 8, size: [10, 18], life: 700, up: 1 });
    this.particles.burst(x, y, 10, { colors: COLOR_SETS.dust, shape: Shape.Circle, speed: 3, size: [16, 30], life: 800, gravity: -0.03 });
    this.particles.burst(x, y, 8, { colors: COLOR_SETS.cherry, shape: Shape.Circle, speed: 6, size: [5, 10], life: 600 });
    playSfx('boom', 1);
    haptics.heavy();
    this.camera.shake(12);
    this.world.remove(b);
    this.byBody.delete(b.id);
    f.body = null;
    f.state = 'spent';
    this.emitModel();
  }

  /** Continuous forces: the Banana Boomerang curves back while its power lasts. */
  private applyFruitForces(dt: number) {
    const k = dt / 16.67;
    for (const f of this.fruits) {
      if (!f.body || f.boomerangUntil < this.time) continue;
      const v = f.body.velocity;
      Body.setVelocity(f.body, { x: v.x - ABILITY.banana.pull * k, y: v.y - GRAVITY_PER_STEP * 0.6 * k });
    }
  }

  // ================================================================== camera

  private updateCamera(dt: number) {
    const f = this.flyingFruit;
    if (this.phase === 'flying' && f?.body) this.camera.targetFollow(f.body.position.x, f.body.position.y);
    else if (this.phase === 'settling' && this.time - this.phaseStart < 50)
      this.camera.targetLookAt(Math.max(this.fortX, this.camera.x + this.camera.W / 2 / this.camera.zoom), 1.5);
    this.camera.update(dt);
  }

  // ================================================================== output

  private emitModel() {
    this.events.onModel({
      blocks: this.blocks.filter((b) => b.alive).map(({ id, slot, m, w, h, damage, fixed }) => ({ id, slot, m, w, h, damage, fixed })),
      goblins: this.goblins.filter((g) => g.alive).map(({ id, slot, r, hat, hurt }) => ({ id, slot, r, hat, hurt })),
      fruits: this.fruits.map(({ id, slot, type, state, mini, ability }) => ({ id, slot, type, state, mini, ability })),
    });
  }

  private writeOutputs() {
    const poses = new Array(this.slots * POSE_STRIDE).fill(0);
    const put = (slot: number, b: Matter.Body, extra = 0) => {
      const o = slot * POSE_STRIDE;
      poses[o] = b.position.x;
      poses[o + 1] = b.position.y;
      poses[o + 2] = b.angle;
      poses[o + 3] = b.velocity.x;
      poses[o + 4] = b.velocity.y;
      poses[o + 5] = extra;
    };
    for (const b of this.blocks) if (b.alive) put(b.slot, b.body);
    for (const g of this.goblins) if (g.alive) put(g.slot, g.body, 1 - g.hp / g.maxHp);
    for (const f of this.fruits) {
      if (f.body) put(f.slot, f.body, f.squash);
      else if (f.state === 'loaded') {
        const o = f.slot * POSE_STRIDE;
        poses[o] = this.pouch.x;
        poses[o + 1] = this.pouch.y;
        poses[o + 5] = 0;
      }
    }
    // Only hand data to the UI thread when it changed: every set re-runs all the transforms there.
    if (!sameArray(poses, this.lastPoses)) {
      this.out.poses.set(poses);
      this.lastPoses = poses;
    }

    const cam = this.camera;
    // Punch zooms around the screen centre: shift x/y so the middle of the view stays put.
    const z = cam.zoom * cam.punchZoom;
    const cx = cam.x + cam.W / 2 / cam.zoom - cam.W / 2 / z;
    const cy = cam.y + (cam.H / 2 - cam.groundY) / cam.zoom - (cam.H / 2 - cam.groundY) / z;
    const camOut = [cx + cam.shakeX, cy + cam.shakeY, z];
    if (!sameArray(camOut, this.lastCam, 0.01)) {
      this.out.camera.set(camOut);
      this.lastCam = camOut;
    }

    const dx = this.pouch.x - SLING.x;
    const dy = this.pouch.y + SLING.restY;
    const pull = Math.hypot(dx, dy);
    const aimOut = [
      this.pouch.x,
      this.pouch.y,
      this.pulling ? 1 : 0,
      Math.min(1, pull / SLING.maxPull),
      pull > 1 ? -dx / pull : 0.4,
      pull > 1 ? -dy / pull : 0,
    ];
    if (!sameArray(aimOut, this.lastAim, 0.01)) {
      this.out.aim.set(aimOut);
      this.lastAim = aimOut;
    }

    // Only send the trajectory and particles across when they change: they're the biggest arrays.
    const showTrajectory = this.pulling && pull >= SLING.minPull;
    if (showTrajectory) this.out.trajectory.set(this.computeTrajectory(dx, dy));
    else if (this.trajectoryShown) this.out.trajectory.set(EMPTY_TRAJECTORY);
    this.trajectoryShown = showTrajectory;

    const particlesActive = this.particles.active;
    if (particlesActive || this.particlesShown) {
      const parts = new Array(PARTICLE_POOL * PARTICLE_STRIDE);
      this.particles.write(parts);
      this.out.particles.set(parts);
    }
    this.particlesShown = particlesActive;
  }

  /** Dotted preview of the first ~35% of the flight arc. */
  private computeTrajectory(dx: number, dy: number) {
    let x = this.pouch.x;
    let y = this.pouch.y;
    let vx = -dx * SLING.power;
    let vy = -dy * SLING.power;
    const pts: number[] = [];
    // First find how long the whole flight lasts (until it lands or leaves the level).
    let steps = 0;
    {
      let sx = x;
      let sy = y;
      let svx = vx;
      let svy = vy;
      while (sy < 0 && sx < this.level.width + 200 && steps < 600) {
        svy += GRAVITY_PER_STEP;
        svx *= 1 - FRUIT_AIR_FRICTION;
        svy *= 1 - FRUIT_AIR_FRICTION;
        sx += svx;
        sy += svy;
        steps++;
      }
    }
    const shown = Math.max(12, Math.floor(steps * 0.35));
    const every = Math.max(2, Math.floor(shown / TRAJECTORY_DOTS));
    for (let i = 1; i <= shown && pts.length < TRAJECTORY_DOTS * 2; i++) {
      vy += GRAVITY_PER_STEP;
      vx *= 1 - FRUIT_AIR_FRICTION;
      vy *= 1 - FRUIT_AIR_FRICTION;
      x += vx;
      y += vy;
      if (i % every === 0) pts.push(x, y);
    }
    while (pts.length < TRAJECTORY_DOTS * 2) pts.push(NaN, NaN);
    return pts;
  }
}

function sameArray(a: number[], b: number[], eps = 0.001) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > eps) return false;
  return true;
}

const EMPTY_TRAJECTORY = new Array(TRAJECTORY_DOTS * 2).fill(NaN);
