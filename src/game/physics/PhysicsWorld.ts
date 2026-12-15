import Matter from 'matter-js';
import { MAX_STEPS_PER_FRAME, STEP_MS } from './constants';

const { Engine, Bodies, Composite, Events } = Matter;

export type ImpactHandler = (a: Matter.Body, b: Matter.Body, speed: number) => void;

/**
 * Thin wrapper around a matter-js engine:
 *  - fixed 1/60 s steps driven by an accumulator, decoupled from the render frame rate
 *  - sleeping enabled so settled stacks cost nothing
 *  - extra solver iterations for stable stacking
 *  - reports every new contact with its impact speed along the contact normal
 */
export class PhysicsWorld {
  readonly engine: Matter.Engine;
  private accumulator = 0;
  private readonly onCollision: (e: Matter.IEventCollision<Matter.Engine>) => void;
  /** Game-time multiplier (slow motion). 1 = normal. */
  timeScale = 1;

  constructor(onImpact: ImpactHandler) {
    this.engine = Engine.create({
      enableSleeping: true,
      positionIterations: 12,
      velocityIterations: 10,
      constraintIterations: 4,
    });
    this.engine.gravity.y = 1;

    // Ground: a wide static slab whose top surface is y = 0.
    const ground = Bodies.rectangle(0, 500, 40000, 1000, { isStatic: true, friction: 0.9, label: 'ground' });
    Composite.add(this.engine.world, ground);

    this.onCollision = (e) => {
      for (const pair of e.pairs) {
        const { bodyA, bodyB, collision } = pair;
        const n = collision.normal;
        const rvx = bodyA.velocity.x - bodyB.velocity.x;
        const rvy = bodyA.velocity.y - bodyB.velocity.y;
        const speed = Math.abs(rvx * n.x + rvy * n.y);
        onImpact(bodyA, bodyB, speed);
      }
    };
    Events.on(this.engine, 'collisionStart', this.onCollision);
  }

  add(body: Matter.Body) {
    Composite.add(this.engine.world, body);
  }

  remove(body: Matter.Body) {
    Composite.remove(this.engine.world, body);
  }

  /** Advance by a real-time delta (ms). Returns how many fixed steps ran. */
  advance(realDeltaMs: number): number {
    this.accumulator += Math.min(realDeltaMs, 100) * this.timeScale;
    let steps = 0;
    while (this.accumulator >= STEP_MS && steps < MAX_STEPS_PER_FRAME) {
      Engine.update(this.engine, STEP_MS);
      this.accumulator -= STEP_MS;
      steps++;
    }
    if (steps === MAX_STEPS_PER_FRAME) this.accumulator = 0; // fell behind: drop time rather than spiral
    return steps;
  }

  dispose() {
    Events.off(this.engine, 'collisionStart', this.onCollision);
    Composite.clear(this.engine.world, false);
    Engine.clear(this.engine);
  }
}
