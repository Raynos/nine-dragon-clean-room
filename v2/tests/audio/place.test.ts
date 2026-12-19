// What the city's own plan makes of a few places: the rule is docs' "rain pours down the wells and canyons and drips through
// every gap below; the Undercity only hears it".
import '../old-plan';
import { describe, expect, it } from 'vitest';
import { BED_IDS } from '../../src/audio/ambience';
import { Listener, type Ray } from '../../src/audio/place';
import { centroid } from '../../src/city/geom';
import { PLAN } from '../../src/city/plan';
import { CityQuery } from '../../src/city/query';
import { pointOf } from '../../src/game/where';

const q = new CityQuery(PLAN);
/** the plan's own walls and decks, in place of the built city's */
const plan: Ray = (x, y, z, dx, dy, dz, max) => { for (let t = 0.5; t < max; t += 0.5) if (q.at(x + dx * t, y + dy * t, z + dz * t).solid || q.deckAt(x + dx * t, y + dy * t, z + dz * t, 0.8)) return t; return null; };
const place = (id: string) => { const p = PLAN.districts.flatMap((d) => d.places).find((x) => x.id === id); if (!p) return pointOf(id); const [x, z] = centroid(p.poly); return { x, y: p.y, z }; };
const hear = (id: string, wet = 1, ray = plan) => { const p = place(id); return { ...new Listener(q, ray).tick({ x: p.x, y: p.y + 1.7, z: p.z }, wet) }; };

describe('the sound of a place', () => {
  it('each first-slice District has its own bed, on its streets, its courts and its back lanes', () => {
    for (const d of PLAN.districts.filter((x) => x.slice === 1)) {
      expect(BED_IDS).toContain(d.id);
      for (const p of d.places) { const c = centroid(p.poly); if (!q.at(c[0], p.y + 1.7, c[1]).solid) expect(hear(p.id).bed, p.id).toBe(d.id); }
    }
    expect(hear('throats-foot/bowl').bed).toBe('floor');
  });
  it('hard in the square, less in a lane, none under a roof but loud on it, and far off in the Undercity', () => {
    const square = hear('dragon-gate-square/square'), lane = hear('eighteen-steps/steps-down@0.5'), road = hear('dragon-gate-square/east-road@0.5'), deep = hear('pile-forest/ossuary');
    expect(square.rain).toBeGreaterThan(lane.rain);
    expect(lane.rain).toBeGreaterThan(0.2);
    expect(road.rain).toBe(0);
    expect(road.roof).toBeGreaterThan(0.25);
    expect(deep.rain).toBeLessThan(0.2);
    expect(deep.sky).toBe(0);
  });
  it('no rain, no rain', () => { const { rain, roof, beyond } = hear('dragon-gate-square/square', 0); expect([rain, roof, beyond]).toEqual([0, 0, 0]); });
  it('a roofed hall gives back more than the open square', () => { expect(hear('west-market/engine-shed').echo).toBeGreaterThan(hear('dragon-gate-square/square').echo + 0.3); });
  it('an awning the plan does not know keeps the rain off and drums', () => {
    const p = place('dragon-gate-square/square'), under: Ray = (x, y, z, dx, dy, dz, max) => (dy > 0.5 ? 2.2 / dy : plan(x, y, z, dx, dy, dz, max));
    const a = new Listener(q, under).tick({ x: p.x, y: p.y + 1.7, z: p.z }, 1);
    expect(a.rain).toBe(0);
    expect(a.roof).toBeGreaterThan(0.4);
  });
  it('walking never makes it jump', () => {
    const l = new Listener(q, plan), p = place('dragon-gate-square/square');
    l.tick({ x: p.x, y: p.y + 1.7, z: p.z }, 1);
    let most = 0, was = l.air.rain;
    for (let i = 0; i < 600; i++) { const a = l.tick({ x: p.x + i * 0.05, y: p.y + 1.7, z: p.z }, 1); most = Math.max(most, Math.abs(a.rain - was)); was = a.rain; }
    expect(most).toBeLessThanOrEqual(0.21);
  });
});
