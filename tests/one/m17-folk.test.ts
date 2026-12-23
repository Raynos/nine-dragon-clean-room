// Miss Kwan and the long cell (src/foes/bosses/kwan-body.ts, src/one/m17/folk.ts): they can be built, cost what a body may cost, and those without shoes stand on the floor.
import { expect, it } from 'vitest';
import { KWAN_BODY, kwanThings } from '../../src/foes/bosses/kwan-body';
import { create } from '../../src/hero/hero';
import { MAT } from '../../src/hero/geo';
import { HO, lidOf, strawIn, worn } from '../../src/foes/clips/crew';
import { COOK_BODY, COOK_TIED, cookThings, LONG_BEARS, LONG_CELL } from '../../src/one/m17/folk';

const built = (r: typeof COOK_BODY) => create(r.params, r.seed, 'npc', { outfit: r.outfit, fittings: r.fittings });

it('eleven people of the long cell are barefoot, on the floor, and no two alike', () => {
  const all = [COOK_BODY, COOK_TIED, ...LONG_CELL]; expect(LONG_CELL).toHaveLength(10);
  for (const role of all) {
    const body = built(role), g = body.group.getObjectByName('gear') as unknown as { geometry: { attributes: Record<string, { count: number; getX(i: number): number; getY(i: number): number }> } }, { position, mat } = g.geometry.attributes;
    expect(body.triangles).toBeLessThan(15000); let low = 1, skin = 0;
    for (let i = 0; i < position!.count; i++) { low = Math.min(low, position!.getY(i)); if (position!.getY(i) < 0.05 && mat && Math.round(mat.getX(i)) === MAT.skin) skin++; }
    expect(Math.abs(low)).toBeLessThan(0.004); if (mat) expect(skin).toBeGreaterThan(100);
  }
  expect(new Set(LONG_CELL.map((r) => `${r.outfit.coat!.col}${r.outfit.hair.cut}`)).size).toBe(10);
  // not one pose in a row of ten either: no two neighbours stand alike, and one holds a bad arm
  expect(LONG_BEARS).toHaveLength(10); expect(LONG_BEARS).toContain('nurses'); for (let i = 1; i < 10; i++) expect(LONG_BEARS[i] !== LONG_BEARS[i - 1] || LONG_BEARS[i] === null).toBe(true);
});
it('Miss Kwan costs what a boss may cost, and her needle changes hands', () => {
  const body = built(KWAN_BODY), t = kwanThings(body); expect(body.triangles).toBeLessThan(16500);
  expect(t.blade.parent).toBe(body.sockets.gripL); t.holds('right'); expect(t.blade.parent).toBe(body.sockets.gripR); t.holds(null); expect(t.blade.visible).toBe(false);
});
it("the tag hangs on the cook's string and can be taken off and put back", () => { const body = built(COOK_BODY), t = cookThings(body), at = t.tag.parent; t.tag.removeFromParent(); t.hang(); expect(t.tag.parent).toBe(at); });
it("the straw finds the helmet Ho has on", () => { const body = create(HO.params, HO.seed, 'npc', { outfit: HO.outfit }); worn(HO, body); const straw = strawIn(body); let on = straw.parent; while (on && on !== lidOf(body)) on = on.parent; expect(on).toBe(lidOf(body)); expect(on).toBeTruthy(); });
