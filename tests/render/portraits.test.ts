import { it, expect } from 'vitest';
import { portrait, ornaments } from '../../src/town/portrait';
import { BODIES, LOOKS } from '../../src/town/looks';
import { create } from '../../src/hero/hero';
for (const tier of ['desktop', 'phone'] as const)
  it(`distinguishes workers within the ${tier} resident budget`, () => {
    const faces = new Set<string>();
    const roster = BODIES[tier];
    for (let i = 0; i < roster.length; i++) {
      const id = roster[i],
        job = LOOKS[id],
        a = portrait(tier, i);
      expect(a).toEqual(portrait(tier, i));
      expect(a.params.sex).toBe(job.sex);
      expect(a.params.age < 18).toBe(job.age < 18);
      expect(a.variation === 0).toBe(roster.indexOf(id) === i);
      if (a.variation === 0) expect(a.seed).toBe(job.seed);
      const key = JSON.stringify([id, a.params.face]);
      expect(faces.has(key), id).toBe(false);
      faces.add(key);
      const h = create(a.params, a.seed, tier === 'phone' ? 'npcPhone' : 'npc', {
        oneBody: true,
        outfit: a.outfit,
        fittings: w => ornaments(w, id, a.variation),
      });
      expect(h.triangles, id).toBeLessThanOrEqual(tier === 'phone' ? 10000 : 14000);
      expect(h.meshes.length, id).toBeLessThanOrEqual(3);
    }
  });
