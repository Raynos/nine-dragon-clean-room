// The Kite Roofs' rising air, flown with the real body: from the street to the roof of the engine house without touching the ground, and back up from
// the net under the street. With KITE_CITY=<the city's file, .city.gz> the same is flown between all that stands there.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import places from '../../pages/city/places.json';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { PERCH, ridgeRims, ridgeSolids, WALK } from '../../src/districts/kite-roofs/ridge';
import { GUSTS, blows, gustOf } from '../../src/districts/kite-roofs/air';
import { BRIDGE, ENGINE, HALF, HOUSES, LINE, NET, STAIR, STREET, middle } from '../../src/districts/kite-roofs/where';
import { hooks } from '../../src/districts/kite-roofs/hooks';
import { FLIGHTS, STEPS, landingOf, stepOf } from '../../src/districts/kite-roofs/stair';
import { people } from '../../src/districts/kite-roofs/people';
import { COURSE } from '../../src/districts/kite-roofs/race';
import { FOOT, zone } from '../../src/districts/kite-roofs/zone';
import { Dash } from '../../src/life/dash';
import { THINGS, bodies } from '../../src/districts/kite-roofs/things';
import { AROUND, LOFTS, NETS, PLANKS, rimsOf, softsOf, solidsOf } from '../../src/districts/kite-roofs/solid';
import { M } from '../../src/metrics';
import { builtCity, type Packed } from '../../src/page/city-file';
import { RockLand } from '../../src/page/rock';
import { undress } from '../../src/zone/city/undress';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';

const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Solid => ({ tone: 'wall', x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
/** what the game itself builds of the city round here, small things too (railings aside: a glider's way does not touch them) */
let real: Solid[] | null = null;
function built(path: string): Solid[] {
  if (real) return real; const file = JSON.parse(gunzipSync(readFileSync(path)).toString()) as Packed; undress(file);
  return (real = [box(173.5, 206, 394, 395, -178, -98), ...builtCity(file, places as never).geo.solids.filter((b) => b.x > 125 && b.x < 235 && b.z > -262 && b.z < -80 && b.y + b.hy > 300)]);
}
function city(): Solid[] {
  if (process.env.KITE_CITY) return built(process.env.KITE_CITY);
  return [
    ...LINE.slice(1).map(([x1, z1], i) => { const [x0, z0] = LINE[i]!, m = (x0 + x1) / 2; return box(m - HALF, m + HALF, STREET - .75, STREET, z0, z1); }), box(173.5, 206, 394, 395, -178, -98),
    ...HOUSES.map((h) => box(h.x - h.hx, h.x + h.hx, 395, h.top, h.z - h.hz, h.z + h.hz)), box(ENGINE.x - ENGINE.hx, ENGINE.x + ENGINE.hx, 395, ENGINE.top, ENGINE.z - ENGINE.hz, ENGINE.z + ENGINE.hz), box(ENGINE.x - 4.5, ENGINE.x + 4.5, ENGINE.top, ENGINE.deck, ENGINE.z - 4.5, ENGINE.z + 4.5),
    box(BRIDGE.from, BRIDGE.to, BRIDGE.low, BRIDGE.top, BRIDGE.z - BRIDGE.half, BRIDGE.z + BRIDGE.half), box(STAIR.x - STAIR.hx, STAIR.x + STAIR.hx, 395, STAIR.top, STAIR.z - STAIR.hz, STAIR.z + STAIR.hz),
    // the towers on the other side of the gap
    box(142, 162, 300, 455, -166, -144), box(136, 164, 300, 412, -136, -112), box(136, 170.1, 300, 457, -189, -179),
  ];
}
/** what the district itself puts there */
const ours = (): Solid[] => [...solidsOf(), ...bodies(), ...ridgeSolids()];
const held = (): Solid[] => [...ours(), ...rimsOf(), ...ridgeRims()];
interface Flown { /** his feet, tick by tick */ path: { x: number; y: number; z: number }[]; log: string[]; at: string[]; h: Climber; grounds: number; low: number }
/** `by`: from gust to gust, with the stick alone once he is in the air */
async function flies(from: { x: number; y: number; z: number }, by: readonly string[], end: { x: number; z: number }, secs = 60): Promise<Flown> {
  const place = new Place(await Physics.create(), { solids: [...city(), ...held()], anchors: [], updrafts: [], labels: [], spawn: from }); blows(place); place.phys.step(); place.phys.refreshQueries();
  const h = new Climber(place, from, 0); h.catches.add('kite-roofs', softsOf()); const pad = new CodePad(), look = { yaw: 0, pitch: 0 }, log: string[] = [], at: string[] = [], path: Flown['path'] = []; let n = 0, grounds = 0, flew = false, low = Infinity; h.umbrella = true;
  const step = (): void => { pad.now += M.tick; const st = h.st; h.tick(pad, look); place.phys.step(); if (h.st !== st) log.push(`${pad.now.toFixed(1)} ${st} to ${h.st} at ${h.pos.x.toFixed(1)} ${h.pos.y.toFixed(1)} ${h.pos.z.toFixed(1)}`); };
  for (let i = 0; i < 60; i++) step();
  for (let t = 0; t < secs; t += M.tick) {
    const g = by[n] ? gustOf(by[n]!) : null, to = g ?? end, dx = to.x - h.pos.x, dz = to.z - h.pos.z, d = Math.hypot(dx, dz) || 1, held = g && d < g.r && h.pos.y < g.y1 - g.keeps!;
    look.yaw = Math.atan2(-dx, -dz); if (held && h.st === 'glide') pad.world(0, 0, look); else pad.world(dx / d, dz / d, look);
    if (h.grounded && flew) { grounds++; if (n >= by.length || h.pos.y < STREET - 20) break; flew = false; }
    if (h.grounded && g && d < 3) pad.press('jump'); else if (h.st === 'glide') { pad.release('jump'); flew = true; low = Math.min(low, h.pos.y); if (n >= by.length && d < 1.5) pad.press('jump'); }
    step(); path.push({ ...h.pos }); if (g && d < g.r && h.pos.y > g.y1 - g.keeps!) { at.push(`${g.id} ${h.pos.y.toFixed(1)}`); log.push(`${pad.now.toFixed(1)} top of ${g.id}, breath ${h.stamina.toFixed(0)}`); n++; }
  }
  log.push(`ends ${h.pos.x.toFixed(1)} ${h.pos.y.toFixed(1)} ${h.pos.z.toFixed(1)} ${h.st}`); if (process.env.KITE_LOG) console.log(log.join('\n')); return { path, log, at, h, grounds, low };
}

describe('the Kite Roofs', () => {
  it('are crossed in the air, from the street to the engine house', async () => {
    const z = -157, f = await flies({ x: middle(z) - 1.9, y: STREET + .1, z }, GUSTS.map((g) => g.id), ENGINE);
    expect(f.at.length, f.log.join('\n')).toBe(GUSTS.length); expect(f.grounds, f.log.join('\n')).toBe(1); expect(f.h.pos.y).toBeGreaterThan(ENGINE.top - .1);
  });
  it('let nobody be lost: from the net below the street the wind brings him up again', async () => {
    for (const id of ['lip', 'bend', 'engine']) { const g = gustOf(id), f = await flies({ x: Math.min(g.x, 164.9), y: NET + .1, z: g.z + 1 }, [id], { x: middle(g.z), z: g.z }); expect(f.at.length, `${id}\n${f.log.join('\n')}`).toBe(1); expect(f.h.pos.y, `${id}\n${f.log.join('\n')}`).toBeGreaterThan(STREET - .2); }
  });
});
const inside = (b: Pick<Solid, 'x' | 'y' | 'z' | 'hx' | 'hy' | 'hz' | 'rot'>, x: number, y: number, z: number, by = 0): boolean => {
  const a = 2 * Math.atan2(b.rot?.y ?? 0, b.rot?.w ?? 1), dx = x - b.x, dz = z - b.z; return Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < b.hx + by && Math.abs(y - b.y) < b.hy && Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) < b.hz + by;
};
describe('the irons of the Kite Roofs', () => {
  const all = [...city(), ...ours(), ...softsOf()];
  it('hang free, and set him down on a floor with room for a man', () => {
    for (const h of hooks) {
      const a = h.turn * Math.PI / 180, x = h.at[0] + Math.sin(a) * h.in!, z = h.at[2] + Math.cos(a) * h.in!;
      expect([h.id, all.some((b) => inside(b, ...h.at))]).toEqual([h.id, false]); expect([h.id, all.some((b) => inside(b, x, h.floor - .05, z))]).toEqual([h.id, true]);
      expect([h.id, all.some((b) => inside(b, x, h.floor + .9, z, .3))]).toEqual([h.id, false]);
    }
  });
  it('are in reach from where he needs them: the street, a lower roof, the net, the ridge', () => {
    const floors = [{ x: PERCH.x, y: WALK, z: PERCH.z + 4 }, ...LINE.map(([x, z]) => ({ x, y: STREET, z })), ...HOUSES.map((h) => ({ x: h.x, y: h.top, z: h.z })), ...NETS.flatMap((n) => [n.z0 + 4, (n.z0 + n.z1) / 2, n.z1 - 4].map((z) => ({ x: (n.x0 + n.x1) / 2, y: NET, z })))];
    for (const h of hooks) expect([h.id, floors.some((f) => f.y < h.floor - 1 && Math.hypot(f.x - h.at[0], f.y + 1.5 - h.at[1], f.z - h.at[2]) < 13)]).toEqual([h.id, true]);
    expect(LOFTS.length).toBeGreaterThan(0);
  });
});
describe('the ropes of the Kite Roofs', () => {
  /** he runs west from there and leaps; `open`: and keeps the leap held, which opens the umbrella */
  async function leaves(from: { x: number; y: number; z: number }, open: boolean): Promise<Climber> {
    const place = new Place(await Physics.create(), { solids: [...city(), ...held()], anchors: [], updrafts: [], labels: [], spawn: from }), h = new Climber(place, from, 0), pad = new CodePad(), look = { yaw: Math.PI / 2, pitch: 0 }; h.umbrella = true; h.catches.add('kite-roofs', softsOf()); place.phys.step(); place.phys.refreshQueries();
    for (let t = 0, n = 0; t < 3; t += M.tick, n++) { pad.now += M.tick; if (t > .2) pad.world(-1, 0, look); if (n === 40) pad.press('jump'); else if (!open && n === 46) pad.release('jump'); h.tick(pad, look); place.phys.step(); } return h;
  }
  it('hold him on foot and let him go with the umbrella', async () => {
    for (const [id, from, x] of [['engine', { x: ENGINE.x - 5.2, y: ENGINE.top + .1, z: ENGINE.z + 4.6 }, AROUND.x0], ['net', { x: 165.4, y: NET + .1, z: -152 }, 161.5]] as const) {
      const shut = await leaves(from, false); expect([id, shut.pos.x > x, shut.pos.y > from.y - 2]).toEqual([id, true, true]); if (id === 'engine') { const open = await leaves(from, true); expect([id, open.pos.x < x, open.st]).toEqual([id, true, 'glide']); }
    }
  });
});
describe('whoever leaps into the first wind', () => {
  /** he runs at the tower from the street's lip and leaps; `twice`: lets go, leaps again `gap` ticks later and holds that. In the air he steers no more, and looks at the tower all the time */
  async function leaps(o: { twice: boolean; wind: boolean; secs: number; x?: number; at?: number; gap?: number }): Promise<{ h: Climber; opened: number | null; far: number; low: number; high: number; folded: boolean }> {
    const { at = 30, gap = 16 } = o, from = { x: o.x ?? middle(-158) - 1.5, y: STREET + .1, z: -158 }, place = new Place(await Physics.create(), { solids: [...city(), ...held()], anchors: [], updrafts: [], labels: [], spawn: from }); if (o.wind) blows(place); place.phys.step(); place.phys.refreshQueries();
    const h = new Climber(place, from, 0), pad = new CodePad(), look = { yaw: Math.PI / 2, pitch: 0 }, lip = gustOf('lip'); h.umbrella = true; h.catches.add('kite-roofs', softsOf()); let opened: number | null = null, far = 0, low = Infinity, high = 0, folded = false;
    for (let t = 0, n = 0; t < o.secs; t += M.tick, n++) {
      pad.now += M.tick; if ((o.twice || h.pos.x > lip.x + .6) && opened === null) pad.world(-1, 0, look); else pad.world(0, 0, look); if (n === at) pad.press('jump'); if (o.twice && n === at + (gap >> 1)) pad.release('jump'); if (o.twice && n === at + gap) pad.press('jump');
      h.tick(pad, look); place.phys.step(); if (h.st === 'glide') opened ??= t; else if (opened !== null) folded = true; if (opened !== null && t > opened + 5) { far = Math.max(far, Math.hypot(h.pos.x - lip.x, h.pos.z - lip.z)); low = Math.min(low, h.pos.y); high = Math.max(high, h.pos.y); }
    }
    return { h, opened, far, low, high, folded };
  }
  it('stays in its middle for as long as he steers nowhere, and tires of nothing', async () => {
    const r = await leaps({ twice: false, wind: true, secs: 26 }), lip = gustOf('lip'); expect(r.opened).not.toBeNull(); expect([r.folded, r.h.st]).toEqual([false, 'glide']); expect(r.far).toBeLessThan(1); expect(r.low).toBeGreaterThan(lip.y1 - 5); expect(r.high).toBeLessThan(lip.y1 + .5); expect(r.h.stamina).toBeGreaterThan(90);
  });
  it('opens the umbrella with a second leap that he holds, too; without the wind that press is still the wall\'s', async () => {
    for (const [x, at, gap] of [[168, 45, 16], [168, 30, 24], [169.4, 45, 24], [169.4, 30, 16], [171.2, 30, 16], [173, 45, 24]] as const) {
      const r = await leaps({ twice: true, wind: true, secs: 3, x, at, gap }), pressed = (at + gap) * M.tick; /* (or his hands have caught the tower's ledge: he hangs there, and does not fall) */ const ends = r.opened !== null && r.opened - pressed < 1 ? 'opens' : r.h.st === 'hang' ? 'hangs' : `${r.h.st} at ${r.h.pos.y.toFixed(1)}, opened ${r.opened}`; expect([x, at, gap, ends]).toEqual([x, at, gap, x === 168 && at === 45 && ends === 'hangs' ? 'hangs' : 'opens']);
    }
    expect((await leaps({ twice: true, wind: false, secs: 1.6, x: 168, at: 45 })).opened).toBeNull();
  });
});
describe('the net of the Kite Roofs', () => {
  const HIGH = 40, over = { x: 164.8, z: -150 };
  /** he falls from so high over the net, with the umbrella shut */
  async function falls(before: (h: Climber) => void): Promise<Climber> {
    const from = { ...over, y: NET + HIGH }, place = new Place(await Physics.create(), { solids: [...city(), ...ours()], anchors: [], updrafts: [], labels: [], spawn: from }), h = new Climber(place, from, 0), pad = new CodePad(); before(h); place.phys.step(); place.phys.refreshQueries();
    for (let t = 0; t < 8 && !h.dead; t += M.tick) { pad.now += M.tick; h.tick(pad, { yaw: 0, pitch: 0 }); place.phys.step(); if (h.grounded && t > 1) break; } return h;
  }
  it('takes a fall of forty metres, and does so again when the district has gone and come back', async () => {
    const once = await falls((h) => h.catches.add('kite-roofs', softsOf())); expect(once.dead).toBe(false); expect(once.pos.y).toBeCloseTo(NET, 0); expect(once.vital.hp).toBe(once.vital.max);
    const again = await falls((h) => { h.catches.add('kite-roofs', softsOf()); h.catches.drop('kite-roofs'); h.catches.add('kite-roofs', softsOf()); }); expect(again.dead).toBe(false); expect(again.catches.softs).toHaveLength(softsOf().length);
  });
  it('is gone when the district is: the same fall goes past it', async () => {
    const h = await falls((x) => { x.catches.add('kite-roofs', softsOf()); x.catches.drop('kite-roofs'); }); expect(h.catches.softs).toHaveLength(0); expect(h.pos.y).toBeLessThan(NET - 5);
  });
  it('lets him go on falling when it is taken away under him, and is never there twice', async () => {
    const from = { ...over, y: NET + 3 }, place = new Place(await Physics.create(), { solids: [...city(), ...ours()], anchors: [], updrafts: [], labels: [], spawn: from }), h = new Climber(place, from, 0), pad = new CodePad(), runs = (secs: number): void => { for (let t = 0; t < secs; t += M.tick) { pad.now += M.tick; h.tick(pad, { yaw: 0, pitch: 0 }); place.phys.step(); } };
    h.catches.add('kite-roofs', softsOf()); h.catches.add('kite-roofs', softsOf()); expect(h.catches.softs).toHaveLength(softsOf().length);
    runs(3); expect(h.grounded).toBe(true); expect(h.pos.y).toBeCloseTo(NET, 0);
    h.catches.drop('kite-roofs'); runs(1); expect(h.pos.y).toBeLessThan(NET - 3);
  });
});
describe('the people of the Kite Roofs', () => {
  const all = [...city(), ...ours()], floor = (p: { x: number; y: number; z: number }): boolean => all.some((b) => inside(b, p.x, p.y - .12, p.z)), free = (p: { x: number; y: number; z: number }): boolean => !all.some((b) => inside(b, p.x, p.y + 1, p.z, .25));
  it('are a dozen or more, each on a floor with room, and never in a rising wind', () => {
    expect(people.stands.length + people.rounds.length).toBeGreaterThanOrEqual(12);
    for (const s of people.stands) expect([s.id, floor(s.at), free(s.at), GUSTS.some((g) => Math.hypot(g.x - s.at.x, g.z - s.at.z) < g.r)]).toEqual([s.id, true, true, false]);
  });
  it('have their way free from end to end', () => {
    for (const r of people.rounds) for (let i = 1; i < r.along.length; i++) for (let t = 0; t <= 1; t += .05) { const a = r.along[i - 1]!, b = r.along[i]!, p = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t }; expect([r.id, i, +t.toFixed(2), floor(p), free(p)]).toEqual([r.id, i, +t.toFixed(2), true, true]); }
  });
});
describe('the stair to the red bridge', () => {
  it('goes up evenly from the street to the bridge, step by step and landing by landing', () => {
    const tops = [STREET]; for (let f = 0; f < FLIGHTS; f++) { for (let n = 0; n < STEPS; n++) tops.push(stepOf(f, n)[1]); tops.push(landingOf(f)[1]); }
    for (let i = 1; i < tops.length; i++) { expect(tops[i]! - tops[i - 1]!).toBeGreaterThan(.15); expect(tops[i]! - tops[i - 1]!).toBeLessThan(.2); }
    expect(tops.at(-1)!).toBeCloseTo(BRIDGE.top, 1);
  });
});
describe('the street of the Kite Roofs', () => {
  it('has nothing in the way that nobody sees, from the edge to the house fronts', () => {
    // (first only what reaches the height of his chest)
    const all = city().filter((b) => Math.abs(b.y - STREET - 1) < b.hy), stair = (x: number, z: number): boolean => x > 169 && x < 173.8 && z > -135.6 && z < -125;
    expect(middle(-99)).toBeCloseTo(178.3, 1); expect(middle(-180)).toBeCloseTo(170.3, 1);
    for (let z = -168; z < -99; z += .5) for (let off = -3.1; off <= 3.1; off += .31) { const x = middle(z) + off; if (stair(x, z)) continue; expect([x.toFixed(1), z, all.filter((b) => inside(b, x, STREET + 1, z, .2)).length]).toEqual([x.toFixed(1), z, 0]); }
  });
  it('and nothing stands on the roofs but what is drawn there', () => {
    for (const h of HOUSES) { const all = city().filter((b) => Math.abs(b.y - h.top - 1.2) < b.hy); for (let u = -.9; u <= .9; u += .3) for (let v = -.9; v <= .9; v += .3) { const x = h.x + h.hx * u, z = h.z + h.hz * v; expect([h.id, u, v, all.filter((b) => inside(b, x, h.top + 1.2, z, .1)).length]).toEqual([h.id, u, v, 0]); } }
  });
});
describe('what there is to do on the Kite Roofs', () => {
  it('the race can be won: whoever flies from wind to wind comes through every hoop, by the game\'s own clock', async () => {
    const f = await flies(COURSE.start, GUSTS.map((g) => g.id), ENGINE), dash = new Dash(COURSE, { best: {}, splits: {}, paid: {} } as never, { errand: () => ({ xp: 0, coins: 0 }), take: () => ({ xp: 0, coins: 0 }), person: { level: 17 } } as never, { day: () => 1 } as never);
    for (const p of f.path) dash.tick(M.tick, p);
    // (he comes down somewhere on the engine house, and walks to the finish from there)
    const p = { ...f.h.pos }; expect(p.y).toBeGreaterThan(ENGINE.top); for (let i = 0; i < 90 && !dash.over; i++) { const dx = ENGINE.x - p.x, dz = ENGINE.z - p.z, l = Math.hypot(dx, dz) || 1; p.x += dx / l * 4 * M.tick; p.z += dz / l * 4 * M.tick; dash.tick(M.tick, p); }
    if (process.env.KITE_LOG) console.log('race', dash.t.toFixed(1), dash.missed, dash.splits.map((t) => t.toFixed(1)).join(' '));
    expect(dash.missed).toBe(0); expect(dash.next).toBe(COURSE.gates.length); expect(dash.over?.medal).not.toBeNull();
  });
  it('the gang stands on the street with room, away from where he comes in, drinks tea or meets people', () => {
    const all = [...city(), ...ours()], camp = zone.camps[0]!, far = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
    for (const m of camp.bands.flat()) { const p = m.at; expect(all.some((b) => inside(b, p.x, p.y - .2, p.z))).toBe(true); expect(all.some((b) => inside(b, p.x, p.y + 1, p.z, .3))).toBe(false); expect(p.x > camp.box.min.x && p.x < camp.box.max.x && p.z > camp.box.min.z && p.z < camp.box.max.z).toBe(true); for (const q of ['tea', 'stop', 'rise', 'end'] as const) expect(far(p, zone.spots![q]!.at), q).toBeGreaterThan(11); }
    for (const p of [...people.stands.map((s) => s.at), ...people.rounds.flatMap((r) => r.along)]) if (Math.abs(p.y - STREET) < 1) expect(far(p, FOOT)).toBeGreaterThan(9);
  });
  it('what is hidden lies on a floor, and the look-out has room', () => {
    const all = [...city(), ...ours(), ...softsOf()]; for (const f of [...zone.finds!.hidden, ...zone.finds!.views]) { const p = f.on!.at; expect([f.id, all.some((b) => inside(b, p.x, p.y - .12, p.z)), all.some((b) => inside(b, p.x, p.y + 1, p.z, .3))]).toEqual([f.id, true, false]); }
  });
});
describe('what stands about on the roofs', () => {
  it('leaves room for people, finds, irons, planks and doors, and stands on its own roof', () => {
    const far = (a: readonly [number, number, number], x: number, y: number, z: number): number => (Math.abs(a[1] - y) > 2.5 ? Infinity : Math.hypot(a[0] - x, a[2] - z));
    for (const t of THINGS) {
      const h = HOUSES.find((q) => Math.abs(t.at[0] - q.x) < q.hx && Math.abs(t.at[2] - q.z) < q.hz)!; expect([t.name, Math.abs(t.at[1] - h.top) < .05]).toEqual([t.name, true]); const big = t.body ? 1.25 : .8, keeps = (what: string, x: number, y: number, z: number, m = big): void => { expect([h.id, t.name, what, far(t.at, x, y, z) > m]).toEqual([h.id, t.name, what, true]); };
      for (const s of people.stands) if (t.name !== 'kite-bench' || s.id !== 'maker-morning') keeps(s.id, s.at.x, s.at.y, s.at.z); for (const f of zone.finds!.hidden) keeps(f.id, f.on!.at.x, f.on!.at.y, f.on!.at.z);
      for (const i of hooks) { const a = i.turn * Math.PI / 180; keeps(i.id, i.at[0] + Math.sin(a) * i.in!, i.floor, i.at[2] + Math.cos(a) * i.in!); } for (const p of PLANKS) for (const x of [p.x0 - .4, p.x1 + .4]) keeps('plank', x, p.y, p.z, 1);
      LOFTS.forEach((l, i) => { keeps('door', l.x + (i % 2 ? .9 : 0), l.y, l.z + (i % 2 ? 0 : .9), 1); const [x, z] = i % 2 ? [l.x - l.half, l.z] : [l.x, l.z - l.half]; expect([t.name, 'in a loft', Math.abs(t.at[0] - x) < l.half && Math.abs(t.at[2] - z) < l.half && Math.abs(t.at[1] - l.y) < 1]).toEqual([t.name, 'in a loft', false]); });
    }
  });
});
describe.runIf(process.env.KITE_CITY)('on foot', () => {
  it('whoever lies in the net walks up the cliff stair to the street, and so does he who comes from below', async () => {
    const ways = { net: [[164.6, 390.5, -135], [165.45, 0, -132.1], [165.45, 0, -126.6], [167.03, 0, -126.5], [167.03, 0, -132], [171.5, 0, -132]], below: [[165.128, 384.4, -131.3], [165.13, 0, -126.6], [166.7, 0, -126.5], [166.7, 0, -132], [165.45, 0, -132.1], [165.45, 0, -126.6], [167.03, 0, -126.5], [167.03, 0, -132], [171.5, 0, -132]] } as const;
    // (the rock is not among the city's bodies: its height is asked beside him, on the side of the cliff)
    const { land } = (JSON.parse(gunzipSync(readFileSync(process.env.KITE_CITY!)).toString()) as Packed).city, rock = new RockLand(land.rock, land.rooms);
    for (const [id, way] of Object.entries(ways)) {
      let bumps = 0;
      const from = { x: way[0]![0], y: way[0]![1] + .1, z: way[0]![2] }, place = new Place(await Physics.create(), { solids: [...city(), ...ours()], anchors: [], updrafts: [], labels: [], spawn: from }), h = new Climber(place, from, 0), pad = new CodePad(), look = { yaw: 0, pitch: 0 }; h.catches.add('kite-roofs', softsOf()); let k = 1;
      for (let t = 0; t < 40 && k < way.length; t += M.tick) { const [x, , z] = way[k]!, dx = x - h.pos.x, dz = z - h.pos.z, d = Math.hypot(dx, dz) || 1; if (d < .35) { k++; continue; } look.yaw = Math.atan2(-dx, -dz); pad.now += M.tick; pad.world(dx / d * .6, dz / d * .6, look); h.tick(pad, look); place.phys.step(); if (h.pos.y < 394.8 && rock.height(h.pos.x + M.bodyRadius, h.pos.z) > h.pos.y + .1) bumps++; }
      expect([id, 'in the rock', bumps]).toEqual([id, 'in the rock', 0]);
      expect([id, k, h.pos.x.toFixed(1), h.pos.z.toFixed(1), Math.abs(h.pos.y - STREET) < .15 || h.pos.y.toFixed(1)]).toEqual([id, way.length, expect.anything(), expect.anything(), true]);
    }
  });
});
