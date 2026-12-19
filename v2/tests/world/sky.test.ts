// Where you can look up at the sky: every opening, the streets it shows from, and how much of it at eye level.
import { describe, expect, it } from 'vitest';
import { samplePath } from '../../src/city/geom';
import { PLAN } from '../../src/city/plan';
import type { StratumId, Vec3, WellSection } from '../../src/city/types';
import { M } from '../../src/metrics';
import { City } from '../../src/world/generate';
import { Ground } from '../../src/world/graph';
import { Sight } from '../../src/world/see';

const city = new City(PLAN), ground = new Ground(city, City.ids()), sight = new Sight(city.kit.columns, ground.pieces);
const eyes: { id: string; stratum: StratumId; eye: Vec3 }[] = PLAN.districts.flatMap((d) => [
  ...d.streets.flatMap((s) => samplePath(s.path, 8).map((p) => ({ id: s.id, p }))),
  ...d.places.flatMap((s) => { const n = s.poly.length, c = s.poly.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]); return s.poly.map((p) => ({ id: s.id, p: [c[0] + (p[0] - c[0]) * 0.6, s.y, c[1] + (p[1] - c[1]) * 0.6] as Vec3 })); }),
].map(({ id, p }) => { const k = ground.under(p[0], p[1] + 0.5, p[2]); return { id, stratum: d.stratum, eye: [p[0], (k === null ? p[1] : ground.nodes[k].at[1]) + M.pivotTall, p[2]] as Vec3 }; }));

/** The strata each opening is for, and the least share of the dome it shows at its best spot there. */
const WANTED: Record<string, [StratumId[], number]> = {
  throat: [['floor', 'maze', 'roads'], 0.0003], 'carp-ribbon': [['maze'], 0.002], 'square-gap': [['roads'], 0.012],
  'tank-mouth': [['roofs', 'maze'], 0.005], 'crane-mouth': [['roofs'], 0.005], 'rain-mouth': [['roofs'], 0.005], 'kite-bowl': [['roofs'], 0.03],
  'market-crack': [['roads'], 0.002], 'steps-slot': [['roads'], 0.005], 'parlour-blade': [['old-streets'], 0.00003],
};

describe('the sky', () => {
  const seen = new Map<string, Map<string, { share: number; eye: Vec3; stratum: StratumId }>>();
  const openings: { id: string; shape: string; sections: readonly WellSection[] }[] = [{ id: 'throat', shape: 'a distant coin of light', sections: PLAN.wells[0].sections }, ...PLAN.skies];
  for (const o of openings) {
    const top = o.sections[o.sections.length - 1], by = new Map<string, { share: number; eye: Vec3; stratum: StratumId }>();
    for (const e of eyes) {
      if (e.stratum === 'heights') continue;
      const share = sight.opening(e.eye, { y: Math.min(499, top.y), poly: top.poly }, o.id === 'parlour-blade' ? 2 : 4);
      if (share > (by.get(e.id)?.share ?? 0)) by.set(e.id, { share, eye: e.eye, stratum: e.stratum });
    }
    seen.set(o.id, by);
  }

  it('shows in eight places or more, each a shape of its own, from the streets under it', () => {
    const lines: string[] = [];
    for (const o of openings) {
      const by = [...seen.get(o.id)!].sort((a, b) => b[1].share - a[1].share);
      lines.push(`${o.id} (${o.shape}), from ${by.length} streets: ${by.slice(0, 5).map(([id, v]) => `${id} ${(v.share * 100).toFixed(2)}% at ${v.eye.map((n) => n.toFixed(0)).join(',')}`).join('; ')}`);
    }
    console.log(lines.join('\n'));
    expect(openings.length).toBeGreaterThanOrEqual(8);
    expect(new Set(openings.map((o) => o.shape)).size).toBe(openings.length);
    for (const o of openings) {
      const [strata, least] = WANTED[o.id];
      for (const s of strata) expect([...seen.get(o.id)!.values()].some((v) => v.stratum === s), `${o.id} from the ${s}`).toBe(true);
      expect(Math.max(...[...seen.get(o.id)!.values()].filter((v) => strata.includes(v.stratum)).map((v) => v.share)), o.id).toBeGreaterThanOrEqual(least);
    }
  });

  it('is the Throat’s coin alone on the Floor and in the Metro, and the Blade besides in the Old Streets', () => {
    const bad: string[] = [];
    for (const [o, by] of seen) for (const [id, v] of by) {
      if ((v.stratum === 'floor' || v.stratum === 'metro') && o !== 'throat') bad.push(`${o} from ${id}`);
      if (v.stratum === 'old-streets' && o !== 'throat' && o !== 'parlour-blade') bad.push(`${o} from ${id}`);
    }
    for (const e of eyes) if ((e.stratum === 'floor' || e.stratum === 'metro') && sight.sky(e.eye, 60) > 0 && !seen.get('throat')!.has(e.id)) bad.push(`open sky from ${e.id}`);
    expect(bad).toEqual([]);
  });

  it('shows sideways at the gates and the balconies in the outer face', () => {
    for (const f of PLAN.faces) {
      const near = eyes.filter((e) => e.id === f.on).map((e) => sight.sky(e.eye, 200));
      expect(Math.max(...near), f.id).toBeGreaterThanOrEqual(0.05);
    }
  });
});
