// The people of the hand-built places, on the ground those places really have.
import { beforeAll, describe, expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { bakeGround } from '../../src/ground/bake';
import { HandCity } from '../../src/ground/city';
import { FlatNav } from '../../src/ground/flat-nav';
import { SUNNY } from '../../src/ground/sunny';
import type { Vec } from '../../src/core/hook';
import { Crowd, type Live, type World } from '../../src/town/crowd';
import { footing } from '../../src/town/footing';
import { LIVES } from '../../src/town/places';
import type { TownPlan } from '../../src/town/plan';
import { settle } from '../../src/town/settle';

const DT = 1 / 60, dist = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
let nav: FlatNav, phys: Physics;
const plans = new Map<string, TownPlan>();
beforeAll(async () => { const city = new HandCity(SUNNY); nav = new FlatNav(await bakeGround(city)); phys = await Physics.create(); new Place(phys, city.geo); for (const l of LIVES) plans.set(l.place, settle(l, nav)); }, 180_000);

describe.each(LIVES.map((l) => [l.place, l] as const))('%s', (place, life) => {
  it('is in the city, and every walk in it is on its floors', () => {
    expect(SUNNY.map((p) => p.id)).toContain(place);
    for (const r of plans.get(place)!.residents) for (const w of r.walks) for (let i = 0; i < w.pts.length; i += 4) {
      const [x, y, z] = w.pts.subarray(i, i + 3), g = nav.nearest({ x, y, z }, 0.6);
      expect(g && Math.abs(g.y - y), `${r.id} at ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}`).toBeLessThan(0.3);
    }
  });
  it('everybody whose spot lets them has three places a day', () => {
    const stays = [...life.spots.filter((s) => s.always || s.doing === 'lean').map((s) => s.id), ...(life.kites ?? []).map((k) => `${k.id}-flyer`)], { residents } = plans.get(place)!, ways = life.ways.map((w) => w.id);
    for (const r of residents) if (!stays.includes(r.id) && !ways.some((w) => r.id.startsWith(w))) expect(r.stops.length, r.id).toBe(3);
    // (who goes round stops three times; who goes there and back, at either end)
    for (const r of residents) { const w = life.ways.find((x) => r.id.startsWith(x.id)); if (r.role === 'stroller' && w) expect(r.stops.length, r.id).toBe(w.loop ? 3 : 2); }
  });

  // ---- what they do about things, on this ground
  const still: Vec = { x: 0, y: 0, z: 0 };
  const feel: World['feel'] = (a, x, z) => footing(phys)(a, x, z);
  const world = (hero: Vec, over: Partial<World> = {}): World => ({ hero, vel: still, rain: 0, danger: [], keep: [], ready: () => true, feel, ...over });
  const crowd = (w: World, secs = 2): Crowd => { const c = new Crowd(); c.add(plans.get(place)!); for (let t = 0; t < secs; t += DT) c.tick(DT, w); return c; };
  const of = (c: Crowd): Live[] => [...c.awake];
  /** the middle of every group of three or more: where people are */
  const busy = (): Vec[] => [...new Set(life.spots.map((s) => s.group))].flatMap((g) => { const l = life.spots.filter((s) => g && s.group === g && s.doing !== 'lion'); return l.length < 3 ? [] : [{ x: l.reduce((a, s) => a + s.at[0], 0) / l.length, y: l[0].at[1], z: l.reduce((a, s) => a + s.at[2], 0) / l.length }]; });

  it('whoever is in the hero’s way steps aside, at a walk and at a sprint', () => {
    let met = 0;
    const hit: string[] = [];
    for (const at of busy().slice(0, 8)) for (const speed of [4, 9]) {
      const c = crowd(world(at)), free = of(c).filter((a) => a.far < 25 && a.who.role !== 'vendor' && a.who.role !== 'watcher').sort((x, y) => x.far - y.far).slice(0, 6);
      for (const a of free) {
        const from = [0, 1, -1, 2, -2, 3, -3, 4].map((k) => a.facing + (k * Math.PI) / 4).map((f) => ({ x: a.pos.x + Math.sin(f) * 7, y: a.pos.y, z: a.pos.z + Math.cos(f) * 7 })).find((q) => nav.lineClear(q, a.pos));
        if (!from) continue;
        const x = a.pos.x - from.x, z = a.pos.z - from.z, l = Math.hypot(x, z), vel = { x: (x / l) * speed, y: 0, z: (z / l) * speed }, h = { ...from };
        let close = Infinity;
        for (let t = 0; t < 8 / speed; t += DT) { c.tick(DT, world(h, { vel })); h.x += vel.x * DT; h.z += vel.z * DT; close = Math.min(close, Math.hypot(a.pos.x - h.x, a.pos.z - h.z)); }
        met++;
        if (close < 0.5) hit.push(`${a.who.id} ${a.doing} at ${speed} m/s: ${close.toFixed(2)} m`);
      }
    }
    expect(met).toBeGreaterThan(12);
    expect(hit.length / met, `${met} met; ${hit.join('; ')}`).toBeLessThan(0.15);
  });
  it('they look up at what falls, run from a fight and come back, and look at the place afterwards', () => {
    for (const at of busy().slice(0, 4)) {
      const w = world(at), c = crowd(w), what = { ...at, y: at.y + 12 };
      c.notice(what);
      for (let t = 0; t < 1.3; t += DT) c.tick(DT, w);
      const near = of(c).filter((a) => dist(a.pos, what) < 25 && a.who.role !== 'runner');
      expect(near.filter((a) => a.look === what).length / near.length, 'look up').toBeGreaterThan(0.7);
      for (let t = 0; t < 6; t += DT) c.tick(DT, w);

      const danger = [{ ...at, r: 2 }], close = of(c).filter((a) => dist(a.pos, at) < 12);
      for (let t = 0; t < 20; t += DT) c.tick(DT, world(at, { danger }));
      // (from a balcony or a roof they look on)
      const stays = close.filter((a) => dist(a.pos, at) < 12 && a.doing !== 'hide' && a.pos.y - at.y < 2.5).map((a) => `${a.who.id} ${a.doing}`);
      expect(stays, 'still in the fight').toEqual([]);
      c.aftermath(at);
      let looks = 0;
      for (let t = 0; t < 60; t += DT) { c.tick(DT, w); looks += of(c).filter((a) => a.look && dist(a.look, at) < 0.1).length; }
      expect(looks, 'look at the place').toBeGreaterThan(30);
      for (const a of close.filter((x) => !x.who.walks.length)) expect(dist(a.pos, a.who.stops[0].spot), a.who.id).toBeLessThan(0.6);
    }
  });
  it('a fight has a crowd: the bold cheer it on from 16 m, all face it, whoever is cornered ducks, and they clap when it is over', () => {
    const at = busy()[0], w = world(at), c = crowd(w), danger = [{ ...at, r: 1 }], cheers = new Set<string>(), small = new Set<string>();
    for (let t = 0; t < 24; t += DT) {
      c.tick(DT, world(at, { danger }));
      for (const a of of(c)) { if (a.job === 'cheer') (a.who.kind === 'child' ? small : cheers).add(a.who.id); if (a.doing === 'hide') expect(a.job ?? 'duck', a.who.id).not.toBe('cheer'); }
    }
    expect(cheers.size, 'cheer').toBeGreaterThanOrEqual(4); expect(small.size, 'children cheer').toBe(0);
    const ring = of(c).filter((a) => a.doing === 'stand' && Math.abs(a.pos.y - at.y) < 2 && dist(a.pos, at) > 14.5 && dist(a.pos, at) < 30 && Math.hypot(a.vel.x, a.vel.z) < 0.1);
    expect(ring.length, 'stand round it').toBeGreaterThanOrEqual(4);
    const faces = ring.filter((a) => Math.cos(a.facing - Math.atan2(at.x - a.pos.x, at.z - a.pos.z)) > 0.8);
    expect(faces.length / ring.length, 'face it').toBeGreaterThan(0.9);
    const home = new Set(of(c).filter((a) => a.who.stops.some((s) => s.spot.job === 'watch')).map((a) => a.who.id)), claps = new Set<string>();
    for (let t = 0; t < 4; t += DT) { c.tick(DT, w); for (const a of of(c)) if (a.job === 'watch' && !home.has(a.who.id)) claps.add(a.who.id); }
    expect(claps.size, 'clap').toBeGreaterThanOrEqual(3);
    for (let t = 0; t < 30; t += DT) c.tick(DT, w);
    expect(of(c).filter((a) => a.job === 'cheer' || a.job === 'duck').length, 'still at it').toBe(0);
  });
  it('a fight near: some go down with their arms over their heads before they run, and nobody stays down when it is over', () => {
    const at = busy()[0], w = world(at), c = crowd(w), danger = [{ ...at, r: 1 }], low = new Set<string>(), then = new Set<string>(), close = new Set(of(c).filter((a) => dist(a.pos, at) < 13 && Math.abs(a.pos.y - at.y) < 2.5).map((a) => a.who.id));
    for (let t = 0; t < 12; t += DT) {
      c.tick(DT, world({ ...at, x: at.x + 40 }, { danger }));
      for (const a of of(c)) if (a.doing === 'hide') low.add(a.who.id); else if (low.has(a.who.id) && a.doing === 'run') then.add(a.who.id);
    }
    const free = [...close].filter((id) => of(c).some((a) => a.who.id === id && a.who.walks.length));
    if (free.length > 8) { expect(low.size, 'go down').toBeGreaterThan(0); expect(low.size / close.size, 'not all of them').toBeLessThan(0.75); }
    for (let t = 0; t < 12; t += DT) c.tick(DT, w);
    expect(of(c).filter((a) => a.doing === 'hide').map((a) => a.who.id)).toEqual([]);
  });
  it.runIf(life.spots.some((s) => s.doing === 'sit'))('whoever sits gets up in front of the seat before they go, and sits down from there', () => {
    const home = plans.get(place)!.residents.find((r) => r.stops[0].spot.kind === 'sit' && r.walks.length);
    if (!home) return;
    const s = home.stops[0].spot, w = world({ ...s, x: s.x + 20 }), c = new Crowd(); c.add({ ...plans.get(place)!, residents: [home] });
    let a: Live | undefined, was = 'sit', most = 0, rose = 0, sat = 0, n = 0, last: Vec | null = null;
    for (let t = 0; t < 900 && sat < 2; t += DT) {
      c.tick(DT, { ...w, hero: { ...w.hero, x: (a?.pos.x ?? s.x) + 20 } }); a = of(c)[0]; if (!a) continue;
      const out = (a.pos.x - s.x) * Math.sin(s.face) + (a.pos.z - s.z) * Math.cos(s.face), off = dist(a.pos, s);
      // (over a quarter of a second: the last step onto a spot is a small one, and quick)
      if (++n % 15 === 0) { if (last) most = Math.max(most, dist(a.pos, last) / (15 * DT)); last = { ...a.pos }; }
      if (a.doing === 'sit' && was !== 'sit') { sat++; expect(out, 'sits down from in front').toBeGreaterThan(0.2); expect(Math.cos(a.facing - s.face)).toBeGreaterThan(0.8); }
      if (was === 'sit' && a.doing !== 'sit') rose++;
      if (a.doing === 'sit' && t > 1 && was === 'sit') expect(off).toBeLessThan(0.4);
      was = a.doing;
    }
    expect(rose).toBeGreaterThan(0); expect(sat, 'comes back to it').toBeGreaterThan(0); expect(most, 'm/s at most').toBeLessThan(3);
  });
  it.runIf(life.spots.some((s) => s.id.includes('home-')))('who leans on a rail waves to a hero who comes by below, one after the other, and not again at once', () => {
    const high = plans.get(place)!.residents.filter((r) => r.role === 'watcher'), began = new Map<string, number[]>(), on = new Set<string>();
    const a = high.find((r) => r.id.includes('home-'))!, s = a.stops[0].spot, out = (y: number): Vec => ({ x: s.x + Math.sin(s.face) * 9, y, z: s.z + Math.cos(s.face) * 9 });
    // (the street under them, however far down it lies: on a stair every landing has its own)
    const below = [2.5, 4, 6, 8, 10, 12, 14].map((d) => nav.nearest(out(s.y - d), 4)).find((q) => q && q.y < s.y - 2)!;
    const w = world(below), c = new Crowd(); c.add(plans.get(place)!);
    for (let t = 0; t < 30; t += DT) {
      c.tick(DT, w);
      for (const x of of(c)) if (x.job !== 'wave') on.delete(x.who.id); else if (!on.has(x.who.id)) {
        on.add(x.who.id); began.set(x.who.id, [...(began.get(x.who.id) ?? []), t]);
        expect(x.look, x.who.id).toMatchObject({ x: below.x, z: below.z }); expect(dist(x.pos, below), x.who.id).toBeLessThan(26);
      }
    }
    expect([...began.keys()]).toContain(a.id);
    const times = [...began.values()].flat().sort((p, q) => p - q);
    for (let i = 1; i < times.length; i++) expect(times[i] - times[i - 1]).toBeGreaterThan(2.4);
    for (const [id, l] of began) expect(l.length, id).toBe(1);
    // nobody waves at a fight
    for (let t = 0; t < 60; t += DT) c.tick(DT, w);
    for (let t = 0; t < 10; t += DT) { c.tick(DT, world(below, { danger: [{ ...below, r: 1 }] })); if (t > 4) expect(of(c).filter((x) => x.job === 'wave').map((x) => x.who.id)).toEqual([]); }
  });
  it.runIf(life.spots.some((s) => s.greets))('who waits on the platform waves as the train comes in, all of them, and again when he steps off', () => {
    const mine = life.spots.filter((s) => s.greets), [x, y] = mine[0].at, c = new Crowd(); c.add(plans.get(place)!);
    const seen = (from: number, to: number, secs: number): Set<string> => { const on = new Set<string>(); for (let t = 0; t < secs; t += DT) { c.tick(DT, world({ x: x + 6, y, z: from + ((to - from) * t) / secs }, { vel: { x: 0, y: 0, z: (to - from) / secs } })); for (const a of of(c)) if (a.job === 'wave') on.add(a.who.id); } return on; };
    const coming = [...seen(8, 33, 5)], off = [...seen(33, 32, 6)];
    for (const s of mine) { expect(coming, 'as it comes in').toContain(s.id); expect(off, 'as he steps off').toContain(s.id); }
  });
  it('who walks goes round a hero who stands in the way', () => {
    const through: string[] = [];
    let met = 0;
    for (const w of life.ways.filter((x) => x.who !== 'bicycles')) {
      const r = plans.get(place)!.residents.find((x) => x.id.startsWith(`${w.id}-`))!, { pts } = r.walks[0], i = Math.floor(pts.length / 8) * 4, on: Vec = { x: pts[i], y: pts[i + 1], z: pts[i + 2] }, c = crowd(world(on), 4), near = new Map<string, number>();
      for (let t = 0; t < 90; t += DT) { c.tick(DT, world(on)); for (const a of of(c)) if (a.doing !== 'stand' && a.doing !== 'sit' && a.far < 2) near.set(a.who.id, Math.min(near.get(a.who.id) ?? 9, a.far)); }
      for (const [id, d] of near) { met++; if (d < 0.5) through.push(`${id} ${d.toFixed(2)}`); }
    }
    expect(met).toBeGreaterThan(2);
    expect(through).toEqual([]);
  });
  it.runIf(life.ways.some((w) => w.who === 'bicycles'))('who rides keeps clear of a fight with a foot down and room between them, goes round the hero, and goes on when it is over', () => {
    const ride = plans.get(place)!.residents.find((r) => r.carries === 'ride')!, { pts } = ride.walks[0], i = Math.floor(pts.length / 12) * 4, on: Vec = { x: pts[i], y: pts[i + 1], z: pts[i + 2] }, c = crowd(world(on)), riders = (): Live[] => of(c).filter((a) => a.who.carries === 'ride');
    let met = 0;
    for (let t = 0; t < 60; t += DT) { c.tick(DT, world(on)); for (const a of riders()) if (a.far < 3) { met++; expect(a.far, `${a.who.id}, the hero in the way`).toBeGreaterThan(0.7); } }
    expect(met).toBeGreaterThan(0);
    const danger = [{ ...on, r: 1 }];
    for (let t = 0; t < 60; t += DT) c.tick(DT, world(on, { danger }));
    for (const a of riders()) {
      expect(a.far, a.who.id).toBeGreaterThan(8);
      if (Math.hypot(a.vel.x, a.vel.z) < 0.1) expect(a.job, a.who.id).toBe('astride');
      for (const b of riders()) if (a !== b) expect(dist(a.pos, b.pos), `${a.who.id} and ${b.who.id}`).toBeGreaterThan(1.6);
    }
    expect(riders().some((a) => a.job === 'astride'), 'somebody waits').toBe(true);
    for (let t = 0; t < 15; t += DT) c.tick(DT, world(on));
    for (const a of riders()) expect(a.job, a.who.id).toBe('ride');
  });
  it.runIf(life.ways.some((w) => w.who === 'bicycles'))('bicycles go round on wide bends, keep clear of everybody who stands or sits, and one comes by at least every 40 s', () => {
    const on = plans.get(place)!.residents.filter((r) => r.carries === 'ride');
    expect(on.length).toBeGreaterThan(0);
    const { pts, length } = on[0].walks[0], at = (i: number): Vec => ({ x: pts[i * 4], y: pts[i * 4 + 1], z: pts[i * 4 + 2] }), n = pts.length / 4;
    expect(length / on[0].pace / on.length).toBeLessThan(40);
    for (let i = 1; i < n; i++) {
      const p = at(i);
      for (const s of life.spots) if (s.doing !== 'lion') expect(dist(p, { x: s.at[0], y: s.at[1], z: s.at[2] }), `${s.id} at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`).toBeGreaterThan(0.9);
      if (i > 2 && i + 2 < n) { const a = at(i - 2), b = at(i + 2), t = Math.abs(Math.atan2(Math.sin(Math.atan2(b.x - p.x, b.z - p.z) - Math.atan2(p.x - a.x, p.z - a.z)), Math.cos(Math.atan2(b.x - p.x, b.z - p.z) - Math.atan2(p.x - a.x, p.z - a.z)))); expect(t, `bend at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`).toBeLessThan(1.25); }
    }
  });
});
