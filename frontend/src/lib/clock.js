// Simulation clock: real time × speed, scrubbable within ±72 h of the wall clock.
export const LIMIT_MS = 72 * 3600 * 1000;

export function createClock() {
  const c = {
    baseReal: performance.now(),
    baseSim: Date.now(),
    speed: 1,
    paused: false,
    now() {
      if (c.paused) return c.baseSim;
      return c.baseSim + (performance.now() - c.baseReal) * c.speed;
    },
    set(ms) {
      const wall = Date.now();
      c.baseSim = Math.max(wall - LIMIT_MS, Math.min(wall + LIMIT_MS, ms));
      c.baseReal = performance.now();
    },
    setSpeed(s) { c.set(c.now()); c.speed = s; },
    pause(p) { c.set(c.now()); c.paused = p; },
    live() { c.speed = 1; c.paused = false; c.set(Date.now()); },
  };
  return c;
}
