// P7: over the outer edge of the city he falls as from any other edge. He is never somewhere else in the middle of a fall.
import { describe, expect, it } from 'vitest';
import { KILL_Y } from '../../src/core/safe-ground';
import { Rescue } from '../../src/core/rescue';
import { CUBE_HALF } from '../../src/core/space';
import { M } from '../../src/metrics';
import { Back } from '../../src/move/back';
import { N } from '../../src/move/numbers';
import { box, Hands, yard as bare } from './hands';

/** a roof 80 m up that ends where the world does, with nothing beyond it */
async function rim(umbrella: boolean) {
  const place = await bare([box(CUBE_HALF - 20, 79, 0, 20, 1, 30)]), start = { x: CUBE_HALF - 6, y: 80.03, z: 0 };
  const h = new Hands(place, start, {}, Math.PI / 2), back = new Back(h.hero, () => ({ at: start, facing: 0 })), rescue = new Rescue(h.hero, () => start);
  h.hero.umbrella = umbrella; let jumped = 0, left = { ...start };
  /** the city page's order; a jump of more than 3 m in one tick while he lives is somebody else moving him */
  const tick = (): void => {
    const was = { ...h.hero.pos }, dead = h.hero.dead; h.tick(); back.tick(M.tick / h.hero.pace); rescue.tick(h.hero.dead);
    if (h.hero.grounded && h.hero.st === 'move') left = { ...h.hero.pos };
    if (!dead && Math.hypot(h.hero.pos.x - was.x, h.hero.pos.y - was.y, h.hero.pos.z - was.z) > 3) jumped++;
  };
  return { h, tick, left: () => left, jumped: () => jumped };
}

describe('over the edge of the world', () => {
  it('he falls to the bottom, dies there, and stands again beside where he left', async () => {
    const r = await rim(false), { hero } = r.h;
    r.h.stick(1, 0); for (let i = 0; i < 60 * 20 && !hero.dead; i++) r.tick();
    expect(r.jumped()).toBe(0); expect(hero.dead).toBe(true); expect(hero.pos.x).toBeGreaterThan(CUBE_HALF); expect(hero.pos.y).toBeLessThan(KILL_Y); expect(hero.pos.y).toBeGreaterThan(KILL_Y - 2);
    const from = r.left(); r.h.stick(0, 0); for (let i = 0; i < 60 * 3 && hero.dead; i++) r.tick();
    expect(hero.dead).toBe(false); expect(Math.hypot(hero.pos.x - from.x, hero.pos.y - from.y, hero.pos.z - from.z)).toBeLessThan(N.backWithin);
  });
  it('under his umbrella he can turn round out there and come back in', async () => {
    const r = await rim(true), { hero, pad } = r.h; let out = 0, back = Infinity, held = false, glided = false;
    r.h.stick(1, 0); for (let i = 0; i < 60 * 4 && hero.pos.x < CUBE_HALF + 1; i++) r.tick();
    for (let i = 0; i < 60 * 9 && !hero.dead; i++) { if (hero.drop > N.legsTo + 1 && !held) { held = true; pad.press('jump'); } if (hero.pos.x > CUBE_HALF + 4) r.h.stick(-1, 0); r.tick(); if (hero.st === 'glide') glided = true; out = Math.max(out, hero.pos.x); if (out > CUBE_HALF + 4) back = Math.min(back, hero.pos.x); }
    expect(glided).toBe(true); expect(r.jumped()).toBe(0); expect(out).toBeGreaterThan(CUBE_HALF + 4); expect(back).toBeLessThan(CUBE_HALF);
  });
});
