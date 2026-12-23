import { Texture, type Mesh } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { create } from '../../src/hero/hero';
import { HIM } from '../../src/hero/him';
import type { Shelf } from '../../src/zone/saves';
import { CLOTHS, clothesOf, dye, tailor } from '../../src/zone/shops/clothes';
import { City, Visit } from '../../src/zone/visit';

const shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
function open(s = shelf()) { const visit = new Visit(new City(s), s); let seen = 0; return { s, visit, p: visit.earner.person, on: clothesOf(visit), seen: () => seen, shop: tailor({ id: 'tailor', name: 'Tailor' }, visit, () => seen++) }; }

describe('the tailor', () => {
  it('sells a coat once, puts it on, and he can change between those that are his', () => {
    const { shop, p, on, seen } = open(), of = (id: string) => shop.stock.find((o) => o.id === id)!; p.coins = CLOTHS.jade.coins - 1; expect(shop.buy('jade')).toBe(false); expect([on.on, seen()]).toEqual([null, 0]);
    p.coins++; expect(of('own').not).toBe('You wear it'); expect(shop.buy('jade')).toBe(true); expect([p.coins, on.on, seen()]).toEqual([0, 'jade', 1]); expect(of('jade')).toMatchObject({ not: 'You wear it', price: 0 }); expect(shop.buy('jade')).toBe(false);
    expect(of('ink').wear).toBeUndefined(); expect(of('own').wear!()).toBe(true); expect(on.on).toBe(null); expect(of('jade').wear!()).toBe(true); expect([on.on, p.coins]).toEqual(['jade', 0]);
  });
  it('keeps what he has and has on, and lets nobody wear what is not his', () => {
    const a = open(); a.p.coins = 999; a.shop.buy('plum'); a.visit.keep(); expect(open(a.s).on).toEqual({ has: ['plum'], on: 'plum' }); expect(open().on).toEqual({ has: [], on: null });
  });
  it('dyes the cloth and the edge of his coat, nothing else on him, and takes it back to the last point', () => {
    const him = create(HIM.params, HIM.seed, 'heroPhone', { face: new Texture() }), colours = () => him.meshes.flatMap((m) => { const a = (m as Mesh).geometry?.getAttribute('color'); return a ? [Float32Array.from(a.array)] : []; }), was = colours(); dye(him, 'jade'); const now = colours(); let changed = 0, coat = 0;
    for (const c of him.costume.filter((x) => x.part === 'coat')) coat += c.end - c.first; was.forEach((a, m) => { for (let v = 0; v < a.length; v += 4) if (a[v] !== now[m][v] || a[v + 1] !== now[m][v + 1] || a[v + 2] !== now[m][v + 2]) changed++; }); expect(changed).toBe(coat); expect(coat).toBeGreaterThan(500);
    dye(him, 'ink'); dye(him, null); colours().forEach((a, m) => a.forEach((x, i) => expect(Math.abs(x - was[m][i])).toBeLessThan(1e-6)));
  });
});
