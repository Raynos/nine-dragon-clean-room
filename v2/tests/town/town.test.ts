// The square with its people, on the city's own ground; and the same people in a place that is nothing but its marks.
import '../old-plan';
import { beforeAll, describe, expect, it } from 'vitest';
import { PLAN } from '../../src/city/plan';
import { CityQuery } from '../../src/city/query';
import type { Vec } from '../../src/core/hook';
import { segDist } from '../../src/city/geom';
import { CityNav } from '../../src/foes/city-nav';
import { DENS } from '../../src/game/dens';
import { pointOf } from '../../src/game/where';
import { along, Crowd, SLEEP, type Live, type World } from '../../src/town/crowd';
import { LANE, marksOf, type Mark } from '../../src/town/ground';
import { LIFE } from '../../src/town/life';
import { planTown, within, type TownPlan } from '../../src/town/plan';
import type { Nav } from '../../src/foes/nav';
import { City } from '../../src/world/generate';

const DT = 1 / 60, cols = new City(PLAN).kit.columns, nav = CityNav.all(cols), query = new CityQuery(PLAN);
const slice = PLAN.districts.filter((d) => d.id in LIFE), make = (id: (typeof slice)[number]['id']) => planTown(id, marksOf(id, cols, nav, query), LIFE[id], nav), plans = new Map<string, TownPlan>();
beforeAll(() => { for (const d of slice) plans.set(d.id, make(d.id)); }, 60000);
const everybody = () => [...plans.values()].flatMap((p) => p.residents), stops = () => everybody().filter((r) => r.role !== 'watcher').flatMap((r) => r.stops.map((s) => s.spot));

const still: Vec = { x: 0, y: 0, z: 0 };
/** the ground of the plan in place of the built one's */
const feel: World['feel'] = (a, x, z) => { const g = nav.nearest({ x, y: a.y, z }, 0.35); return g && nav.lineClear(a, g) ? g.y : null; };
const world = (hero: Vec, over: Partial<World> = {}): World => ({ hero, vel: still, rain: 0, danger: [], keep: [], ready: () => true, feel, ...over });
function crowd(d: string, w: World, secs = 2): Crowd { const c = new Crowd(); c.add(plans.get(d)!); for (let t = 0; t < secs; t += DT) c.tick(DT, w); return c; }
const of = (c: Crowd) => [...c.awake], dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** before a stall of each */
const busy = (d: string): Vec => { const s = plans.get(d)!.stalls[0]; return { x: s.x + Math.sin(s.face) * 4, y: s.y, z: s.z + Math.cos(s.face) * 4 }; };
const places = () => slice.map((d) => [d.id, busy(d.id)] as const);

describe('who lives where', () => {
  it('every District has its stalls and its people, the same ones every time', () => {
    for (const d of slice) {
      const p = plans.get(d.id)!;
      expect(p.residents.length, d.id).toBeGreaterThanOrEqual(35);
      expect(p.stalls.length, d.id).toBeGreaterThanOrEqual(6);
      expect(p.residents.filter((r) => r.walks.length).length, d.id).toBeGreaterThanOrEqual(12);
    }
    const again = make('dragon-gate-square');
    expect(JSON.stringify(again.residents.map((r) => [r.id, r.stops]))).toBe(JSON.stringify(plans.get('dragon-gate-square')!.residents.map((r) => [r.id, r.stops])));
  });
  it('nobody stops in a lane, at a ride, in a den or in the middle of a place', () => {
    for (const s of stops()) {
      const [dx, dz] = s.kind === 'customer' ? [-Math.sin(s.face), -Math.cos(s.face)] : [0, 0], where = `${s.kind} at ${s.x.toFixed(1)}, ${s.y.toFixed(1)}, ${s.z.toFixed(1)}`;
      // a customer faces the wall: the lane is behind them. Of the others, some way off is open
      const clear = (a: number): boolean => nav.lineClear(s, { x: s.x + Math.sin(a) * LANE * 0.9, y: s.y, z: s.z + Math.cos(a) * LANE * 0.9 });
      expect(dx || dz ? clear(Math.atan2(dx, dz)) : Array.from({ length: 16 }, (_, i) => (i * Math.PI) / 8).some(clear), where).toBe(true);
      for (const r of PLAN.rides) for (const t of r.stations) expect(segDist([s.x, s.y, s.z], t.door, t.at), `${where}, ${t.id}`).toBeGreaterThan(3.5);
      for (const d of DENS) expect(dist(s, pointOf(d.at)), `${where}, ${d.id}`).toBeGreaterThan(9);
    }
  });
  it('every walk is on the ground all the way, with no drop in it', () => {
    for (const r of everybody()) for (const w of r.walks) for (let i = 4; i < w.pts.length; i += 4) {
      const [x, y, z] = w.pts.subarray(i, i + 3), [a, b, c] = w.pts.subarray(i - 4, i - 1);
      expect(Math.hypot(x - a, z - c), r.id).toBeLessThan(2.4);
      expect(Math.abs(y - b), r.id).toBeLessThan(1.6);
    }
  });
});

describe('stalls', () => {
  it('nobody walks through one, and one stands out on the square', () => {
    for (const p of plans.values()) for (const r of p.residents) for (const w of r.walks) for (let i = 16; i < w.pts.length - 4; i += 4) {
      const [x, y, z] = w.pts.subarray(i, i + 3);
      for (const s of p.stalls) if (Math.abs(y - s.y) < 1.5) expect(within(s, x, z, 0), `${r.id} at ${x}, ${z}`).toBe(0);
    }
    const c = pointOf('dragon-gate-square/square');
    expect(plans.get('dragon-gate-square')!.stalls.filter((s) => dist(s, c) < 34).length).toBeGreaterThanOrEqual(3);
  });
});

describe('their day', () => {
  it('there are people about wherever the hero stands, and far ones are asleep', () => {
    for (const d of slice) expect(crowd(d.id, world(pointOf(d.places[0].id))).size, d.id).toBeGreaterThanOrEqual(8);
    for (const [d, p] of places()) {
      const c = crowd(d, world(p));
      expect(c.size, d).toBeGreaterThanOrEqual(12);
      for (const a of of(c)) expect(a.far, a.who.id).toBeLessThanOrEqual(SLEEP);
      const far = crowd(d, world({ x: p.x + 400, y: p.y, z: p.z }));
      expect(far.size, d).toBe(0);
    }
  });
  it('they go their rounds at a walk, always on their feet', () => {
    const w = world(busy('dragon-gate-square')), c = crowd('dragon-gate-square', w), was = new Map<Live, Vec>();
    const walked = new Set<string>();
    for (let t = 0; t < 60; t += DT) {
      c.tick(DT, w);
      for (const a of of(c)) {
        const p = was.get(a);
        if (p && a.far < 24) expect(Math.hypot(a.pos.x - p.x, a.pos.z - p.z), a.who.id).toBeLessThan(0.1);
        if (a.doing === 'walk') walked.add(a.who.id);
        was.set(a, { ...a.pos });
      }
    }
    expect(walked.size).toBeGreaterThan(5);
  });
  it('asleep or awake, the day goes on from where it was', () => {
    const p = pointOf('dragon-gate-square/square'), c = crowd('dragon-gate-square', world(p), 5), a = of(c).find((x) => x.doing === 'walk')!, at = { ...a.pos };
    const away = world({ x: p.x + 300, y: p.y, z: p.z });
    c.tick(DT, away);
    expect(c.size).toBe(0);
    for (let i = 0; i < 25; i++) c.tick(DT, world(p));
    expect(dist(a.pos, at)).toBeLessThan(2.5);
  });
});

describe('what they do about things', () => {
  it('whoever is in the hero’s way steps aside, at a walk and at a sprint', () => {
    let met = 0, hit = 0;
    // before five of the stalls and before the temple, so that the streets can change and people are still met
    const p = plans.get('dragon-gate-square')!, before = p.stalls.slice(0, 5).map((s) => ({ x: s.x + Math.sin(s.face) * 4, y: s.y, z: s.z + Math.cos(s.face) * 4 }));
    for (const at of [...before, p.heart!]) for (const speed of [4, 9]) {
      const c = crowd(p.district, world(at));
      for (const a of of(c).filter((x) => x.who.role !== 'vendor').sort((x, y) => x.far - y.far).slice(0, 8)) {
        // straight at them, from the first side there is room to come from: in front, or a little more and more to the side
        const from = [0, 1, -1, 2, -2, 3, -3, 4].map((k) => a.facing + (k * Math.PI) / 4).map((f) => ({ x: a.pos.x + Math.sin(f) * 7, y: a.pos.y, z: a.pos.z + Math.cos(f) * 7 })).find((q) => nav.lineClear(q, a.pos));
        if (!from) continue;
        const aim = { x: a.pos.x - from.x, z: a.pos.z - from.z }, l = Math.hypot(aim.x, aim.z), vel = { x: (aim.x / l) * speed, y: 0, z: (aim.z / l) * speed }, h = { ...from };
        let close = Infinity;
        for (let t = 0; t < 8 / speed; t += DT) { c.tick(DT, world(h, { vel })); h.x += vel.x * DT; h.z += vel.z * DT; close = Math.min(close, Math.hypot(a.pos.x - h.x, a.pos.z - h.z)); }
        met++;
        if (close < 0.5) hit++;
      }
    }
    expect(met).toBeGreaterThan(8);
    expect(hit / met).toBeLessThan(0.15);
  });
  it('in the rain nobody stops in the wet; on a dry day some do', () => {
    // over two minutes, after one to get under cover
    const p = plans.get('dragon-gate-square')!, wet = (rain: number): number => {
      const w = world(p.heart!, { rain }), c = crowd(p.district, w, 60);
      let n = 0, before = new Map<string, number>();
      // (who goes on from a stop the next time they think, which far off is every fourth tick, has not stopped)
      for (let t = 0; t < 120; t += DT) {
        c.tick(DT, w);
        const now = new Set(of(c).filter((a) => a.who.role !== 'runner' && a.who.walks.length && a.idle && !a.who.stops.some((x) => x.spot.dry && dist(x.spot, a.pos) < 0.5)).map((a) => a.who.id));
        before = new Map([...now].map((id) => [id, (before.get(id) ?? 0) + 1]));
        for (const k of before.values()) if (k > 5) n += DT;
      }
      return n;
    };
    expect(wet(0.8)).toBeLessThan(1);
    expect(wet(0)).toBeGreaterThan(30);
  });
  it('they look up when something falls, and soon go on', () => {
    const w = world(busy('dragon-gate-square')), c = crowd('dragon-gate-square', w), what = { x: w.hero.x, y: w.hero.y + 14, z: w.hero.z };
    c.notice(what);
    for (let i = 0; i < 80; i++) c.tick(DT, w);
    const near = of(c).filter((a) => dist(a.pos, what) < 28);
    expect(near.length).toBeGreaterThan(3);
    expect(near.filter((a) => a.look === what).length / near.length).toBeGreaterThan(0.8);
    for (let i = 0; i < 300; i++) c.tick(DT, w);
    expect(of(c).some((a) => a.look === what)).toBe(false);
  });
  it('a wonder stops the square: one after the other they stand, turn to it and stare, and go on when it is over', () => {
    const w = world(busy('dragon-gate-square')), c = crowd('dragon-gate-square', w), what = { x: w.hero.x + 30, y: w.hero.y + 25, z: w.hero.z };
    const seated = new Map(of(c).filter((a) => a.doing === 'sit').map((a) => [a, { ...a.pos }]));
    c.notice(what, 45);
    const stares = (): number => of(c).filter((a) => a.stare).length;
    for (let i = 0; i < 8; i++) c.tick(DT, w);
    const first = stares();
    for (let t = 0; t < 8; t += DT) c.tick(DT, w);
    const on = of(c).filter((a) => a.who.role !== 'runner' && a.doing === 'stand' && !a.job), then = stares();
    expect(then).toBeGreaterThan(Math.max(5, first));
    expect(on.filter((a) => a.stare && a.look === what).length / on.length).toBeGreaterThan(0.8);
    for (const a of on.filter((x) => x.stare)) expect(Math.abs(Math.sin((a.facing - Math.atan2(what.x - a.pos.x, what.z - a.pos.z)) / 2)), a.who.id).toBeLessThan(0.2);
    for (const [a, p] of seated) if (a.doing === 'sit') expect(dist(a.pos, p), a.who.id).toBeLessThan(0.3);
    for (let t = 0; t < 50; t += DT) c.tick(DT, w);
    expect(stares()).toBe(0);
    expect(of(c).filter((a) => a.doing === 'walk' && Math.hypot(a.vel.x, a.vel.z) > 0.4).length).toBeGreaterThan(3);
  });
  it('they run from a fight, get away from it, and come back when it is over', () => {
    for (const role of ['vendor', 'sitter', 'stroller', 'doer']) {
      const d = 'dragon-gate-square', w = world(role === 'doer' ? plans.get(d)!.heart! : busy(d)), p = w.hero, c = crowd(d, w), at = of(c).filter((a) => a.far < 45 && a.who.role === role)[0], danger = [{ ...at.pos, r: 2 }];
      const near = of(c).filter((a) => dist(a.pos, at.pos) < 12);
      for (let t = 0; t < 25; t += DT) c.tick(DT, world(p, { danger }));
      // (with no way out but past it, they duck where they are)
      const left = near.filter((a) => dist(a.pos, danger[0]) < 12 && a.doing !== 'hide');
      expect(left.map((a) => a.who.id), role).toEqual([]);
      expect(near.filter((a) => dist(a.pos, danger[0]) > 15).length / near.length, role).toBeGreaterThanOrEqual(0.6);
      for (let t = 0; t < 60; t += DT) c.tick(DT, w);
      for (const a of near.filter((x) => !x.who.walks.length)) expect(dist(a.pos, a.who.stops[0].spot), a.who.id).toBeLessThan(0.6);
    }
  });
  it('they keep out of what must stay free: a quest person, a goal', () => {
    const p = busy('dragon-gate-square'), c = crowd('dragon-gate-square', world(p)), a = of(c).find((x) => x.who.role === 'sitter')!, keep = [{ ...a.pos, r: 2.2 }];
    for (let t = 0; t < 6; t += DT) c.tick(DT, world(p, { keep }));
    expect(Math.hypot(a.pos.x - keep[0].x, a.pos.z - keep[0].z)).toBeGreaterThan(1.9);
  });
  it('a scene’s stage empties, nobody walks onto it, and afterwards they come back', () => {
    const p = plans.get('dragon-gate-square')!, at = p.heart!, stage = { ...at, r: 8 }, w = world(at), c = crowd(p.district, w, 4), on = (r: number) => of(c).filter((a) => dist(a.pos, at) < r);
    const before = on(8).length;
    expect(before).toBeGreaterThanOrEqual(4);
    for (let t = 0; t < 14; t += DT) c.tick(DT, { ...w, keep: [stage] });
    for (let t = 0; t < 120; t += DT) { c.tick(DT, { ...w, keep: [stage] }); expect(on(7).map((a) => a.who.id)).toEqual([]); }
    let back = 0;
    for (let t = 0; t < 300 && back < 4; t += DT) { c.tick(DT, w); back = Math.max(back, on(8).length); }
    expect(back).toBeGreaterThanOrEqual(4);
  });
  it('whoever comes by after a fight slows down and looks at the place', () => {
    const p = plans.get('dragon-gate-square')!, at = p.heart!, w = world(at), looks = (fight: boolean): number => {
      const c = crowd(p.district, w);
      if (fight) c.aftermath(at);
      let n = 0;
      for (let t = 0; t < 30; t += DT) { c.tick(DT, w); n += of(c).filter((a) => a.doing === 'walk' && a.look && dist(a.look, at) < 0.1).length; }
      return n;
    };
    expect(looks(false)).toBe(0);
    expect(looks(true)).toBeGreaterThan(60);
  });
  it('a point along a walk is on it, from end to end', () => {
    const w = everybody().find((r) => r.walks.length)!.walks[0], o = { x: 0, y: 0, z: 0 };
    expect(along(w, 0, o).x).toBeCloseTo(w.pts[0], 3);
    expect(along(w, w.length, o).x).toBeCloseTo(w.pts[w.pts.length - 4], 3);
  });
});

describe('what people do together', () => {
  const p = (): TownPlan => plans.get('dragon-gate-square')!, life = LIFE['dragon-gate-square'];
  it('a lion dances to its drum, with a crowd round it and nobody under its feet', () => {
    const at = p().heart!, w = world(at), c = crowd('dragon-gate-square', w), ring = (): Live[] => of(c).filter((a) => dist(a.pos, at) < 7.5 && a.job);
    expect(p().things.filter((t) => t.kind === 'drum')).toHaveLength(1);
    let clap = 0, n = 0;
    for (let t = 0; t < 60; t += DT) {
      c.tick(DT, w);
      if ((n++ % 60) === 0) { clap += ring().filter((a) => a.job === 'watch').length; expect(ring().some((a) => a.job === 'drum')).toBe(true); }
      for (const a of c.awake) if (a.who.role !== 'runner') expect(dist(a.pos, at)).toBeGreaterThan(3.5);
    }
    expect(clap / 60).toBeGreaterThan(4);
  });
  it('people bow before the temple, each in their own time, and passers-by join in', () => {
    const at = p().also[0]!, w = world(at), c = crowd('dragon-gate-square', w), seen = new Set<string>(), { people } = life.also[0];
    expect(p().residents.filter((r) => r.role !== 'doer' && r.stops.some((s) => s.spot.act)).length).toBeGreaterThanOrEqual(3);
    for (let t = 0; t < 40; t += DT) { c.tick(DT, w); for (const a of c.awake) if (a.act) { expect(a.act.name).toBe(people.act); seen.add(a.who.id); } }
    expect(seen.size).toBeGreaterThanOrEqual(2);
  });
  it('who runs keeps running, in a row: the children, and the guard behind the thief', () => {
    const run = p().residents.filter((r) => r.role === 'runner'), at = run[0].stops[0].spot, c = crowd('dragon-gate-square', world({ ...at, y: at.y + 8 }), 20), now = of(c).filter((a) => a.who.role === 'runner');
    expect(run.map((r) => r.kind)).toEqual(life.chases.flatMap((k) => k.who.map((x) => x.kind)));
    expect(now.length).toBe(run.length);
    for (const a of now) expect(a.doing).toBe('run');
    const [thief, guard] = ['thief', 'guard'].map((k) => now.find((a) => a.who.kind === k)!);
    expect(thief.job).toBe('parcel');
    expect(dist(thief.pos, guard.pos)).toBeLessThan(9);
    expect(dist(thief.pos, guard.pos)).toBeGreaterThan(1.5);
  });
});

describe('a District that does not exist yet', () => {
  // a main street 60 m long, 14 m wide, on flat ground, with its marks named by hand
  const flat: Nav = {
    nearest: (p, r = 2) => { const q = { x: Math.min(30, Math.max(-30, p.x)), y: 5, z: Math.min(7, Math.max(-7, p.z)) }; return Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) <= r ? q : null; },
    path: (_, b) => [{ ...b }],
    lineClear: (a, b) => [a, b].every((p) => Math.abs(p.x) <= 30 && Math.abs(p.z) <= 7),
  };
  const mark = (kind: Mark['kind'], x: number, z: number): Mark => ({ kind, x, y: 5, z, face: kind === 'landmark' ? Math.PI / 2 : z > 0 ? Math.PI : 0, main: true, dry: kind === 'shelter' });
  const marks = [...[-24, -14, 4].map((x) => mark('stall', x, 7)), ...[-20, 0].map((x) => mark('bench', x, -6.4)), ...[-28, -10, 10, 22, 28].map((x) => mark('shelter', x, -6.4)), ...[-6, 14, 18, 26].map((x) => mark('street', x, 6.4)), mark('landmark', 20, 0)];
  const life = { ...LIFE['dragon-gate-square'], strollers: 5, porters: 1 }, p = planTown('somewhere', marks, life, flat);
  it('comes to life from its marks and its data alone', () => {
    const n = (role: string) => p.residents.filter((r) => r.role === role).length;
    expect([p.stalls.length, n('vendor'), n('sitter'), n('doer')]).toEqual([3, 3, 6, life.also[0].people.who.length]);
    expect(n('stroller')).toBeGreaterThanOrEqual(3);
    expect(p.residents.filter((r) => r.stops.length >= 3).length / p.residents.length).toBeGreaterThan(0.6);
    const c = new Crowd();
    c.add(p);
    for (let i = 0; i < 600; i++) c.tick(DT, world({ x: 0, y: 5, z: 0 }, { feel: () => 5 }));
    expect(c.size).toBe(p.residents.length);
  });
  it('does its own thing where its data says', () => {
    const ring = planTown('somewhere', marks, { ...life, activity: { ...life.activity, at: 'stall', people: { ...life.activity.people, form: 'ring', pose: 'sit' } } }, flat);
    expect(ring.heart).toMatchObject({ x: -24, z: 7 });
    expect(planTown('somewhere', marks, life, flat).heart).toBeNull();
  });
});
