// Taiping Ward on its own ground: one court, one stair down to it, one street out of it. Everything quest 5 asks for is
// stood on, walked to and seen from the place before; the hero's own body runs it (body.ts).
import { beforeAll, describe, expect, it } from 'vitest';
import { bakeGround } from '../../src/ground/bake';
import { HandCity } from '../../src/ground/city';
import { FlatNav } from '../../src/ground/flat-nav';
import { M } from '../../src/metrics';
import type { P3 } from '../../src/places/build';
import { place } from '../../src/places/taiping-ward/layout';
import { COURT, DOES, F, GATE, LIFE, PLANK, spots } from '../../src/places/taiping-ward/plan';
import { Bot } from '../bot';
import { BLIND, say, sight, type Stretch } from '../ground/sight';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { noWayDown, runAtWalls, runThrough } from './body';

const V = (p: P3): { x: number; y: number; z: number } => ({ x: p[0], y: p[1], z: p[2] }), HEART = spots['taiping-ward:heart'], IN = place.spawn.at;
let city: HandCity, nav: FlatNav;
beforeAll(async () => { city = new HandCity([{ ...place, spots: { ...spots, 'taiping-ward:way-in': IN } }]); nav = new FlatNav(await bakeGround(city)); }, 120_000);
const way = (a: P3, b: P3): number => { const p = nav.path(nav.nearest(V(a), 1.5)!, nav.nearest(V(b), 1.5)!); if (!p || p.some((w) => w.drop)) return Infinity; let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y, p[i].z - p[i - 1].z); return l; };

describe('Taiping Ward', () => {
  it('stands everything the story asks for on a floor, and walks to it from the Gate and back, with no drop', () => {
    expect(Object.entries(spots).filter(([, p]) => { const q = nav.nearest(V(p), 0.8); return !q || Math.abs(q.y - p[1]) > 0.3; })).toEqual([]);
    const far = Object.entries(spots).map(([n, p]) => `${n} ${way(IN, p).toFixed(0)} ${way(p, IN).toFixed(0)}`); console.log(far.join('\n')); expect(far.filter((l) => l.includes('Inf'))).toEqual([]);
  });
  it('shows the player each next thing of quest 5 with the marker hidden', () => {
    const list: Stretch[] = [
      { from: 'taiping-ward:way-in', to: 'taiping-ward:heart', what: 'Mr. Ho’s red awning, from the Gate', mark: 'mr-ho' },
      { from: 'taiping-ward:heart', to: 'taiping-ward:chalk-first', what: 'the first chalk, from the pot', mark: 'chalk 62' },
      { from: 'taiping-ward:chalk-first', to: 'taiping-ward:chalk-last', what: 'the last number, down the street', mark: 'cot' },
      { from: 'taiping-ward:heart', to: 'taiping-ward:dentist', what: 'the giant tooth, from the pot', mark: 'giant-tooth' },
      { from: 'taiping-ward:heart', to: 'taiping-ward:way-in', what: 'the stair home, from the pot', mark: 'gate-stair' },
    ], seen = list.map((s) => sight(city, nav, s));
    for (const s of seen) console.log(say(s)); expect(seen.filter((s) => !s.walk || !s.atStart || s.blind > BLIND).map(say)).toEqual([]);
  });
  it('is one court at one height: at least two thirds of the ground you can walk to is on it', () => {
    let on = 0, all = 0; for (let x = -119.5; x < -34; x += 1) for (let z = 17.5; z < 112; z += 1) for (const y of [F, GATE, 187, 202, 206, 198, 190]) { const q = nav.nearest({ x, y, z }, 0.4); if (!q || Math.abs(q.y - y) > 1.9) continue; all++; if (Math.abs(q.y - F) < 0.3) on++; }
    expect(on / all).toBeGreaterThan(0.66);
  });
  it('nobody walks 50 m without something to do, and nothing is bare to cross', () => {
    const things = place.build().parts.filter((p) => !p.ghost && p.y + p.hy > F + 0.4 && p.y - p.hy < F + 1.5), bad: string[] = [];
    for (let x = -119; x < -34; x += 3) for (let z = 18; z < 112; z += 3) for (const y of [F, GATE, 187, 201]) {
      const q = nav.nearest({ x, y, z }, 0.6); if (!q || Math.abs(q.y - y) > 0.4) continue;
      if (!DOES.some(([, p]) => Math.hypot(p[0] - x, p[2] - z) < 25 && Math.abs(p[1] - y) < 9 && (() => { const w = nav.path(q, nav.nearest(V(p), 1.5) ?? q); let l = 0; if (!w) return false; for (let i = 1; i < w.length; i++) l += Math.hypot(w[i].x - w[i - 1].x, w[i].z - w[i - 1].z); return l < 25; })())) bad.push(`${x} ${y} ${z}: nothing to do`);
      if (y === F) { const d = Math.min(...things.map((p) => Math.hypot(Math.max(0, Math.abs(p.x - x) - p.hx), Math.max(0, Math.abs(p.z - z) - p.hz)))); if (d > 10) bad.push(`${x} ${z}: bare for ${d.toFixed(1)} m`); }
    }
    expect(DOES.filter(([, p]) => !nav.nearest(V(p), 1.5)).map(([n]) => n)).toEqual([]); expect(bad).toEqual([]);
  });
  it('stands everybody on a floor, and keeps their ways clear', () => {
    const behind = ['sell', 'cook', 'lean'], bad = LIFE.spots.filter((s) => { const q = nav.nearest(V(s.at as P3), behind.includes(s.doing) ? 2.5 : 0.8); return !q || Math.abs(q.y - s.at[1]) > 0.3; }).map((s) => `${s.id} ${s.at.map((v) => v.toFixed(1))}`);
    for (const w of LIFE.ways) w.points.forEach((p, i) => { const c = w.points[(i + 1) % w.points.length]; if ((i + 1 < w.points.length || w.loop) && !nav.lineClear(V(p as P3), V(c as P3))) bad.push(`${w.id} ${p.map((v) => v.toFixed(1))} to ${c.map((v) => v.toFixed(1))}`); });
    expect(bad).toEqual([]);
  });
});

describe('Taiping Ward, under the hero', () => {
  it('is run from place to place with no stop over half a second, and the camera stays out of the walls', async () => {
    expect(await runThrough(city, nav, [IN, ...['heart', 'dentist', 'chalk-first', 'chalk-last', 'cut-through', 'kitchen', 'drips', 'laundry', 'hall-lift', 'heart'].map((n) => spots[`taiping-ward:${n}`]), IN])).toEqual([]);
  }, 120_000);
  it('holds whoever runs at its walls and rails: nobody falls off, nobody is shut in', async () => { expect(await runAtWalls(city, nav, place, HEART)).toEqual([]); }, 120_000);
  it('lets whoever hooks up to a roof down again', () => { expect(noWayDown(nav, place, HEART)).toEqual([]); });
  it('can be glided into: off the plank and down beside the pot', async () => {
    const at: P3 = [PLANK.x, GATE + 0.2, 92], bot = new Bot(new Place(await Physics.create(), city.geo), V(at)), h = bot.hero, to = [-72, 76]; h.teleport(V(at)); bot.run(0.2); bot.pad.tap('jump');
    for (let n = 0; n < 60 * 14; n++) { const dx = to[0] - h.pos.x, dz = to[1] - h.pos.z, d = Math.hypot(dx, dz); bot.stick(d > 0.5 ? dx / d : 0, d > 0.5 ? dz / d : 0); if (n === 30) bot.pad.press('jump'); bot.tick(); if (n > 50 && h.grounded) break; }
    expect(Math.abs(h.pos.y - F), `down at ${h.pos.x.toFixed(1)} ${h.pos.y.toFixed(1)} ${h.pos.z.toFixed(1)}`).toBeLessThan(0.5); expect(Math.hypot(h.pos.x - HEART[0], h.pos.z - HEART[2])).toBeLessThan(14); expect(h.pos.x).toBeGreaterThan(COURT.x[0]); expect(M.runSpeed).toBeGreaterThan(0);
  });
});
