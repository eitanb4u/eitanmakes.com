/**
 * A tiny damped-spring integrator, used by every physical motion on the site.
 * Springs keep velocity between targets, so motion never "snaps":
 * follow-through, overshoot and settle come for free.
 */
export class Spring {
  value: number;
  target: number;
  velocity = 0;
  stiffness: number;
  damping: number;

  constructor(value: number, stiffness = 260, damping = 24) {
    this.value = value;
    this.target = value;
    this.stiffness = stiffness;
    this.damping = damping;
  }

  /** Advance by dt seconds (semi-implicit Euler, sub-stepped for stability). */
  step(dt: number) {
    const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      const force = -this.stiffness * (this.value - this.target) - this.damping * this.velocity;
      this.velocity += force * h;
      this.value += this.velocity * h;
    }
  }

  get settled() {
    return Math.abs(this.velocity) < 0.02 && Math.abs(this.value - this.target) < 0.02;
  }

  set(value: number) {
    this.value = value;
    this.target = value;
    this.velocity = 0;
  }

  config(stiffness: number, damping: number) {
    this.stiffness = stiffness;
    this.damping = damping;
    return this;
  }
}

/** One shared rAF loop that only runs while something is moving. */
type Tick = (dt: number) => boolean; // return true while still animating
const ticks = new Set<Tick>();
let raf = 0;
let last = 0;

function loop(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000 || 1 / 60);
  last = now;
  for (const t of ticks) if (!t(dt)) ticks.delete(t);
  raf = ticks.size ? requestAnimationFrame(loop) : 0;
}

export function animate(tick: Tick) {
  ticks.add(tick);
  if (!raf) {
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }
}

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
