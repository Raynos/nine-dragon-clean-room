import { describe, expect, it } from 'vitest';
import {
  dist3, distXZ, inPoly, inPrism, minWidth, polyDist, polyEdgeDist, samplePath, segDist, wellAt,
} from '../../src/city/geom';
import { M } from '../../src/metrics';
import { PLAN } from '../../src/city/plan';
import { HOOK_OVER } from '../../src/city/plan';
import type { DistrictId, Link, Place, Street, Vec3 } from '../../src/city/types';

/** docs/v2/DISTRICTS.md, section 1: number, stratum, height range, Levels. */
const WRITTEN: Record<DistrictId, [number, string, number, number, number, number]> = {
  'spire-foot': [1, 'heights', 430, 500, 19, 20], 'cloud-terrace': [2, 'heights', 400, 450, 17, 18],
  'the-balance': [3, 'heights', 410, 490, 18, 19], 'kite-village': [4, 'roofs', 330, 385, 16, 17],
  'tea-terraces': [5, 'roofs', 320, 390, 17, 18], 'water-tower-village': [6, 'roofs', 330, 400, 16, 16],
  'dragon-gate-square': [7, 'roads', 255, 290, 1, 2], 'through-tower-station': [8, 'roads', 255, 320, 1, 2],
  'west-market': [9, 'roads', 250, 300, 2, 3], 'eighteen-steps': [10, 'roads', 210, 300, 2, 4],
  'pear-garden': [11, 'maze', 190, 245, 6, 7], 'taiping-ward': [12, 'maze', 185, 240, 4, 5],
  'dragon-vein': [13, 'maze', 180, 250, 5, 6], 'hanging-wall': [14, 'maze', 190, 285, 14, 15],
  'sparrow-town': [15, 'old-streets', 120, 180, 8, 9], 'temple-street': [16, 'old-streets', 110, 175, 7, 8],
  'coffin-row': [17, 'old-streets', 115, 180, 13, 14], 'black-lotus': [18, 'old-streets', 130, 185, 14, 14],
  'ghost-station': [19, 'metro', 60, 110, 9, 10], 'furnace-ward': [20, 'metro', 45, 110, 10, 11],
  'pump-cathedral': [21, 'metro', 35, 110, 13, 13], 'throats-foot': [22, 'floor', 0, 40, 10, 12],
  'pile-forest': [23, 'floor', 0, 40, 11, 12], 'fort-ward': [24, 'floor', 0, 40, 12, 12],
};

/** The few volumes that stand past the written range, and by how much. */
const STRETCHED: Partial<Record<DistrictId, number>> = {
  'dragon-gate-square': 14, 'eighteen-steps': 6, 'through-tower-station': 16, 'throats-foot': 6,
  'furnace-ward': 14, 'temple-street': 19, 'the-balance': 20,
};

const { districts, wells, links } = PLAN;
const streets = districts.flatMap((d) => d.streets);
const places = districts.flatMap((d) => d.places);
const surfaces = new Map<string, Street | Place>([...streets, ...places].map((s) => [s.id, s]));
const at = (p: Vec3): string => `(${p.map((v) => v.toFixed(1)).join(', ')})`;

const onSurface = (id: string, p: Vec3): boolean => {
  const s = surfaces.get(id);
  if (!s) return false;
  if ('poly' in s) return Math.abs(p[1] - s.y) <= 0.5 && polyDist(s.poly, p[0], p[2]) <= 0.5;
  return s.path.some((a, i) => i + 1 < s.path.length && segDist(p, a, s.path[i + 1]) <= 0.5);
};

describe('Districts', () => {
  it('has all 24, with the written stratum and Levels', () => {
    expect(districts).toHaveLength(24);
    for (const d of districts) {
      const [n, stratum, y0, y1, l0, l1] = WRITTEN[d.id];
      expect([d.n, d.stratum, ...d.heights, ...d.levels], d.id).toEqual([n, stratum, y0, y1, l0, l1]);
    }
  });

  it('fills its written height range, and stretches past it only where listed', () => {
    for (const d of districts) {
      const lo = Math.min(...d.volumes.map((v) => v.y0)), hi = Math.max(...d.volumes.map((v) => v.y1));
      const slack = STRETCHED[d.id] ?? 0;
      expect(lo, `${d.id} floor`).toBeGreaterThanOrEqual(d.heights[0] - slack);
      expect(lo, `${d.id} floor`).toBeLessThanOrEqual(d.heights[0] + 2);
      expect(hi, `${d.id} top`).toBeLessThanOrEqual(d.heights[1] + slack);
      expect(hi, `${d.id} top`).toBeGreaterThanOrEqual(d.heights[1] - 2);
    }
  });

  it('is built from irregular volumes, not slabs', () => {
    const slabs = districts.filter((d) => {
      const tops = new Set(d.volumes.flatMap((v) => [v.y0, v.y1]));
      return d.id !== 'spire-foot' && (d.volumes.length < 2 || tops.size < 3);
    });
    expect(slabs.map((d) => d.id)).toEqual([]);
    for (const v of districts.flatMap((d) => d.volumes)) expect(v.poly.length).toBeGreaterThanOrEqual(4);
  });

  it('keeps every volume in the cube and clear of every other', () => {
    const all = districts.flatMap((d) => d.volumes.map((v, i) => ({ v, id: `${d.id}#${i}` })));
    for (const { v, id } of all) {
      for (const [x, z] of v.poly) expect(Math.max(Math.abs(x), Math.abs(z)), id).toBeLessThanOrEqual(250);
      expect(v.y0, id).toBeGreaterThanOrEqual(0);
      expect(v.y1, id).toBeLessThanOrEqual(500);
      expect(v.y1, id).toBeGreaterThan(v.y0);
    }
    const clashes: string[] = [];
    all.forEach((a, i) => {
      for (const b of all.slice(i + 1)) {
        if (Math.min(a.v.y1, b.v.y1) - Math.max(a.v.y0, b.v.y0) <= 0.01) continue;
        let area = 0;
        const xs = a.v.poly.map((p) => p[0]), zs = a.v.poly.map((p) => p[1]);
        for (let x = Math.min(...xs) + 0.5; x < Math.max(...xs); x++) {
          for (let z = Math.min(...zs) + 0.5; z < Math.max(...zs); z++) {
            if (inPoly(a.v.poly, x, z) && inPoly(b.v.poly, x, z)) area++;
          }
        }
        if (area > 12) clashes.push(`${a.id} and ${b.id} share ${area} m²`);
      }
    });
    expect(clashes).toEqual([]);
  });

  it('interlocks: Districts of neighbouring strata stand side by side in height', () => {
    const gaps: string[] = [];
    PLAN.strata.slice(0, -1).forEach((low, i) => {
      const high = PLAN.strata[i + 1];
      const pairs = districts.filter((d) => d.stratum === low.id).flatMap((a) =>
        districts.filter((d) => d.stratum === high.id).filter((b) => a.volumes.some((v) => b.volumes.some((w) =>
          Math.min(v.y1, w.y1) - Math.max(v.y0, w.y0) >= 4
          && Math.min(...v.poly.map((p) => polyDist(w.poly, p[0], p[1])), ...w.poly.map((p) => polyDist(v.poly, p[0], p[1]))) < 40))));
      if (!pairs.length) gaps.push(`${low.id} / ${high.id}`);
    });
    expect(gaps).toEqual([]);
  });
});

describe('Streets', () => {
  it('have sane widths and slopes, and climb and bend', () => {
    const bad: string[] = [];
    for (const s of streets) {
      if (s.width < 3 || s.width > 12) bad.push(`${s.id} is ${s.width} m wide`);
      s.path.slice(1).forEach((q, i) => {
        const p = s.path[i];
        const slope = Math.abs(q[1] - p[1]) / distXZ(p, q);
        if (slope > 0.65) bad.push(`${s.id} climbs ${slope.toFixed(2)} at ${at(p)}`);
      });
    }
    for (const d of districts) {
      const ys = d.streets.flatMap((s) => s.path.map((p) => p[1]));
      const climb = Math.max(...ys) - Math.min(...ys);
      if (climb < 30) bad.push(`${d.id} only climbs ${climb} m`);
      if (d.streets.length < 4) bad.push(`${d.id} has ${d.streets.length} streets`);
    }
    expect(bad).toEqual([]);
  });

  it('stay inside their own District', () => {
    const bad: string[] = [];
    for (const d of districts) {
      for (const s of d.streets) {
        const out = samplePath(s.path, 2).find((p) => !d.volumes.some((v) => p[1] >= v.y0 - 0.01 && p[1] <= v.y1 + 0.01 && polyDist(v.poly, p[0], p[2]) < 0.5));
        if (out) bad.push(`${s.id} leaves at ${at(out)}`);
      }
      for (const p of d.places) {
        const out = p.poly.find(([x, z]) => !d.volumes.some((v) => p.y >= v.y0 - 0.01 && p.y <= v.y1 && polyDist(v.poly, x, z) < 0.5));
        if (out) bad.push(`${p.id} leaves at ${out}`);
      }
      const b = d.machine.at;
      if (!d.volumes.some((v) => inPrism(v, ...b))) bad.push(`${d.id} machine is outside`);
    }
    expect(bad).toEqual([]);
  });

  it('keep out of the Wells unless they are bridges or the Well’s own floor', () => {
    const bad: string[] = [];
    for (const s of streets) {
      if (s.bridge) continue;
      for (const w of wells) {
        const foot = w.sections[0].y;
        const p = samplePath(s.path, 1).find(([x, y, z]) => {
          const poly = wellAt(w, y);
          return poly && y > foot + 4.5 && (inPoly(poly, x, z) || polyEdgeDist(poly, x, z) < s.width / 2 - 1);
        });
        if (p) bad.push(`${s.id} runs into ${w.id} at ${at(p)}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('never pass through one another: 4 m of headroom wherever two cross', () => {
    type Way = { id: string; width: number; pts: Vec3[]; path: readonly Vec3[]; ends: Vec3[] };
    const ways: Way[] = [
      ...streets.map((s) => ({ id: s.id, width: s.width, path: s.path, pts: samplePath(s.path, 2), ends: [] })),
      ...links.filter((l) => ['stairs', 'ramp', 'bridge'].includes(l.kind)).map((l) => ({
        id: l.id, width: l.width, path: l.path, pts: samplePath(l.path, 2), ends: [l.a.at, l.b.at],
      })),
    ];
    const bad = new Set<string>();
    ways.forEach((a, i) => {
      for (const b of ways.slice(i + 1)) {
        const reach = (a.width + b.width) / 2 - 0.5;
        // Where the two join, they are meant to touch.
        const joins = [...a.path, ...a.ends].filter((p) => b.path.some((q, k) => k + 1 < b.path.length && segDist(p, q, b.path[k + 1]) < 0.8))
          .concat(b.path.filter((p) => a.path.some((q, k) => k + 1 < a.path.length && segDist(p, q, a.path[k + 1]) < 0.8)));
        // Two streets one Link apart, end to end, are one street with a gate in it.
        for (const l of links) if ((l.a.on === a.id && l.b.on === b.id) || (l.a.on === b.id && l.b.on === a.id)) joins.push(l.a.at, l.b.at);
        const room = Math.max(13, a.width + b.width + 4);
        for (const p of a.pts) {
          if (joins.some((j) => dist3(j, p) < room)) continue;
          const q = b.pts.find((r) => Math.abs(r[1] - p[1]) < 4 && distXZ(p, r) < reach);
          if (q) { bad.add(`${a.id} and ${b.id} near ${at(p)}`); break; }
        }
      }
      a.pts.forEach((p, k) => {
        const q = a.pts.slice(k + 14).find((r) => Math.abs(r[1] - p[1]) < 4 && distXZ(p, r) < a.width - 0.5 && dist3(r, p) > 0.1);
        // A street may close a loop on a corner of its own.
        const loops = a.path.some((v, m) => a.path.slice(m + 2).some((w) => dist3(v, w) < 0.1) && dist3(v, p) < 13);
        if (q && !loops) bad.add(`${a.id} meets itself at ${at(p)}`);
      });
    });
    expect([...bad]).toEqual([]);
  });

  it('make no flat floor: at any height, streets cover a small share of the cube (anti-slab)', () => {
    // Walkable area whose surface lies within a metre of each height.
    const cover = new Float64Array(502);
    for (const s of streets) {
      s.path.slice(1).forEach((q, i) => {
        const p = s.path[i];
        const n = Math.ceil(distXZ(p, q));
        for (let k = 0; k < n; k++) cover[Math.round(p[1] + ((q[1] - p[1]) * (k + 0.5)) / n)] += (distXZ(p, q) / n) * s.width;
      });
    }
    for (const p of places) cover[Math.round(p.y)] += area(p.poly);
    const worst = { y: 0, share: 0 };
    for (let y = 1; y < 500; y++) {
      const share = (cover[y - 1] + cover[y] + cover[y + 1]) / 250_000;
      if (share > worst.share) Object.assign(worst, { y, share });
    }
    // The arrival square, 90 m across, is the biggest level ground in the city.
    expect(worst.share, `most level ground at ${worst.y} m`).toBeLessThan(0.04);
    expect(Math.abs(worst.y - 260)).toBeLessThan(3);
    for (const p of places) expect(area(p.poly), p.id).toBeLessThan(0.03 * 250_000);
    // No level stretch of street longer than 60 m.
    for (const s of streets) {
      let run = 0;
      s.path.slice(1).forEach((q, i) => {
        run = Math.abs(q[1] - s.path[i][1]) < 0.02 * distXZ(q, s.path[i]) ? run + distXZ(q, s.path[i]) : 0;
        expect(run, s.id).toBeLessThanOrEqual(60);
      });
    }
  });
});

const area = (poly: Place['poly']): number =>
  Math.abs(poly.reduce((s, p, i) => { const q = poly[(i + 1) % poly.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;

describe('Wells', () => {
  const heights: Record<string, [number, number]> = {
    throat: [0, 500], 'engine-well': [5, 75], 'coffin-well': [85, 175], 'lotus-cut': [130, 215],
    'carp-canyon': [200, 310], 'tank-well': [285, 385], 'crane-well': [375, 450],
    'lantern-well': [60, 188], 'vein-well': [181, 285], 'rain-well': [330, 420],
  };

  it('are narrow, drift sideways, and only the Throat runs the full height', () => {
    expect(wells).toHaveLength(10);
    for (const w of wells) {
      const ys = w.sections.map((s) => s.y);
      expect([ys[0], ys[ys.length - 1]], w.id).toEqual(heights[w.id]);
      const [lo, hi] = [w.id === 'throat' ? 20 : Math.max(18, M.wellMin), M.wellMax];
      const n = w.sections[0].poly.length;
      expect(w.sections.length, w.id).toBeGreaterThanOrEqual(3);
      for (const s of w.sections) {
        expect(s.poly, `${w.id} at ${s.y}`).toHaveLength(n);
        expect(minWidth(s.poly), `${w.id} at ${s.y}`).toBeGreaterThanOrEqual(lo);
        expect(minWidth(s.poly), `${w.id} at ${s.y}`).toBeLessThanOrEqual(hi);
      }
      const mid = (poly: readonly (readonly [number, number])[]): [number, number] =>
        [poly.reduce((s, p) => s + p[0], 0) / n, poly.reduce((s, p) => s + p[1], 0) / n];
      const cs = w.sections.map((s) => mid(s.poly));
      expect(Math.max(...cs.map((c) => Math.hypot(c[0] - cs[0][0], c[1] - cs[0][1]))), `${w.id} drift`).toBeGreaterThan(0.5);
    }
    const throat = wells.find((w) => w.id === 'throat')!;
    for (const s of throat.sections) expect(inPoly(s.poly, 0, 0), 'the Throat is off-centre').toBe(false);
  });

  it('never line up in plan', () => {
    const hit: string[] = [];
    wells.forEach((a, i) => wells.slice(i + 1).forEach((b) => {
      for (const s of a.sections) for (const t of b.sections) {
        if (s.poly.some((p) => inPoly(t.poly, p[0], p[1])) || t.poly.some((p) => inPoly(s.poly, p[0], p[1]))) hit.push(`${a.id} / ${b.id}`);
      }
    }));
    expect([...new Set(hit)]).toEqual([]);
  });
});

/** Eye of a hero standing at `a` to the anchor over the landing at `b`. */
const hookLine = (a: Vec3, b: Vec3): number => Math.hypot(b[0] - a[0], b[1] - a[1] + HOOK_OVER - M.pivotTall, b[2] - a[2]);

describe('Links, rides and gates', () => {
  it('end on a street or place of the District they name', () => {
    const bad: string[] = [];
    for (const l of links) {
      for (const e of [l.a, l.b]) {
        if (!e.on.startsWith(`${e.district}/`) || !onSurface(e.on, e.at)) bad.push(`${l.id}: ${e.on} ${at(e.at)}`);
      }
      if (l.a.at[1] > l.b.at[1] + 0.01) bad.push(`${l.id} is upside down`);
    }
    for (const r of PLAN.rides) for (const s of r.stations) {
      if (!onSurface(s.on, s.door)) bad.push(`${s.id} door is off ${s.on}`);
      if (distXZ(s.at, s.door) > 18 || Math.abs(s.at[1] - s.door[1]) > 4.5) bad.push(`${s.id} is far from its door`);
    }
    for (const n of PLAN.nets) if (!onSurface(n.exit.on, n.exit.at)) bad.push(`${n.id} exit`);
    for (const d of PLAN.dungeons) for (const e of [d.entrance, d.exit]) if (!onSurface(e.on, e.at)) bad.push(`${d.id} ${e.on}`);
    for (const f of PLAN.falls) if (!onSurface(f.lands.on, f.lands.at)) bad.push(`${f.id} landing`);
    for (const g of PLAN.gates) if (!onSurface(g.street, g.at)) bad.push(`${g.id} gate`);
    for (const c of PLAN.viewCuts) for (const p of [c.a, c.b]) {
      if (!onSurface(c.from, [p[0], p[1] - M.pivotTall, p[2]])) {
        const s = surfaces.get(c.from) as Street;
        if (!s || !samplePath(s.path, 0.5).some((q) => dist3(q, [p[0], p[1] - M.pivotTall, p[2]]) < 2)) bad.push(`view ${c.id} ${at(p)}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('stay in the cube, and fit their kind’s slope', () => {
    const limit: Partial<Record<Link['kind'], number>> = { stairs: 0.8, ramp: 0.26, bridge: 0.45 };
    const bad: string[] = [];
    for (const l of links) {
      for (const p of l.path) if (Math.max(Math.abs(p[0]), Math.abs(p[2])) > 250 || p[1] < 0 || p[1] > 500) bad.push(`${l.id} leaves the cube`);
      const max = limit[l.kind];
      if (max) l.path.slice(1).forEach((q, i) => {
        const slope = Math.abs(q[1] - l.path[i][1]) / distXZ(q, l.path[i]);
        if (slope > max) bad.push(`${l.id} slopes ${slope.toFixed(2)} at ${at(l.path[i])}`);
      });
    }
    expect(bad).toEqual([]);
  });

  it('climb at most two 15 m hook lengths between rests', () => {
    const bad: string[] = [];
    let climbs = 0;
    for (const l of links.filter((k) => k.kind === 'ladder' || k.kind === 'hooks')) {
      climbs++;
      expect(l.rests[0], l.id).toBe(0);
      expect(l.rests[l.rests.length - 1], l.id).toBe(l.path.length - 1);
      l.rests.slice(1).forEach((r, i) => {
        const a = l.path[l.rests[i]], b = l.path[r];
        if (b[1] - a[1] > M.maxClimb) bad.push(`${l.id} climbs ${b[1] - a[1]} m from ${at(a)}`);
        if (l.kind === 'hooks' && r - l.rests[i] > 2) bad.push(`${l.id} hooks ${r - l.rests[i]} times without a rest`);
      });
      if (l.kind === 'hooks') l.path.slice(1).forEach((q, i) => {
        if (hookLine(l.path[i], q) > M.grappleRange) bad.push(`${l.id} hook ${i} is ${hookLine(l.path[i], q).toFixed(1)} m`);
      });
    }
    for (const n of PLAN.nets) if (Math.abs(n.exit.at[1] - n.y) > M.maxClimb) bad.push(`${n.id} is far from its exit`);
    for (const leg of PLAN.chase.filter((c) => c.uses === 'hooks')) leg.path.slice(1).forEach((q, i) => {
      if (hookLine(leg.path[i], q) > M.grappleRange) bad.push(`chase ${leg.id} hook ${i} is ${hookLine(leg.path[i], q).toFixed(1)} m`);
    });
    expect(climbs).toBeGreaterThan(8);
    expect(bad).toEqual([]);
  });

  it('keep Well travel inside the Well', () => {
    const bad: string[] = [];
    for (const l of links) {
      if (!l.well || l.kind === 'hooks' || l.well === 'throat' && l.kind === 'lift') continue;
      const w = wells.find((k) => k.id === l.well)!;
      const mid = l.path.slice(1, -1);
      if (l.kind !== 'cable-car' && !mid.some((p) => { const poly = wellAt(w, p[1]); return poly && inPoly(poly, p[0], p[2]); })) bad.push(l.id);
    }
    expect(bad).toEqual([]);
  });

  it('has the four gates at 250 m, mid-side, on real streets', () => {
    expect(PLAN.gates.map((g) => g.at)).toEqual([[0, 250, -250], [250, 250, 0], [0, 250, 250], [-250, 250, 0]]);
  });

  it('has the written lift stations, monorail stops and a 9:40', () => {
    const line = (id: string) => PLAN.rides.find((r) => r.id === id)!;
    expect(line('throat-lift').stations.map((s) => s.at[1])).toEqual([15, 80, 145, 215, 260, 350, 440]);
    expect(line('monorail').stations.map((s) => s.district).sort()).toEqual(['dragon-gate-square', 'eighteen-steps', 'through-tower-station', 'west-market']);
    for (const p of line('monorail').path) expect(Math.abs(p[1] - 285)).toBeLessThanOrEqual(3);
    expect(line('the-940').stations.map((s) => s.district)).toEqual(['ghost-station', 'furnace-ward']);
    expect(line('cable-car').stations.map((s) => s.at[1])).toEqual([285, 345]);
  });

  it('keeps the rides’ tracks 4 m clear of streets, away from their stops', () => {
    const bad = new Set<string>();
    const ways = [...streets.map((s) => ({ id: s.id, width: s.width, pts: samplePath(s.path, 2) })),
      ...links.filter((l) => ['stairs', 'ramp', 'bridge'].includes(l.kind)).map((l) => ({ id: l.id, width: l.width, pts: samplePath(l.path, 2) }))];
    for (const r of PLAN.rides.filter((k) => k.id === 'monorail' || k.id === 'the-940')) {
      for (const p of samplePath(r.loop ? [...r.path, r.path[0]] : r.path, 2)) {
        if (r.stations.some((s) => distXZ(s.at, p) < 30)) continue;
        for (const w of ways) if (w.pts.some((q) => distXZ(p, q) < w.width / 2 + 2 && p[1] - q[1] < 4 && q[1] - p[1] < 5)) bad.add(`${r.id} / ${w.id} at ${at(p)}`);
      }
    }
    expect([...bad]).toEqual([]);
  });
});
