// The people of the hand-built places, on the ground those places really have.
import { beforeAll, describe, expect, it } from 'vitest';
import { bakeGround } from '../../src/ground/bake';
import { HandCity } from '../../src/ground/city';
import { FlatNav } from '../../src/ground/flat-nav';
import { SUNNY } from '../../src/ground/sunny';
import { LIVES } from '../../src/town/places';
import type { TownPlan } from '../../src/town/plan';
import { settle } from '../../src/town/settle';

let nav: FlatNav;
const plans = new Map<string, TownPlan>();
beforeAll(async () => { nav = new FlatNav(await bakeGround(new HandCity(SUNNY))); for (const l of LIVES) plans.set(l.place, settle(l, nav)); }, 60_000);

describe.each(LIVES.map((l) => [l.place, l] as const))('%s', (place, life) => {
  it('is in the city, and every walk in it is on its floors', () => {
    expect(SUNNY.map((p) => p.id)).toContain(place);
    for (const r of plans.get(place)!.residents) for (const w of r.walks) for (let i = 0; i < w.pts.length; i += 4) {
      const [x, y, z] = w.pts.subarray(i, i + 3), g = nav.nearest({ x, y, z }, 0.6);
      expect(g && Math.abs(g.y - y), `${r.id} at ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}`).toBeLessThan(0.3);
    }
  });
  it('everybody whose spot lets them has three places a day', () => {
    const stays = life.spots.filter((s) => s.always || s.doing === 'lean').map((s) => s.id), { residents } = plans.get(place)!, ways = life.ways.map((w) => w.id);
    for (const r of residents) if (!stays.includes(r.id) && !ways.some((w) => r.id.startsWith(w))) expect(r.stops.length, r.id).toBe(3);
    for (const r of residents) if (r.role === 'stroller' && ways.some((w) => r.id.startsWith(w))) expect(r.stops.length, r.id).toBe(3);
  });
});
