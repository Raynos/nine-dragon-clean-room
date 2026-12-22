import { describe, expect, it } from 'vitest';
import { shapeGeometry } from '../../src/crowd/shapes';
import { people, shapes, LONG } from '../../pages/crowd/street';
import { Crowd } from '../../src/town/crowd';
import type { TownPlan } from '../../src/town/plan';

describe('the crowd of the grey street', () => {
  it('has forty triangles in a shape, and as many shapes and people as were asked for', () => {
    expect(shapeGeometry().attributes.position.count / 3).toBe(40);
    expect(shapes(2000)).toHaveLength(2000);
    expect(new Set(people(274).map((p) => p.id)).size).toBe(274);
  });
  it('shows everybody within sight once, awake or not, wherever the hero is', () => {
    const crowd = new Crowd(), hero = { x: 0, y: 0, z: 0 }, w = { hero, vel: hero, rain: 0, danger: [], keep: [], ready: () => true, feel: () => 0 };
    crowd.add({ residents: people(274) } as unknown as TownPlan);
    for (const z of [0, 30, LONG]) {
      hero.z = z;
      for (let i = 0; i < 120; i++) crowd.tick(1 / 60, w);
      const all = [...crowd.awake, ...crowd.dozing(hero, 400)];
      expect(all).toHaveLength(274);
      expect(new Set(all.map((a) => a.who.id)).size).toBe(274);
      expect([...crowd.dozing(hero, 90)].every((a) => a.far <= 90)).toBe(true);
    }
  });
});
