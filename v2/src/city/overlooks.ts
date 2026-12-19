/**
 * Canyon walls give onto other streets: where a stretch of canyon sees none, a hole is knocked through to the
 * nearest one, so you see where you were or will be. Worked out from the plan alone.
 */
import { M } from '../metrics';
import { dist3, samplePath, segDist } from './geom';
import { CANYON } from './open';
import { blocker, CityQuery } from './query';
import type { CityPlan, Overlook, Street, Vec3 } from './types';

const EVERY = 24;
const HALF = 2.6;

export function overlooks(plan: CityPlan): Overlook[] {
  const q = new CityQuery(plan);
  const decks = plan.districts.flatMap((d) => d.streets.flatMap((s) => samplePath(s.path, 8).map((p) => ({ s, p }))));
  const out: Overlook[] = [];
  const eye = (p: Vec3, up: number): Vec3 => [p[0], p[1] + up, p[2]];
  const canyons: Street[] = plan.districts.filter((d) => d.stratum === 'roads' || d.stratum === 'maze').flatMap((d) => d.streets.filter((s) => s.open >= CANYON));
  for (const s of canyons) {
    for (const p of samplePath(s.path, EVERY)) {
      const from = eye(p, M.pivotTall);
      const near = decks.filter((k) => k.s !== s && dist3(k.p, p) < 42 && Math.abs(k.p[1] - p[1]) > 4.5)
        .map((k) => ({ ...k, to: eye(k.p, 2) })).sort((a, b) => dist3(a.p, p) - dist3(b.p, p));
      const sees = (to: Vec3, id: string): boolean => { const b = blocker(q, from, to, 1); return !b || b.by === id; };
      if (near.some((k) => sees(k.to, k.s.id)) || out.some((o) => segDist(from, o.a, o.b) < 12)) continue;
      // not so steep that it is a shaft, and through walls alone: no street, place or deck in the way
      const pick = near.find((k) => Math.abs(k.p[1] - p[1]) < 1.1 * Math.hypot(k.p[0] - p[0], k.p[2] - p[2]) && clear(q, from, k.to, [s.id, k.s.id]));
      if (pick) out.push({ from: s.id, to: pick.s.id, a: from, b: pick.to, half: HALF });
    }
  }
  return out;
}

function clear(q: CityQuery, a: Vec3, b: Vec3, own: readonly string[]): boolean {
  const n = Math.ceil(dist3(a, b));
  for (let i = 1; i < n; i++) {
    const p = [0, 1, 2].map((k) => a[k] + ((b[k] - a[k]) * i) / n) as unknown as Vec3;
    for (const dy of [-HALF - 1, 0, HALF]) {
      const spot = q.at(p[0], p[1] + dy, p[2]), deck = q.deckAt(p[0], p[1] + dy, p[2], 1);
      if (spot.fill === 'landmark' || spot.fill === 'well' || (spot.on && !own.includes(spot.on)) || (deck && !own.includes(deck))) return false;
    }
  }
  return true;
}
