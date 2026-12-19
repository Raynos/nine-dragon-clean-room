// West Market on its own ground, next to the Square and the Station it is walked to from.
import { beforeAll, describe, expect, it } from 'vitest';
import { bakeGround } from '../../src/ground/bake';
import { HandCity } from '../../src/ground/city';
import { FlatNav } from '../../src/ground/flat-nav';
import { SUNNY } from '../../src/ground/sunny';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import type { P3 } from '../../src/places/build';
import { Bot } from '../bot';
import { BLIND, say, sight, type Stretch } from '../ground/sight';
import { noWayDown, runAtWalls, runThrough } from './body';
import { place } from '../../src/places/west-market/layout';
import { AWNINGS, F, LIFE, rampAt, ROUNDS, spots, STEPS, T } from '../../src/places/west-market/plan';

const V = (p: P3): { x: number; y: number; z: number } => ({ x: p[0], y: p[1], z: p[2] });
let city: HandCity, nav: FlatNav;
beforeAll(async () => { city = new HandCity([...SUNNY.filter((p) => p.id !== place.id), place]); nav = new FlatNav(await bakeGround(city)); }, 120_000);
const way = (a: P3, b: P3): number => { const p = nav.path(nav.nearest(V(a), 1.5)!, nav.nearest(V(b), 1.5)!); if (!p || p.some((w) => w.drop)) return Infinity; let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y, p[i].z - p[i - 1].z); return l; };

describe('West Market', () => {
  it('stands everything the story asks for on a floor', () => {
    expect(Object.entries(spots).filter(([, p]) => { const q = nav.nearest(V(p), 0.8); return !q || Math.abs(q.y - p[1]) > 0.3; })).toEqual([]);
  });
  it('is walked to from the Square, and every part of it from its heart and back, with no drop', () => {
    const square = city.pointOf('dragon-gate-square:heart')!, h = spots['west-market:heart'], list = [['the Square', [square.x, square.y, square.z] as P3], ...Object.entries(spots)] as [string, P3][], far = list.map(([n, p]) => `${n} ${way(h, p).toFixed(0)} ${way(p, h).toFixed(0)}`);
    console.log(far.join('\n')); expect(far.filter((l) => l.includes('Inf'))).toEqual([]);
  });
  it('shows the player each next thing of quest 3 with the marker hidden', () => {
    const list: Stretch[] = [
      { from: 'west-market:station', to: 'west-market:heart', what: 'Yee under her lanterns, from the platform', built: { near: 7, up: [1.5, 8] } },
      { from: 'west-market:heart', to: 'west-market:rent-street', what: 'the rent collector' },
      { from: 'west-market:rent-street', to: 'west-market:quiet-height', what: 'the bare arm at the quiet end', built: { near: 4, up: [0.5, 4] } },
      { from: 'west-market:heart', to: 'west-market:quiet-height', what: 'the goldfish, from Yee’s lanterns', mark: 'big-goldfish' },
      { from: 'west-market:station', to: 'west-market:heart', what: 'the name of the way down', mark: 'night-market' },
      { from: 'dragon-gate-square:heart', to: 'west-market:heart', what: 'the market, from the Square', built: { near: 24, up: [3, 11] } },
    ], seen = list.map((s) => sight(city, nav, s));
    for (const s of seen) console.log(say(s)); expect(seen.filter((s) => !s.walk || !s.atStart || s.blind > BLIND).map(say)).toEqual([]);
  });
  it('stands everybody on a floor, and keeps their ways clear', () => {
    const behind = ['sell', 'cook', 'lean'], bad = LIFE.spots.filter((s) => { const q = nav.nearest(V(s.at as P3), behind.includes(s.doing) ? 2.5 : 0.8); return !q || Math.abs(q.y - s.at[1]) > 0.3; }).map((s) => `${s.id} ${s.at.map((v) => v.toFixed(1))}`);
    for (const w of LIFE.ways) w.points.forEach((p, i) => { const c = w.points[(i + 1) % w.points.length]; if ((i + 1 < w.points.length || w.loop) && !nav.lineClear(V(p as P3), V(c as P3))) bad.push(`${w.id} ${p.map((v) => v.toFixed(1))} to ${c.map((v) => v.toFixed(1))}`); });
    expect(bad).toEqual([]);
  });
  it('has no bare paving to cross: something within 10 m wherever you can stand', () => {
    const things = place.build().parts.filter((p) => !p.ghost && p.y + p.hy > 262.4 && p.y - p.hy < 263.5), bad: string[] = [];
    for (let x = -237; x < -145; x += 2) for (let z = -19; z < 84; z += 2) { const q = nav.nearest({ x, y: 262, z }, 0.5); if (!q || Math.abs(q.y - 262) > 0.2) continue; const d = Math.min(...things.map((p) => { const r = p.rot ? Math.hypot(p.hx, p.hz) : 0; return r ? Math.hypot(p.x - x, p.z - z) - Math.min(p.hx, p.hz) : Math.hypot(Math.max(0, Math.abs(p.x - x) - p.hx), Math.max(0, Math.abs(p.z - z) - p.hz)); })); if (d > 10) bad.push(`${x} ${z}: ${d.toFixed(1)}`); }
    expect(bad).toEqual([]);
  });
  it('can be driven up the ramp from the street to the terrace', () => {
    const pts: P3[] = [[-180, 262, 57], ...Array.from({ length: 19 }, (_, i) => rampAt((i / 18) * ROUNDS)), [-163, 274, 22], [-157, 274, 18]];
    const bad = pts.slice(1).map((p, i) => [i, way(pts[i], p), Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1], p[2] - pts[i][2])] as const).filter(([, l, d]) => l > d * 1.6 + 1);
    expect(bad).toEqual([]);
  });
});

describe('West Market, under the hero', () => {
  it('is run from place to place with no stop over half a second, and the camera stays out of the walls', async () => {
    expect(await runThrough(city, nav, ['heart', 'station', 'quiet-height', 'old-well', 'rent-street', 'dumplings', 'scrapyard', 'workshops', 'old-works', 'smith', 'heart'].map((n) => spots[`west-market:${n}`]))).toEqual([]);
  }, 120_000);
  it('holds whoever runs at its walls and rails: nobody falls off, nobody is shut in', async () => { expect(await runAtWalls(city, nav, place, spots['west-market:heart'])).toEqual([]); }, 120_000);
  it('is climbed by the red roofs as well as the steps: five of them, a double jump each', async () => {
    const bot = new Bot(new Place(await Physics.create(), city.geo), V([STEPS.x[0] - 1.3, F, 52.2])), h = bot.hero, was = (): string => [h.pos.x, h.pos.y, h.pos.z].map((v) => v.toFixed(1)).join(' ');
    for (const [z, y] of AWNINGS) {
      bot.pad.press('jump'); bot.run(0.3); bot.pad.release('jump'); bot.run(0.05); bot.pad.press('jump'); bot.run(0.2); bot.stick(0, -1); bot.run(0.1); bot.pad.release('jump'); bot.run(1.2, () => h.pos.z < z + 1); bot.stick(0, 0); bot.run(0.8);
      expect(Math.abs(h.pos.y - y), `the roof at ${z}: ${was()}`).toBeLessThan(0.3);
      bot.stick(0, -0.4); bot.run(2, () => h.pos.z < z - 1); bot.stick(0, 0); bot.run(0.3);
    }
    // and off the last one, over the rail, on to the steps just under their head
    bot.pad.press('jump'); bot.run(0.2); bot.stick(1, 0); bot.run(0.1); bot.pad.release('jump'); bot.run(1.2, () => h.pos.x > STEPS.x[0] + 2); bot.stick(0, 0); bot.run(0.6);
    expect(h.pos.y, was()).toBeGreaterThan(T - 2); expect(nav.path(nav.nearest(h.pos, 1)!, V(spots['west-market:quiet-height']))).toBeTruthy();
  });
  it('lets whoever hooks up to a roof down again', () => { expect(noWayDown(nav, place, spots['west-market:heart'])).toEqual([]); });
});
