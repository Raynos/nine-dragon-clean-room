// Dragon Vein on its own ground, joined to Taiping Ward and West Market: one way from daylight to daylight along one red
// pipe, the same pipe's top back, and a plain way up from anywhere. The hero's own body runs it (body.ts).
import { beforeAll, describe, expect, it } from 'vitest';
import { bakeGround } from '../../src/ground/bake';
import { HandCity } from '../../src/ground/city';
import { FlatNav } from '../../src/ground/flat-nav';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import type { P3 } from '../../src/places/build';
import { place } from '../../src/places/dragon-vein/layout';
import { CORNERS, DOES, F, FOOT_AT, INNER, LIFE, MARKET, OUT, PIPE_JOIN, spots, SCAFFOLD, STAGE, STEAM, STREET, TUNNEL, VEIN, WELL, YARD } from '../../src/places/dragon-vein/plan';
import { place as taiping } from '../../src/places/taiping-ward/layout';
import { VEIN_JOIN } from '../../src/places/taiping-ward/plan';
import { place as market } from '../../src/places/west-market/layout';
import { VEIN_STAIR, WELL as MOUTH } from '../../src/places/west-market/plan';
import { Bot } from '../bot';
import { BLIND, say, sight, type Stretch } from '../ground/sight';
import { noWayDown, runAtWalls, runThrough } from './body';

const V = (p: P3): { x: number; y: number; z: number } => ({ x: p[0], y: p[1], z: p[2] }), at = (n: string): P3 => spots[`dragon-vein:${n}`], HEART = at('heart'), GATE: P3 = [-113, F, 14], RANGE = 15;
const extra: Record<string, P3> = { 'dragon-vein:gate': GATE, 'dragon-vein:well-foot': [-166, F, -13], 'dragon-vein:stair-foot': FOOT_AT, 'dragon-vein:last-corner': CORNERS[3], 'dragon-vein:first-corner': CORNERS[0],
  'dragon-vein:street-mouth': [-137, F, -14], 'dragon-vein:corner-2': CORNERS[1], 'dragon-vein:corner-3': CORNERS[2], 'dragon-vein:out': OUT };
let city: HandCity, nav: FlatNav;
beforeAll(async () => { city = new HandCity([{ ...place, spots: { ...spots, ...extra } }, taiping, market]); nav = new FlatNav(await bakeGround(city)); }, 120_000);
const length = (p: { x: number; y: number; z: number }[], a: { x: number; y: number; z: number }): number => { let l = 0, o = a; for (const q of p) { l += Math.hypot(q.x - o.x, q.y - o.y, q.z - o.z); o = q; } return l; };
const way = (a: P3, b: P3): number => { const p = nav.path(nav.nearest(V(a), 1.5)!, nav.nearest(V(b), 1.5)!); return !p || p.some((w) => w.drop) ? Infinity : length(p, V(a)); };

describe('Dragon Vein', () => {
  it('stands everything the story asks for on a floor, and walks to it from the bridge and back, with no drop', () => {
    expect(Object.entries(spots).filter(([, p]) => { const q = nav.nearest(V(p), 0.8); return !q || Math.abs(q.y - p[1]) > 0.3; }).map(([n]) => n)).toEqual([]);
    // (from the top of the pipe the short way home is the planks; the stair is there too)
    const back = (p: P3): number => Math.min(way(p, GATE), way(p, CORNERS[0]) + way(CORNERS[0], GATE));
    const far = Object.entries({ ...spots, ...extra }).map(([n, p]) => `${n} ${way(GATE, p).toFixed(0)} ${back(p).toFixed(0)} ${way(p, OUT).toFixed(0)}`); console.log(far.join('\n')); expect(far.filter((l) => l.includes('Inf'))).toEqual([]);
  });
  it('opens both shut ways: Taiping’s gate, level, and the stair up into the middle of the Market’s ramp', () => {
    expect(PIPE_JOIN).toEqual({ at: VEIN_JOIN.at, wide: VEIN_JOIN.wide }); expect(VEIN_STAIR.x).toEqual([...TUNNEL.x].map((v) => expect.closeTo(v, 3))); expect(VEIN_STAIR.z).toEqual([TUNNEL.hole, TUNNEL.z[1]]); expect([WELL.x, WELL.z]).toEqual([MOUTH.x, MOUTH.z]);
    expect(way(HEART, taiping.spots['taiping-ward:heart'])).toBeLessThan(160); expect(way(HEART, market.spots['west-market:heart'])).toBeLessThan(330); expect(way(market.spots['west-market:heart'], HEART)).toBeLessThan(330);
  });
  it('shows the player each next thing of both quests with the marker hidden', () => {
    const D = 'dragon-vein:', list: Stretch[] = [
      { from: `${D}gate`, to: `${D}way-in`, what: 'Chow, from the bridge' },
      { from: `${D}gate`, to: `${D}heart`, what: 'the Dial, from the bridge', mark: 'the-dial' },
      { from: `${D}way-in`, to: `${D}wheel-first`, what: 'the first wheel, from Chow', mark: 'wheel-first' },
      { from: `${D}wheel-first`, to: `${D}wheel-second`, what: 'the second wheel, from the first', mark: 'wheel-second' },
      { from: `${D}wheel-second`, to: `${D}pipe-foot`, what: 'Chow, from the second wheel' },
      { from: `${D}pipe-way`, to: `${D}pipe-top`, what: 'the Dial, from the top of the pipe', mark: 'the-dial' },
      { from: `${D}stair-foot`, to: `${D}gate`, what: 'the Vein, from the foot of the stair', mark: 'the-vein' },
      { from: `${D}heart`, to: `${D}gate`, what: 'the gate out, from Ma', mark: 'pipe-gate' },
      { from: 'taiping-ward:vein-look', to: `${D}heart`, what: 'the Dial, from Taiping’s chalk street', mark: 'the-dial' },
    ];
    const seen = list.filter((s) => !s.from.startsWith('taiping')).map((s) => sight(city, nav, s)); for (const s of seen) console.log(say(s));
    expect(seen.slice(0, 6).filter((s) => !s.walk || !s.atStart || s.blind > BLIND).map(say)).toEqual([]); expect(seen.slice(6).filter((s) => !s.atStart).map(say)).toEqual([]);
  });
  it('shows the way up to daylight from anywhere on the main way, sign by sign, at the quest’s own bar', () => {
    const D = 'dragon-vein:', home = (from: string, to: string, mark: string): Stretch => ({ from: D + from, to: D + to, what: `${mark}, from ${from}`, mark });
    const steps = [home('gate', 'street-mouth', 'day-yard'), home('way-in', 'street-mouth', 'day-yard'), home('heart', 'street-mouth', 'day-yard'), home('street-mouth', 'well-foot', 'day-street'), home('main-street', 'well-foot', 'day-street'), home('wheel-second', 'stair-foot', 'day-foot'), home('well-foot', 'stair-foot', 'day-foot'),
      home('stair-foot', 'first-corner', 'day-1'), home('pipe-way', 'first-corner', 'day-1'), home('first-corner', 'corner-2', 'day-2'), home('corner-2', 'corner-3', 'day-3'), home('corner-3', 'last-corner', 'day-4'), home('last-corner', 'out', 'vein-mouth')], main = steps.map((s) => sight(city, nav, s));
    // (a ray finds a board right overhead; a player does not: where a stretch begins, its sign is under 40 degrees up)
    const marks = place.build().marks, up = (s: Stretch): number => { const e = spots[s.from] ?? extra[s.from]; return Math.min(...marks.filter((m) => m.id === s.mark).map((m) => (Math.atan2(m.at[1] + m.size![1] / 2 - e[1] - 1.6, Math.hypot(m.at[0] - e[0], m.at[2] - e[2])) * 180) / Math.PI)); };
    expect(steps.filter((s) => !(up(s) < 40)).map((s) => `${s.what}: ${up(s).toFixed(0)} degrees up`)).toEqual([]);
    // out of the bays off it: the next sign is in sight as soon as one is back on the main way
    const bays = [home('bath', 'street-mouth', 'day-yard'), home('ledge', 'well-foot', 'day-street')].map((s) => sight(city, nav, s));
    for (const s of [...main, ...bays]) console.log(`home: ${say(s)}`);
    expect(main.filter((s) => !s.walk || !s.atStart || s.blind > BLIND).map(say)).toEqual([]); expect(bays.filter((s) => !s.walk || s.blind > BLIND).map(say)).toEqual([]);
  });
  it('has the ring at the top of the pipe in reach of Chow at its foot, and the Dial’s in reach of the yard', () => {
    const ring = (id: string) => place.build().anchors.find((a) => a.id === id)!, far = (p: P3, id: string): number => { const r = ring(id); return Math.hypot(r.x - p[0], r.y - p[1] - 1.2, r.z - p[2]); };
    expect(far(at('pipe-foot'), 'vein-top')).toBeLessThan(RANGE); expect(far([-147.4, F, -17], 'vein-roof')).toBeLessThan(RANGE); expect(far([-128, F, -16], 'vein-stage')).toBeLessThan(RANGE); expect(far([-128, F, -16], 'vein-stage')).toBeGreaterThan(3);
  });
  it('nobody walks 50 m without something to do', () => {
    const bad: string[] = [], heights = [F, VEIN.top, ...CORNERS.map((c) => c[1])];
    const check = (x: number, y: number, z: number): void => { const q = nav.nearest({ x, y, z }, 0.6); if (!q || Math.abs(q.y - y) > 0.6) return; const near = Math.min(...DOES.map(([, p]) => { if (Math.hypot(p[0] - x, p[1] - y, p[2] - z) > 25) return Infinity; const w = nav.path(q, nav.nearest(V(p), 1.5)!); return w && !w.some((c) => c.drop) ? length(w, q) : Infinity; })); if (near > 25) bad.push(`${x} ${q.y.toFixed(0)} ${z}: ${near.toFixed(0)}`); };
    for (let x = WELL.x[0] + 1; x < YARD.x[1]; x += 3) for (let z = YARD.z[0] + 1; z < 16; z += 3) for (const y of heights) check(x, y, z);
    // (and up the flights and the tunnel)
    const ends: P3[] = [[FOOT_AT[0], F, INNER.z[1]], ...CORNERS, OUT]; for (let i = 0; i + 1 < ends.length; i++) for (let t = 0.1; t < 1; t += 0.1) check(...([0, 1, 2].map((k) => ends[i][k] + (ends[i + 1][k] - ends[i][k]) * t) as [number, number, number]));
    expect(DOES.filter(([, p]) => !nav.nearest(V(p), 1.5)).map(([n]) => n)).toEqual([]); expect(bad).toEqual([]);
  });
  it('stands everybody on a floor, and keeps their ways clear', () => {
    const behind = ['sell', 'cook', 'lean'], bad = LIFE.spots.filter((s) => { const q = nav.nearest(V(s.at as P3), behind.includes(s.doing) ? 2.5 : 0.8); return !q || Math.abs(q.y - s.at[1]) > 0.35; }).map((s) => `${s.id} ${s.at.map((v) => v.toFixed(1))}`);
    for (const w of LIFE.ways) w.points.forEach((p, i) => { const c = w.points[i + 1]; if (c && !nav.lineClear(V(p as P3), V(c as P3))) bad.push(`${w.id} ${p.map((v) => v.toFixed(1))} to ${c.map((v) => v.toFixed(1))}`); });
    expect(bad).toEqual([]);
  });
});

describe('Dragon Vein, under the hero', () => {
  it('is run the way the quests go, then up into the Market and back down, with no stop and the camera out of the walls', async () => {
    expect(await runThrough(city, nav, [GATE, ...['way-in', 'bath', 'wheel-first', 'main-street', 'ledge', 'wheel-second', 'condensers', 'pipe-foot'].map(at), ...CORNERS.slice(0, 1), at('pipe-way'), at('pipe-top'), CORNERS[0], ...CORNERS.slice(1), OUT, CORNERS[3], HEART, at('bath-wheel'), GATE, VEIN_JOIN.at])).toEqual([]);
  }, 120_000);
  it('holds whoever runs at its rails: nobody falls off, nobody is shut in', async () => { expect(await runAtWalls(city, nav, place, HEART)).toEqual([]); }, 120_000);
  it('lets whoever hooks up come down again', () => { expect(noWayDown(nav, place, HEART)).toEqual([]); });
  it('drops from the Dial to the yard by three planks, each a jump back up', async () => {
    const bot = new Bot(new Place(await Physics.create(), city.geo), V([-119, VEIN.top, -25])), h = bot.hero, was = (): string => [h.pos.x, h.pos.y, h.pos.z].map((v) => v.toFixed(1)).join(' ');
    bot.stick(1, 0); const x = SCAFFOLD.x[3] + 0.4, off = bot.run(4, () => h.pos.x > x); bot.stick(0, 0); bot.run(1.5);
    expect(off, was()).toBe(true); expect(Math.abs(h.pos.y - F), was()).toBeLessThan(0.3); expect(nav.path(nav.nearest(h.pos, 1.5)!, nav.nearest(V(HEART), 1.5)!)).toBeTruthy();
    // and back up: under each plank's open side, two jumps and a push, as a player does it
    for (const k of [2, 1, 0, -1]) {
      const y = VEIN.top - SCAFFOLD.step * (k + 1), to = k < 0 ? STAGE.x[1] - 1 : (SCAFFOLD.x[k] + SCAFFOLD.x[k + 1]) / 2;
      const edge = k < 0 ? STAGE.x[1] : SCAFFOLD.x[k + 1]!; bot.stick(-0.4, 0); bot.run(2, () => h.pos.x < edge + 1); bot.stick(0, 0); bot.run(0.2);
      bot.pad.press('jump'); bot.run(0.3); bot.pad.release('jump'); bot.run(0.05); bot.pad.press('jump'); bot.run(0.2); bot.stick(-1, 0); bot.run(0.1); bot.pad.release('jump'); bot.run(1.2, () => h.pos.x < to); bot.stick(0, 0); bot.run(1);
      expect(Math.abs(h.pos.y - y), `plank ${k}: ${was()}`).toBeLessThan(0.3);
    }
  });
  it('is climbed with the hook: from Chow to the top of the pipe, from the street to the houses’ roof, and from the yard back up to the Dial', async () => {
    const bot = new Bot(new Place(await Physics.create(), city.geo), V(at('pipe-foot'))), h = bot.hero, rings = place.build().anchors, bad: string[] = [];
    const pull = (id: string): void => {
      const a = rings.find((r) => r.id === id)!, dx = a.x - h.pos.x, dz = a.z - h.pos.z, l = Math.hypot(dx, dz) || 1; bot.stick((dx / l) * 0.12, (dz / l) * 0.12); bot.run(0.2); bot.stick(0, 0);
      const got = bot.run(1, () => { const e = h.eye; bot.look.yaw = Math.atan2(-(a.x - e.x), -(a.z - e.z)); bot.look.pitch = Math.atan2(a.y - e.y, Math.hypot(a.x - e.x, a.z - e.z)); return h.hook?.id === id; });
      if (!got) { bad.push(`${id} is not offered`); return; } bot.pad.tap('grapple'); bot.run(0.1); bot.run(3.5, () => h.grounded && h.st === 'move'); bot.run(0.4); if (Math.hypot(h.pos.x - a.land!.x, h.pos.y - a.land!.y, h.pos.z - a.land!.z) > 1.5) bad.push(`${id} put down at ${[h.pos.x, h.pos.y, h.pos.z].map((v) => v.toFixed(1))}`);
    };
    pull('vein-top'); h.teleport(V([-147.4, F, -16.6])); bot.run(0.2); pull('vein-roof'); h.teleport(V([-129, F, -16.4])); bot.run(0.2); pull('vein-stage'); expect(bad).toEqual([]);
  });
  it('lifts an umbrella from the floor of the Well over the Market’s terrace, hands off or with the stick held any way, and it lands there', async () => {
    const [x, z] = STEAM.at, phys = await Physics.create(), place = new Place(phys, city.geo), to = [-156, 274, 10];
    for (const [sx, sy] of [[0, 0], [0, 1], [1, 0], [-1, -1], [0, -1]]) {
      const bot = new Bot(place, V([x + 3, F, z]), 0), h = bot.hero, l = Math.hypot(sx, sy) || 1, secs = (): string => `stick ${sx} ${sy}: ${(bot.n / 60).toFixed(0)} s, ${[h.pos.x, h.pos.y, h.pos.z].map((v) => v.toFixed(1))}`;
      bot.pad.press('jump'); bot.run(0.5);
      const up = bot.run(20, () => { bot.stick(sx / l, sy / l); return h.pos.y > to[1] + 5; }); expect(up, secs()).toBe(true); bot.pad.release('jump'); console.log(`up the Well: ${secs()}`);
      const down = bot.run(12, () => { const dx = to[0] - h.pos.x, dz = to[2] - h.pos.z, d = Math.hypot(dx, dz) || 1; bot.stick(dx / d, dz / d); if (d < 3 && h.st === 'glide') bot.pad.tap('jump'); return h.grounded; });
      expect(down, secs()).toBe(true); expect(Math.abs(h.pos.y - to[1]), secs()).toBeLessThan(0.5); expect(Math.hypot(h.pos.x - to[0], h.pos.z - to[2]), secs()).toBeLessThan(9);
    }
  });
});
