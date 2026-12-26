import { expect, it } from 'vitest';
import { asPlain } from '../../src/look/near/as-plain';
import { railCap, tread, treads } from '../../src/look/near/stairs';
import { Shape } from '../../src/look/parts/shape';

const PALETTE = [0x99907e, 0xa23f36, 0x1b1b1b, 0xb4b4b4, 0x7e5a48, 0x5a51aa, 0x909090, 0x636363, 0xc6c6bd], colours = (g: ReturnType<typeof asPlain>): Map<number, number> => { const t = g.attributes.tone!.array, n = new Map<number, number>(); for (let i = 0; i < t.length; i += 4) n.set(t[i + 1]!, (n.get(t[i + 1]!) ?? 0) + 1); return n; };
it('gives a rail its own red back', () => {
  const s = new Shape(); railCap(s, { no: 3, x: 0, y: 0, z: 0, l: 5.7, h: .07, w: .07, yaw: 0, tint: 0xa23f36, surface: 0 } as never); const n = colours(asPlain(s.build(), PALETTE)); console.log('rail', [...n]); expect([...n].sort((a, b) => b[1] - a[1])[0]![0]).toBe(1);
});
it('keeps a stair out of the dark', () => {
  const steps = Array.from({ length: 6 }, (_, i) => ({ no: i, x: i * .3, y: i * .2, z: 0, l: .3, h: .2, w: 2.5, yaw: 0, tint: 0x99907e, surface: 0 })), s = new Shape(), t = treads(steps as never); for (const q of t) s.at([q.x, q.y, q.z], 0, () => tread(s, q, { plain: true })); const g = asPlain(s.build(), PALETTE), n = colours(g); console.log('stair', [...n], 'triangles', g.index!.count / 3, 'corners', g.attributes.position!.count);
  expect(t).toHaveLength(6); expect(n.get(5) ?? 0).toBe(0); /* (nothing turns blue) */ expect((n.get(2) ?? 0) / g.attributes.position!.count).toBeLessThan(0.4); expect(g.index!.count % 3).toBe(0);
});
it('leaves the stringers to a caller who joins them himself', () => {
  const steps = Array.from({ length: 4 }, (_, i) => ({ no: i, x: i * .3, y: i * .2, z: 0, l: .3, h: .2, w: 2.5, yaw: 0, tint: 0x99907e, surface: 0 })), many = (o: object): number => { const s = new Shape(); for (const q of treads(steps as never)) tread(s, q, o); return s.triangles; };
  expect(many({ open: true })).toBeLessThan(many({})); expect(many({ open: true })).toBeGreaterThan(0); expect(many({ plain: true })).toBe(many({}));
});
