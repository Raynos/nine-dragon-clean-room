// Who walks by goes round somebody standing there: in good time, never nearer than a body's width, and at a walk instead of a lunge.
import { expect, it } from 'vitest';
import { Crowd, type World } from '../../src/town/crowd';
import { planOf } from '../../src/zone/people';

const at = (x: number, z: number): { x: number; y: number; z: number } => ({ x, y: 0, z });
/** they walk along x, he comes along or stands `off` m beside their way: how near they come, and how fast they go at most (m, m/s) */
const passes = (off: number, his = 0): { near: number; fast: number } => {
  const c = new Crowd(); c.add(planOf({ stands: [], rounds: [{ id: 'by', along: [at(-14, 0), at(14, 0)], pace: 1.25 }] }, 'x', { rain: false }).plan);
  const w: World = { hero: at(his ? 12 : 0, off), vel: at(-his, 0), rain: 0, danger: [], keep: [], ready: () => true, feel: () => 0 }; let near = Infinity, fast = 0;
  for (let i = 0; i < 60 * 60; i++) {
    if (his) { w.hero.x -= his / 60; if (w.hero.x < -14) w.hero.x = 14; }
    c.tick(1 / 60, w); for (const a of c.awake) { near = Math.min(near, Math.hypot(a.pos.x - w.hero.x, a.pos.z - w.hero.z)); if (i > 60) fast = Math.max(fast, Math.hypot(a.vel.x, a.vel.z)); }
  }
  return { near: Math.round(near * 100) / 100, fast: Math.round(fast * 100) / 100 };
};

it.each([0, 0.1, -0.1, 0.4, -0.4, 0.8])('goes round him at a walk where he stands %s m beside the way', (off) => {
  const { near, fast } = passes(off); expect(near).toBeGreaterThan(0.8); expect(fast).toBeLessThan(1.75);
});
it('still gets out of his way in time when he comes walking', () => { expect(passes(0, 1.6).near).toBeGreaterThan(0.8); });
