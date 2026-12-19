// Nobody stands on a table, a stall or a planter, nor walks over one or through one: not at their spot, not on their way,
// and not when they make room for a hero who runs by. Every place that is lived in, with what stands about in it.
import { beforeAll, describe, expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { bakeGround } from '../../src/ground/bake';
import { HandCity, vec } from '../../src/ground/city';
import { FlatNav } from '../../src/ground/flat-nav';
import { SUNNY } from '../../src/ground/sunny';
import type { Part } from '../../src/places/build';
import { Crowd, type World } from '../../src/town/crowd';
import { footing } from '../../src/town/footing';
import { LIVES } from '../../src/town/places';
import type { TownPlan } from '../../src/town/plan';
import { settle } from '../../src/town/settle';

const DT = 1 / 60, CELL = 4;
let nav: FlatNav, phys: Physics;
const city = new HandCity(SUNNY), plans = new Map<string, TownPlan>(), near = new Map<string, Part[]>();
const key = (x: number, z: number): string => `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
beforeAll(async () => {
  nav = new FlatNav(await bakeGround(city));
  phys = await Physics.create(); new Place(phys, city.geo);
  for (const l of LIVES) plans.set(l.place, settle(l, nav));
  for (const b of city.builds.values()) for (const p of b.parts) {
    // (a wall that is only felt stands for the houses behind the stalls)
    if (p.soft || (p.ghost && p.hy > 1)) continue;
    const r = p.rot ? Math.hypot(p.hx, p.hy, p.hz) : 0, hx = r || p.hx, hz = r || p.hz;
    for (let x = Math.floor((p.x - hx) / CELL); x <= Math.floor((p.x + hx) / CELL); x++) for (let z = Math.floor((p.z - hz) / CELL); z <= Math.floor((p.z + hz) / CELL); z++) { const k = `${x},${z}`, l = near.get(k); if (l) l.push(p); else near.set(k, [p]); }
  }
}, 180_000);

/** a point as a part has it, turned or not */
const local = (p: Part, x: number, y: number, z: number): [number, number, number] => {
  x -= p.x; y -= p.y; z -= p.z;
  if (!p.rot) return [x, y, z];
  const { x: i, y: j, z: k, w } = p.rot, tx = 2 * (y * k - z * j), ty = 2 * (z * i - x * k), tz = 2 * (x * j - y * i);
  return [x + w * tx + ty * k - tz * j, y + w * ty + tz * i - tx * k, z + w * tz + tx * j - ty * i];
};
const holds = (p: Part, x: number, y: number, z: number, slack = 0): boolean => { const [a, b, c] = local(p, x, y, z); return Math.abs(b) < p.hy + slack && (p.drum ? Math.hypot(a / p.hx, c / p.hz) < 1 : Math.abs(a) < p.hx && Math.abs(c) < p.hz); };
/** what is wrong with feet here: in something, or up on something that has the floor all round it a step or more down, and is too small to be a floor itself */
function fault(p: Vec): string | null {
  const at = near.get(key(p.x, p.z)) ?? [], name = (q: Part): string => `${q.shade} ${(q.hx * 2).toFixed(1)} x ${(q.hy * 2).toFixed(1)} x ${(q.hz * 2).toFixed(1)} (at ${q.x.toFixed(1)}, ${q.z.toFixed(1)})`;
  for (const q of at) if (holds(q, p.x, p.y + 0.35, p.z) && holds(q, p.x, p.y + 0.5, p.z)) return `in ${name(q)}`;
  for (const q of at) {
    if (q.rot || Math.abs(q.y + q.hy - p.y) > 0.12 || Math.min(q.hx, q.hz) > 2.1 || !holds(q, p.x, q.y, p.z)) continue;
    const down = [[q.hx + 0.35, 0], [-q.hx - 0.35, 0], [0, q.hz + 0.35], [0, -q.hz - 0.35]].filter(([a, b]) => { const h = phys.cast(q.x + a, p.y + 0.6, q.z + b, 0, -1, 0, 3); return h && h.t > 0.6 + 0.22 && h.t < 0.6 + 1.5; }).length;
    if (down >= 3) return `on ${name(q)}`;
  }
  return null;
}
const say = (v: Vec): string => `${v.x.toFixed(1)}, ${v.y.toFixed(1)}, ${v.z.toFixed(1)}`;

it('what is a table and what is a floor', () => {
  expect(fault({ x: 87.4, y: 262.76, z: -31 })).toContain('on wood');
  expect(fault({ x: 92.6, y: 262, z: -34 })).toContain('in wood');
  expect(fault(vec(city.places[0].spawn.at))).toBeNull();
});
it.each(SUNNY.map((p) => [p.id, p] as const))('%s: every place of the story is on the floor', (_, p) => {
  expect(Object.entries(p.spots).flatMap(([role, at]) => { const f = fault(vec(at)); return f ? [`${role}: ${f}`] : []; })).toEqual([]);
});

describe.each(LIVES.map((l) => [l.place, l] as const))('%s', (place, life) => {
  it('every spot is on the floor, and every way', () => {
    const bad = new Set<string>();
    for (const r of plans.get(place)!.residents) {
      for (const { spot } of r.stops) { if (spot.kind === 'sit') continue; const f = fault(spot); if (f) bad.add(`${r.id} stands ${f} at ${say(spot)}`); }
      for (const { pts } of r.walks) for (let i = 4; i < pts.length; i += 4) for (const t of [0.25, 0.5, 0.75, 1]) {
        const p = { x: pts[i - 4] + (pts[i] - pts[i - 4]) * t, y: pts[i - 3] + (pts[i + 1] - pts[i - 3]) * t, z: pts[i - 2] + (pts[i + 2] - pts[i - 2]) * t };
        // (to and from their own spot they may brush by what they sit at)
        if (r.stops.some(({ spot }) => Math.hypot(spot.x - p.x, spot.z - p.z) < 0.9)) continue;
        const f = fault(p); if (f) bad.add(`${r.id} walks ${f} at ${say(p)}`);
      }
    }
    expect([...bad]).toEqual([]);
  });
  it('and whoever makes way for the hero does it on the floor', () => {
    const feel = footing(phys), bad = new Set<string>(), groups = [...new Set(life.spots.map((s) => s.group).filter((g) => g))];
    let aside = 0;
    for (const g of groups) {
      const of = life.spots.filter((s) => s.group === g), mid = vec(of[0].at);
      for (const turn of [0, 1, 2]) {
        const a = (turn * Math.PI) / 3 + 0.3, vel = { x: Math.sin(a) * 5, y: 0, z: Math.cos(a) * 5 }, hero = { x: mid.x - vel.x * 1.2, y: mid.y, z: mid.z - vel.z * 1.2 }, c = new Crowd(); c.add(plans.get(place)!);
        const w: World = { hero, vel, rain: 0, danger: [], keep: [], ready: () => true, feel };
        for (let i = 0; i < 260; i++) {
          if (i > 60) { if (i < 130) { hero.x += vel.x * DT; hero.z += vel.z * DT; } else vel.x = vel.z = 0; }
          c.tick(DT, w);
          if (i % 5) continue;
          for (const b of c.awake) if (b.far < 4 && b.doing !== 'sit' && Math.abs(b.pos.x - b.who.stops[0].spot.x) + Math.abs(b.pos.z - b.who.stops[0].spot.z) > 0.3) { aside++; const f = fault(b.pos); if (f) bad.add(`${b.who.id} ${f}`); }
        }
      }
    }
    expect(aside).toBeGreaterThan(50);
    expect([...bad]).toEqual([]);
  });
});
