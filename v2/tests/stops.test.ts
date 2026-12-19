// Picking a stop on a lift: who is asked, what the numbers mean, and that the panel keeps clear of both thumbs.
import { beforeAll, describe, expect, it } from 'vitest';
import { Mover } from '../src/actors/mover';
import { PLAN } from '../src/city/plan';
import { Rides } from '../src/core/rides';
import { M } from '../src/metrics';
import { panelLayout, panelOf, pickStop } from '../src/ui/stops';
import { SPRINT_R, thumbLayout, type Insets } from '../src/ui/thumbs';
import { rideSpecs } from '../src/world/rides';
import { Pad, rig } from './bot';

const none: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
const SCREENS: [string, number, number, Insets][] = [
  ['portrait', 402, 874, { top: 62, right: 0, bottom: 34, left: 0 }], ['landscape', 874, 402, { top: 0, right: 62, bottom: 21, left: 62 }],
  ['portrait in Safari', 402, 680, none], ['landscape in Safari', 750, 330, { ...none, bottom: 21 }], ['the smallest iPhone', 320, 568, none], ['a desk', 1440, 900, none],
];

describe('the panel', () => {
  const most = Math.max(...PLAN.rides.filter((r) => r.id === 'throat-lift').map((r) => r.stations.length));
  for (const left of [false, true]) for (const [name, w, h, safe] of SCREENS) it(`${name}${left ? ', left-handed' : ''}: every station of the Throat Lift fits, thumb sized, clear of the stick and the buttons`, () => {
    const rs = panelLayout(w, h, safe, most, left), l = thumbLayout(w, h, safe, left), discs = [...Object.values(l.buttons), { ...l.rest, r: SPRINT_R }];
    expect(rs.length).toBe(most);
    rs.forEach((r, i) => {
      expect(r.h).toBeGreaterThanOrEqual(44); expect(r.w).toBeGreaterThanOrEqual(120);
      expect(r.x).toBeGreaterThanOrEqual(safe.left); expect(r.x + r.w).toBeLessThanOrEqual(w - safe.right);
      expect(r.y).toBeGreaterThanOrEqual(safe.top); expect(r.y + r.h).toBeLessThanOrEqual(h - safe.bottom);
      for (const d of discs) expect(Math.hypot(Math.max(r.x - d.x, 0, d.x - r.x - r.w), Math.max(r.y - d.y, 0, d.y - r.y - r.h))).toBeGreaterThan(d.r);
      for (const q of rs.slice(i + 1)) expect(r.x + r.w <= q.x || q.x + q.w <= r.x || r.y + r.h <= q.y || q.y + q.h <= r.y).toBe(true);
    });
  });
});

describe('the Throat Lift, as the city has it', () => {
  let rides: Rides, hero: Mover, tick: () => void;
  const spec = rideSpecs(PLAN).find((r) => r.id === 'throat-lift')!, low = spec.stops.map((s, i) => ({ s, i })).sort((a, b) => a.s.at.y - b.s.at.y);
  beforeAll(async () => {
    const place = await rig(), pad = new Pad(), start = spec.stops[0].at;
    rides = new Rides(place.phys, [spec]);
    hero = new Mover(place, { x: start.x, y: start.y + 0.05, z: start.z });
    tick = () => { hero.tick(pad, { yaw: 0, pitch: 0 }); rides.tick(hero); place.phys.step(); pad.now += M.tick; };
  });
  const run = (secs: number, stop?: () => boolean) => { for (let i = secs / M.tick; i > 0; i--) { tick(); if (stop?.()) return true; } return false; };

  it('asks nobody on foot, nor a rider with one way to go; then shows the open stations, highest first, each with its own number', () => {
    expect(panelOf(rides)).toBeNull();
    const ride = rides.rides[0], open = (i: number) => ride.reached.add(spec.stops[i].id);
    open(0); open(1);
    run(0.2);
    expect(ride.aboard).toBe(0);
    expect(panelOf(rides)).toBeNull();
    open(spec.stops.length - 1);
    const p = panelOf(rides)!;
    expect(p.stops.map((s) => s.id).sort()).toEqual([spec.stops[0].id, spec.stops[1].id, spec.stops[spec.stops.length - 1].id].sort());
    expect(p.stops.filter((s) => s.here).map((s) => s.id)).toEqual([spec.stops[0].id]);
    for (const s of p.stops) expect(low[s.key - 1].s.id).toBe(s.id);
    expect(p.stops.map((s) => s.key)).toEqual(p.stops.map((s) => s.key).sort((a, b) => b - a));
  });
  it('a number that is not there, or where they stand, does nothing; a station\'s takes them there', () => {
    const p = panelOf(rides)!, shut = low.findIndex((x) => !rides.rides[0].isOpen(x.i)) + 1, far = p.stops.find((s) => s.id === spec.stops[spec.stops.length - 1].id)!;
    if (shut) expect(pickStop(p, shut)).toBe(false);
    expect(pickStop(p, 9)).toBe(false);
    expect(pickStop(p, p.stops.find((s) => s.here)!.key)).toBe(false);
    expect(pickStop(p, far.key)).toBe(true);
    run(0.3);
    expect(panelOf(rides)).toBeNull(); // gone: nothing to ask on the way
    expect(run(120, () => rides.rides[0].at !== null)).toBe(true);
    expect(rides.rides[0].at).toBe(spec.stops.length - 1);
    expect(hero.pos.y).toBeCloseTo(spec.stops[spec.stops.length - 1].at.y, 0);
  });
});
