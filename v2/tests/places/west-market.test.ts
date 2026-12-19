// West Market on its own ground, next to the Square and the Station it is walked to from.
import { beforeAll, describe, expect, it } from 'vitest';
import { bakeGround } from '../../src/ground/bake';
import { HandCity } from '../../src/ground/city';
import { FlatNav } from '../../src/ground/flat-nav';
import { SUNNY } from '../../src/ground/sunny';
import type { P3 } from '../../src/places/build';
import { place } from '../../src/places/west-market/layout';
import { rampAt, ROUNDS, spots } from '../../src/places/west-market/plan';

const V = (p: P3): { x: number; y: number; z: number } => ({ x: p[0], y: p[1], z: p[2] });
let city: HandCity, nav: FlatNav;
beforeAll(async () => { city = new HandCity([...SUNNY.filter((p) => p.id !== place.id), place]); nav = new FlatNav(await bakeGround(city)); }, 120_000);
const way = (a: P3, b: P3): number => { const p = nav.path(nav.nearest(V(a), 1.5)!, nav.nearest(V(b), 1.5)!); if (!p || p.some((w) => w.drop)) return Infinity; let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y, p[i].z - p[i - 1].z); return l; };

describe('West Market', () => {
  it('stands everything the story asks for on a floor', () => {
    expect(Object.entries(spots).filter(([, p]) => { const q = nav.nearest(V(p), 0.8); return !q || Math.abs(q.y - p[1]) > 0.3; })).toEqual([]);
  });
  it('is walked to from the Square, and every part of it from its heart and back, with no drop', () => {
    const square = city.pointOf('dragon-gate-square:heart')!, h = spots['west-market:heart'], list = [['the Square', [square.x, square.y, square.z] as P3], ...Object.entries(spots)] as [string, P3][], far = list.map(([n, p]) => `${n} ${way(h, p).toFixed(0)} ${way(p, h).toFixed(0)}`);
    console.log(far.join('\n')); expect(far.filter((l) => l.includes('Inf'))).toEqual([]);
  });
  it('can be driven up the ramp from the street to the terrace', () => {
    const pts: P3[] = [[-180, 262, 57], ...Array.from({ length: 19 }, (_, i) => rampAt((i / 18) * ROUNDS)), [-163, 274, 22], [-157, 274, 18]];
    const bad = pts.slice(1).map((p, i) => [i, way(pts[i], p), Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1], p[2] - pts[i][2])] as const).filter(([, l, d]) => l > d * 1.6 + 1);
    expect(bad).toEqual([]);
  });
});
