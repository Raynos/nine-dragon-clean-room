// No mesh of any person, outfit or tier may hold a number that is not finite: one NaN and the whole part can vanish.
import { describe, expect, it } from 'vitest';
import { create } from '../../src/hero/hero';
import type { Tier } from '../../src/hero/params';
import { townOutfit } from '../../src/hero/outfits';
import { CAST } from '../../src/hero/cast';

const TIERS: Tier[] = ['hero', 'heroPhone', 'npc', 'npcPhone'];
/** no point of a person is further than this from their feet (m): a curve gone wild is as bad as one that is not a number */
const FAR = 3;
/** every attribute of every mesh, with the count of numbers that are not finite, or far out of reach */
function bad(h: ReturnType<typeof create>): string[] {
  const out: string[] = [];
  h.group.traverse((o: any) => {
    const g = o.geometry;
    if (!g) return;
    const lists: [string, ArrayLike<number>][] = Object.entries(g.attributes).map(([k, a]: [string, any]) => [k, a.array]);
    for (const [k, l] of Object.entries(g.morphAttributes ?? {})) (l as any[]).forEach((a, i) => lists.push([`${k}.morph${i}`, a.array]));
    for (const [k, a] of lists) { let n = 0, first = -1; for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i]) || (k === 'position' && Math.abs(a[i]) > FAR)) { n++; if (first < 0) first = i; } if (n) out.push(`${o.name}.${k}: ${n} of ${a.length} from ${first}`); }
  });
  return out;
}

describe('every mesh is made of finite numbers', () => {
  for (const tier of TIERS) {
    it(`the cast on ${tier}`, () => {
      for (const [who, r] of Object.entries(CAST)) expect(bad(create(r.params, r.seed, tier, { outfit: r.outfit })), who).toEqual([]);
    });
    it(`forty townsfolk on ${tier}`, () => {
      for (let seed = 1; seed <= 40; seed++) expect(bad(create({}, seed, tier, { outfit: townOutfit(seed) })), 'seed ' + seed).toEqual([]);
    });
  }
  // The fault this was written for: a boot top of 1.6 put two keys of a curve at one place, and 152 points of Siu Ling's boots were not numbers.
  it('every cut of every garment', () => {
    const base = CAST.girl.outfit, P = { height: 1.53, build: -0.45, muscle: 0.3, sex: 1, age: 15, legRatio: 0.3 };
    const cut = (o: Partial<typeof base>, label: string) => expect(bad(create(P, 67, 'heroPhone', { outfit: { ...base, ...o } })), label).toEqual([]);
    for (let i = 2; i <= 39; i++) { const top = i / 20; cut({ boots: { ...base.boots, top } }, 'boot top ' + top); }
    for (let i = 5; i <= 20; i++) { const hem = i / 20; cut({ coat: { ...base.coat, hem } }, 'hem ' + hem); }
    for (let i = 5; i <= 20; i++) { const sleeve = i / 10; cut({ coat: { ...base.coat, sleeve } }, 'sleeve ' + sleeve); }
    for (const style of ['bun', 'short', 'bald', 'long'] as const) cut({ hair: { ...base.hair, style } }, 'hair ' + style);
    cut({ coat: { ...base.coat, sash: [0.1, 0.1, 0.1], belt: [0.1, 0.1, 0.1] }, bracers: [0.1, 0.1, 0.1], hat: { col: [0.5, 0.4, 0.2], radius: 0.27, height: 0.14 }, sword: true, hood: null }, 'everything on');
    for (const [h, b, age] of [[1.3, -1, 8], [1.44, -0.8, 14], [1.6, -0.95, 78], [1.95, 1, 40], [1.5, 1, 85]]) expect(bad(create({ height: h, build: b, age }, 5, 'npc', { outfit: base })), `body ${h} ${b} ${age}`).toEqual([]);
  });
  it('the bare body', () => { for (const tier of TIERS) expect(bad(create({}, 3, tier, { bare: true })), tier).toEqual([]); });
});
