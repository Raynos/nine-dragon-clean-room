import { describe, expect, it } from 'vitest';
import { distXZ, inPoly, polyDist, polyEdgeDist, wellAt } from '../../src/city/geom';
import { CityGraph, isOpen, isRide } from '../../src/city/graph';
import { PLAN, STORY } from '../../src/city/plan';
import { blocker, CityQuery } from '../../src/city/query';
import { M } from '../../src/metrics';
import type { CityState, Link, Vec3 } from '../../src/city/types';

const graph = new CityGraph(PLAN);
const q = new CityQuery(PLAN);
const links = new Map(PLAN.links.map((l) => [l.id, l]));
const SQUARE = 'dragon-gate-square/square';

/** Every mix of story and weather that can happen. */
const STATES: [string, CityState][] = Object.entries(STORY).flatMap(([name, s]) =>
  [true, false].flatMap((lanternUpdraft) => [true, false].map((craneGlide): [string, CityState] =>
    [`${name}${lanternUpdraft ? '' : ', Lantern Well out'}${craneGlide ? '' : ', Crane Well out'}`, { ...s, lanternUpdraft, craneGlide }])));

describe('no traps (rides never count)', () => {
  it.each(STATES)('every street reaches every other street: %s', (_, state) => {
    expect(graph.traps(SQUARE, state)).toEqual([]);
  });

  it('holds with any one Link between strata gone', () => {
    const weak: string[] = [];
    for (const l of PLAN.links.filter((k) => !isRide(k) && k.a.district !== k.b.district)) {
      const ds = new Set(graph.traps(SQUARE, STORY.climbedOut, l.id).map((n) => graph.district.get(n)));
      if (ds.size) weak.push(`${l.id}: ${[...ds].join(', ')}`);
    }
    // A street may hang on one Link; a whole District may not.
    expect(weak).toEqual([]);
  });

  it('after the fort, with the lift and fans dead, you can walk home from the Floor', () => {
    expect(isOpen(links.get('throat-lift:throats-foot:ghost-station')!, STORY.fortDone)).toBe(false);
    expect(isOpen(links.get('foot-ghost-rise')!, STORY.fortDone)).toBe(false);
    expect(isOpen(links.get('breath-rise')!, STORY.fortDone)).toBe(false);
    for (const start of ['fort-ward/engine-court', 'fort-ward/hall-of-jacks', 'throats-foot/bowl']) {
      const seen = graph.reach(start, STORY.fortDone, { rides: true });
      expect(seen.has(SQUARE), start).toBe(true);
    }
    for (const without of ['exit-c', 'foot-ghost-ladders', 'foot-culvert', 'foot-pile-tunnel', 'engine-stairs']) {
      expect(graph.reach('throats-foot/bowl', STORY.fortDone, { without }).has(SQUARE), without).toBe(true);
    }
  });

  it('the 9:40 is never the only way between its two stops', () => {
    const train = links.get('the-940:ghost-station:furnace-ward')!;
    expect(train.way).toBe('both');
    for (const s of [STORY.fallen, STORY.returned]) {
      expect(graph.reach(train.a.on, s).has(train.b.on)).toBe(true);
      expect(graph.reach(train.b.on, s).has(train.a.on)).toBe(true);
    }
  });
});

describe('Connections between strata', () => {
  const order = PLAN.strata.map((s) => s.id);
  const stratum = (id: string): number => order.indexOf(q.district(id as never).stratum);

  it('have every row of DISTRICTS.md section 2, each a chain that can be walked', () => {
    expect(PLAN.connections).toHaveLength(31);
    const bad: string[] = [];
    for (const c of PLAN.connections) {
      for (const [dir, routes] of [['up', c.up], ['down', c.down]] as const) {
        for (const route of routes) {
          const chain = route.map((id) => links.get(id));
          if (chain.some((l) => !l)) { bad.push(`no Link ${route.join(' + ')}`); continue; }
          let at: string = dir === 'up' ? c.lower : c.upper;
          for (const l of chain as Link[]) {
            if (l.a.district === at && l.way !== 'down') at = l.b.district;
            else if (l.b.district === at && l.way !== 'up') at = l.a.district;
            else { bad.push(`${c.lower} ${dir}: ${l.id} does not leave ${at}`); break; }
          }
          if (at !== (dir === 'up' ? c.upper : c.lower)) bad.push(`${route.join(' + ')} ends in ${at}`);
        }
      }
    }
    const used = new Set(PLAN.connections.flatMap((c) => [...c.up, ...c.down].flat()));
    for (const l of PLAN.links) {
      if (Math.abs(stratum(l.a.district) - stratum(l.b.district)) === 1 && l.kind !== 'drop' && !used.has(l.id) && l.id !== 'foot-culvert') bad.push(`${l.id} is in no row`);
    }
    expect(bad).toEqual([]);
  });

  /** Rows that stay at least 20 m apart at their lower end: "different places". */
  const places = (routes: Link[][], end: 'a' | 'b'): number => {
    const picked: Vec3[] = [];
    for (const r of routes) {
      const p = (end === 'a' ? r[r.length - 1].b : r[0].a).at;
      if (picked.every((o) => distXZ(o, p) >= 20)) picked.push(p);
    }
    return picked.length;
  };

  it.each(STATES)('give at least three ways up and three down, on foot, at different places: %s', (_, state) => {
    for (let i = 0; i + 1 < order.length; i++) {
      const rows = PLAN.connections.filter((c) => stratum(c.lower) === i && stratum(c.upper) === i + 1);
      const open = (routes: readonly (readonly string[])[]): Link[][] =>
        routes.map((r) => r.map((id) => links.get(id)!)).filter((r) => r.every((l) => isOpen(l, state) && !isRide(l)));
      const up = rows.flatMap((c) => open(c.up)), down = rows.flatMap((c) => open(c.down));
      expect(places(up, 'a'), `up from ${order[i]}`).toBeGreaterThanOrEqual(3);
      expect(places(down, 'b'), `down to ${order[i]}`).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('Falls', () => {
  /**
   * Fall straight down a Well from `from`, moved by (dx, dz): walls push the
   * hero in. Stop at the first net, place, street or bridge, or at the foot.
   */
  function drop(f: (typeof PLAN.falls)[number], dx = 0, dz = 0): { on: string | null; at: Vec3 } {
    const well = PLAN.wells.find((w) => w.id === f.well)!;
    const foot = well.sections[0].y;
    let [x, , z] = f.from;
    x += dx; z += dz;
    for (let y = f.from[1]; y >= foot; y -= 0.25) {
      const wall = wellAt(well, y)!;
      const cx = wall.reduce((s, k) => s + k[0], 0) / wall.length, cz = wall.reduce((s, k) => s + k[1], 0) / wall.length;
      while (!inPoly(wall, x, z) || polyEdgeDist(wall, x, z) < 0.5) { x += (cx - x) * 0.02; z += (cz - z) * 0.02; }
      const net = f.when.netsCut === false && PLAN.nets.find((n) => y <= n.y && y > n.y - 0.3);
      if (net) return { on: net.exit.on, at: [x, y, z] };
      for (const d of PLAN.districts) {
        for (const p of d.places) if (y <= p.y && y > p.y - 1 && inPoly(p.poly, x, z)) return { on: p.id, at: [x, p.y, z] };
      }
      const deck = q.deckAt(x, y, z, 0.5);
      if (deck) return { on: deck, at: [x, y, z] };
    }
    const s = q.nearestStreet(x, foot, z, 15);
    return { on: s?.street.id ?? null, at: [x, foot, z] };
  }

  it('cover every Well, and the Throat in every state of the story', () => {
    expect(new Set(PLAN.falls.map((f) => f.well))).toEqual(new Set(PLAN.wells.map((w) => w.id)));
    expect(PLAN.falls.filter((f) => f.well === 'throat')).toHaveLength(9);
  });

  it('land where the falls table says, and have a way up', () => {
    const bad: string[] = [];
    for (const f of PLAN.falls) {
      const { on, at } = drop(f);
      if (on !== f.lands.on) bad.push(`${f.id} lands on ${on} at ${at.map((v) => v.toFixed(0))}, not ${f.lands.on}`);
      const state = { ...STORY.climbedOut, ...f.when };
      const reach = graph.reach(f.lands.on, state);
      const home = reach.has(SQUARE);
      if (!home) bad.push(`${f.id} has no way home`);
      for (const id of f.waysUp) {
        const l = links.get(id);
        if (l ? !isOpen(l, state) || l.way === 'down' || !reach.has(l.a.on) : !reach.has(id)) bad.push(`${f.id}: ${id} is no way up`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('anywhere else in the shaft end on a street you can leave', () => {
    const bad: string[] = [];
    let n = 0;
    for (const f of PLAN.falls) {
      const reach = graph.reach(SQUARE, { ...STORY.climbedOut, ...f.when }, { reverse: true });
      for (let a = 0; a < 8; a++) for (const k of [5, 12]) {
        n++;
        const { on, at } = drop(f, Math.cos((a * Math.PI) / 4) * k, Math.sin((a * Math.PI) / 4) * k);
        if (!on) bad.push(`${f.id} lands on nothing at ${at.map((v) => v.toFixed(0))}`);
        else if (!reach.has(on) && !links.has(on)) bad.push(`${f.id} is stuck on ${on}`);
      }
    }
    expect(n).toBe(PLAN.falls.length * 16);
    expect(bad).toEqual([]);
  });

  it('into a net end beside a street: within one hook of its edge', () => {
    expect(PLAN.nets.map((n) => n.y)).toEqual([325, 245, 185, 115, 45]);
    for (const n of PLAN.nets) {
      const [x, y, z] = n.exit.at;
      expect(polyDist(n.poly, x, z), `${n.id}, across`).toBeLessThanOrEqual(10);
      expect(y - n.y, `${n.id}, up`).toBeLessThanOrEqual(M.grappleRange);
    }
  });

  it('updrafts have room to circle', () => {
    for (const l of PLAN.links.filter((k) => k.kind === 'updraft')) {
      const well = PLAN.wells.find((w) => w.id === l.well)!;
      const inside = l.path.filter((p) => { const s = wellAt(well, p[1]); return s && inPoly(s, p[0], p[2]); });
      expect(inside.length, l.id).toBeGreaterThan(0);
      for (const p of inside.slice(0, -1)) expect(polyEdgeDist(wellAt(well, p[1])!, p[0], p[2]), l.id).toBeGreaterThanOrEqual(M.updraftRadius - 3);
      const ys = well.sections.map((s) => s.poly);
      for (const s of ys) {
        const c: [number, number] = [s.reduce((t, p) => t + p[0], 0) / s.length, s.reduce((t, p) => t + p[1], 0) / s.length];
        expect(polyEdgeDist(s, ...c), l.id).toBeGreaterThanOrEqual(M.updraftRadius);
      }
    }
  });
});

describe('The Spire’s tip, and the fort through the cracks', () => {
  const tip = PLAN.spireTip;
  const clearShare = (pts: Vec3[], to: Vec3 = tip): { share: number; by: string[] } => {
    const hits = pts.map((p) => blocker(q, p, to)).filter((b) => b !== null);
    return { share: 1 - hits.length / pts.length, by: [...new Set(hits.map((h) => `${h.by} at ${h.at.map((v) => v.toFixed(0))}`))] };
  };

  it('stands inside the cube, over the Throat', () => {
    expect(tip[1]).toBe(495);
    const mouth = wellAt(PLAN.wells[0], 495)!;
    expect(inPoly(mouth, tip[0], tip[2])).toBe(true);
  });

  it('shows from the whole depth of the Dragon’s Throat', () => {
    const pts: Vec3[] = [];
    for (let y = 3; y < 440; y += 12) {
      const s = wellAt(PLAN.wells[0], y)!;
      pts.push([s.reduce((t, p) => t + p[0], 0) / s.length, y, s.reduce((t, p) => t + p[1], 0) / s.length]);
    }
    const { share, by } = clearShare(pts);
    expect(share, by.join('; ')).toBeGreaterThanOrEqual(0.9);
  });

  it('shows from the square, three roads and Carp Canyon', () => {
    const seen = PLAN.viewCuts.filter((c) => c.target === tip).map((c) => c.from.split('/')[0]);
    expect(new Set(seen)).toEqual(new Set(['dragon-gate-square', 'through-tower-station', 'west-market', 'eighteen-steps', 'hanging-wall']));
  });

  it.each(PLAN.viewCuts.map((c) => [c.id, c] as const))('line of sight is clear: %s', (_, c) => {
    const pts = Array.from({ length: 21 }, (_k, i): Vec3 => [0, 1, 2].map((k) => c.a[k] + ((c.b[k] - c.a[k]) * i) / 20) as unknown as Vec3);
    const { share, by } = clearShare(pts, c.target);
    expect(share, by.join('; ')).toBeGreaterThanOrEqual(0.9);
  });
});

describe('Queries', () => {
  it('know what fills a point', () => {
    expect(q.at(50, 262, 0)).toMatchObject({ district: 'dragon-gate-square', fill: 'place', solid: false });
    expect(q.at(50, 262, 0).stratum?.name).toBe('Roads');
    expect(q.at(49, 100, -57)).toMatchObject({ well: 'throat', solid: false });
    expect(q.at(-240, 20, 240)).toMatchObject({ district: null, fill: 'mass', solid: true });
    expect(q.at(-240, 490, 240)).toMatchObject({ fill: 'sky', solid: false });
    expect(q.at(300, 100, 0).fill).toBe('outside');
    expect(q.nearestStreet(250, 251, 0)?.street.id).toBe('dragon-gate-square/east-road');
  });

  it('give each street its District’s Level, rising along the route', () => {
    for (const d of PLAN.districts) {
      for (const s of d.streets.filter((k) => !k.back)) for (const p of s.path) {
        const lv = q.levelAt(...p);
        expect(lv >= d.levels[0] && lv <= d.levels[1], `${s.id} is Level ${lv}`).toBe(true);
      }
      expect(q.levelAt(...d.levelFrom), d.id).toBe(d.levels[0]);
      expect(q.levelAt(...d.levelTo), d.id).toBe(d.levels[1]);
    }
    expect(q.levelAt(-240, 260, 240)).toBeGreaterThanOrEqual(1);
  });

  it('know the neighbours', () => {
    expect([...q.neighbours('fort-ward')].sort()).toEqual(['pile-forest', 'pump-cathedral', 'throats-foot']);
    for (const d of PLAN.districts) expect(q.neighbours(d.id).length, d.id).toBeGreaterThanOrEqual(2);
  });

  it('are cheap enough to ask every frame', () => {
    let seed = 7;
    const rnd = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const pts = Array.from({ length: 4000 }, (): Vec3 => [rnd() * 500 - 250, rnd() * 500, rnd() * 500 - 250]);
    const t = performance.now();
    for (const p of pts) { q.at(...p); q.nearestStreet(...p); q.levelAt(...p); }
    const each = (performance.now() - t) / pts.length;
    expect(each, 'ms for all three').toBeLessThan(0.25);
  });
});
