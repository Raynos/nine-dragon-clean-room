// P7: over the outer edge of the city he falls as from any other edge. He is never somewhere else in the middle of a fall.
import { describe, expect, it } from 'vitest';
import { KILL_Y } from '../../src/core/safe-ground';
import { Rescue } from '../../src/core/rescue';
import { CUBE_HALF } from '../../src/core/space';
import { M } from '../../src/metrics';
import { Back } from '../../src/move/back';
import { N } from '../../src/move/numbers';
import { box, floor, Hands, yard as bare } from './hands';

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

describe('nobody stands on air', () => {
  const high = 40;
  it('put on an edge or a corner with his middle out over the drop he steps back on to the floor, and stays there', async () => {
    const place = await bare([floor(0), box(0, high - 1, 0, 5, 1, 5)]), wrong: string[] = []; let n = 0;
    for (const stick of [0, 0.4]) for (let i = 0; i < 40; i++) {
      // over a side by 5 to 32 cm, or over the corner
      const by = 0.05 + 0.27 * ((i * 7) % 20) / 19, k = 0.7071, at = i % 4 ? { x: 5 + by, z: -4 + (i % 9) } : { x: 5 + by * k, z: 5 + by * k };
      const h = new Hands(place, { x: 0, y: high + 0.03, z: 0 }, {}, 0), { hero } = h; h.run(0.2); hero.umbrella = false; hero.teleport({ x: at.x, y: high - 0.2 + 0.36 - Math.sqrt(0.36 ** 2 - by ** 2), z: at.z });
      h.stick(stick, 0); h.run(1.5); const p = hero.pos; n++; if (!hero.grounded || p.y < high - 0.05 || p.x > 5.02 || p.z > 5.02) wrong.push(`${i} stick ${stick}, ${by.toFixed(2)} out: ${hero.st} ${p.x.toFixed(2)} ${p.y.toFixed(2)} ${p.z.toFixed(2)}`); h.remove();
    }
    if (process.env.SAY) console.log('over an edge', n, 'still out or gone', wrong.length, wrong.slice(0, 6)); expect(wrong).toEqual([]);
  });
  it('and it moves nobody else: over a crack, on a narrow strip, on a stair, and off a low ledge he may still walk', async () => {
    const place = await bare([floor(0), box(-3, high - 1, 0, 2.8, 1, 5), box(3, high - 1, 0, 2.8, 1, 5), box(0, high / 2, 20, 0.12, high / 2, 5), box(20, 0.5, 0, 3, 0.5, 3), ...Array.from({ length: 10 }, (_, i) => box(-20, 0.09 * (i + 1), i * 0.3, 1, 0.09 * (i + 1), 0.15))]);
    const stays = (x: number, y: number, z: number): number => { const h = new Hands(place, { x, y, z }, {}, 0); h.hero.umbrella = false; h.run(0.3); const a = { ...h.hero.pos }; h.run(2); const p = h.hero.pos, d = Math.hypot(p.x - a.x, p.y - a.y, p.z - a.z); h.remove(); return d; };
    expect(stays(0, high + 0.05, 0)).toBeLessThan(0.05); expect(stays(0, high + 0.05, 20)).toBeLessThan(0.05); for (let i = 0; i < 9; i++) expect(stays(-20, 0.18 * (i + 1) + 0.1, i * 0.3 + 0.1)).toBeLessThan(0.1);
    const h = new Hands(place, { x: 20, y: 1.05, z: 0 }, {}, 0); h.stick(0.4, 0); expect(h.run(9, () => h.hero.pos.y < 0.2)).toBe(true); h.remove();
  });
  it('but where a wall stands so that he can never step back, he walks off by his keys', async () => {
    // (the rim of a home, 24 cm wide before its wall: 24 December 2026)
    const place = await bare([floor(0), box(0, high / 2, 0, 3, high / 2, 3), box(0, high + 1.5, 0, 3, 1.5, 2.76)]), h = new Hands(place, { x: 0, y: high + 0.03, z: 3.12 }, {}, 0), { hero } = h; hero.roams = true; h.run(1);
    expect(hero.pos.y).toBeGreaterThan(high - 0.1); h.stick(1, 0); expect(h.run(4, () => hero.pos.x > 1 || hero.pos.y < high - 1)).toBe(true); h.remove();
  });
});
