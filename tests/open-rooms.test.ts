// An open room can be walked into, and all in it can be reached: every kind, from the smallest room the city has to the largest, several of each.
import { shapes } from '../src/districts/the-well/shapes';
import { AT } from '../src/districts/the-well/where';
import { streetRooms, tenants } from '../src/districts/the-well/rooms-open';
import { guestsIn } from '../src/zone/people';
import rows from '../src/zone/city/cuts/878defec.json';
import { roomOfRow, type Row } from '../src/zone/city/cuts';
import { withRooms } from '../src/zone/city/district';
import { folkIn } from '../src/zone/rooms/open/folk';
import { expect, it } from 'vitest';
import { inOrder, range, ready } from '../src/look/far/hand-over';
import { FAR, NEAR } from '../src/zone/rooms/open/near';
import { Shape } from '../src/look/parts/shape';
import { KIND_IDS } from '../src/zone/rooms/open/kinds';
import { FRONT, bulbsOf, drawRoom, faults, lightsOf, makeRoom } from '../src/zone/rooms/open/room';

const WIDE = [1.7, 2.1, 2.6, 3.1, 4, 5.8], DEEP = [1.8, 2.4, 2.9, 3.6, 4.6, 6.6];
const rolled = (all: readonly string[]): string[] => { const n = new Map<string, number>(); for (const w of all) n.set(w, (n.get(w) ?? 0) + 1); return [...n].map(([w, k]) => `${k} x ${w}`); };
it('lets him in everywhere, and to all there is to do', () => {
  const wrong: string[] = []; for (const kind of KIND_IDS) for (const deep of DEEP) for (const wide of WIDE.filter((w) => kind !== 'mahjong' || w > 2)) for (const hole of /* (a house door is 1 m wide, and these are what lies behind one) */ ['home', 'mahjong', 'shrine', 'barber', 'tailor', 'repair'].includes(kind) ? [1, wide - 0.35] : [wide - 0.35]) for (let seed = 1; seed < 5; seed++) for (const f of faults(makeRoom({ id: '', kind, seed, wide, deep, hole: { wide: hole, high: 2.5 } }))) wrong.push(`${kind} ${wide} x ${deep}, hole ${hole.toFixed(1)}: ${f}`);
  expect(rolled(wrong)).toEqual([]);
}, 60_000);
it('sells over a counter where there is no space for a room', () => {
  const wrong: string[] = []; for (const kind of KIND_IDS) for (const deep of [0.58, 0.9, 1.3, 2, 2.6]) for (const wide of [1.8, 2.6, 4]) for (const f of faults(makeRoom({ id: '', kind, seed: 3, wide, deep, served: true, hole: { wide: wide - 0.3, high: 2.5 } }))) wrong.push(`${kind} ${wide} x ${deep}: ${f}`); expect(rolled(wrong)).toEqual([]);
});
it('draws no room with more than 15,000 triangles', () => {
  const heavy: string[] = [], all: string[] = []; for (const kind of KIND_IDS) { const n = [[2.6, 4.2, 0], [5.8, 3.3, 0], [2.6, 1.6, 1]].map(([wide, deep, served]) => { const s = new Shape(); drawRoom(s, makeRoom({ id: '', kind, seed: 3, wide: wide!, deep: deep!, served: !!served, hole: { wide: wide! - 0.4, high: 2.6 } })); return s.triangles; }); all.push(`${kind} ${n.join(' / ')}`); if (Math.max(...n) > 15_000) heavy.push(all.at(-1)!); }
  console.log(all.join('\n')); expect(heavy).toEqual([]);
});
it('counts the rooms of the ring street with all that hangs outside, and gives a phone the plainer form', () => {
  const most: Partial<Record<string, number>> = { noodles: 20_000, grocer: 20_000 };
  for (const { made } of streetRooms()) { const [desk, phone] = [false, true].map((plain) => { const s = new Shape(); drawRoom(s, made, plain); return s; }) as [Shape, Shape]; expect(desk.triangles, made.line.id).toBeLessThan(most[made.line.kind] ?? 10_000); expect(phone.triangles, made.line.id).toBeLessThan(desk.triangles); expect(phone.lamps).toEqual(desk.lamps); }
});
it('is hardly there from afar: its walls and its large furniture, and none of its small goods', async () => {
  /* m: the plain form is asked for from here on; the small goods are gone before that */ const AFAR = 24; expect(FAR).toBeLessThan(AFAR); await ready(); const left = KIND_IDS.map((kind) => { const s = new Shape(), q = new Shape(); drawRoom(s, makeRoom({ id: '', kind, seed: 7, hole: { wide: 2.6, high: 2.5 }, wide: 3.2, deep: 4.2 }), false, q); return range(inOrder(s.build()), AFAR)[1] / 3 + range(inOrder(q.build(), NEAR), AFAR)[1] / 3; });
  expect(Math.max(...left)).toBeLessThan(1500); expect(left.reduce((a, b) => a + b) / left.length).toBeLessThan(700);
}, 60_000);
it('thins the pictures on a phone, keeping the same open volume and walls on every deck', () => {
  const list = (rows as unknown as Row[]).map(roomOfRow).filter(r => r.group === 'the-well');
  const build = (phone: boolean) => {
    const q = shapes({ phone, breaks: false });
    const { ground, solids } = withRooms({ at: q.at, ground: q.ground, solids: q.solids }, list);
    const fixed = (q.look.shapes as Record<string, Shape>)['the-well']!.triangles;
    const goods = q.look.near!.triangles;
    return { fixed, goods, inside: ground.solids.filter(b => b.inside), shade: solids.filter(b => 'inside' in b && b.inside), ground };
  };
  const desk = build(false), phone = build(true);
  console.log('The Well fixed/near triangles', desk.fixed, desk.goods, phone.fixed, phone.goods);
  expect(desk.fixed + desk.goods - phone.fixed - phone.goods).toBeGreaterThan(30_000);
  expect(phone.goods).toBeGreaterThan(0);
  expect(phone.goods).toBeLessThan(desk.goods);
  expect(phone.inside).toEqual(desk.inside);
  expect(phone.shade).toEqual(desk.shade);
  for (const { made, foot: [x, y, z], turn } of streetRooms().filter(q => q.made.line.kind !== 'card')) {
    const a = turn * Math.PI / 180, d = made.cut.at[2];
    for (const room of [desk, phone]) {
      const px = x + Math.sin(a) * d - AT.x, py = y + 1.2 - AT.y, pz = z + Math.cos(a) * d - AT.z;
      const within = room.ground.solids.some(b => {
        const t = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, dx = px - b.x, dz = pz - b.z;
        const u = Math.cos(t) * dx - Math.sin(t) * dz, v = Math.sin(t) * dx + Math.cos(t) * dz;
        return Math.abs(u) < b.hx && Math.abs(v) < b.hz && Math.abs(py - b.y) < b.hy;
      });
      expect(within, made.line.id + ' is open').toBe(false);
    }
  }
}, 60_000);
it('puts its goods and its lamps into the room wherever it stands, on a phone too', () => {
  for (const phone of [false, true]) for (const { made } of streetRooms()) {
    const draws = (turned: boolean): [Shape, Shape] => { const s = new Shape(), near = new Shape(); if (turned) s.at([10, 3, -5], 90, () => { drawRoom(s, made, phone, near); }); else drawRoom(s, made, phone, near); return [s, near]; }, [s0, n0] = draws(false), [s1, n1] = draws(true), { wide: W, deep: D, aside = 0 } = made.line;
    const p0 = n0.build().attributes.position!, p1 = n1.build().attributes.position!; expect(p1.count).toBe(p0.count); let off = 0, out = 0;
    for (let i = 0; i < p0.count; i++) { const x = p0.getX(i), y = p0.getY(i), z = p0.getZ(i); off = Math.max(off, Math.hypot(p1.getX(i) - 10 - z, p1.getY(i) - 3 - y, p1.getZ(i) + 5 + x)); /* (only its two bulbs, and their wires, hang before it) */ if (bulbsOf(made).some(([bx, by, bz]) => Math.hypot(x - bx, z - bz) < 0.05 && y > by - 0.06 && y < 3)) continue; out = Math.max(out, Math.abs(x - aside) - W / 2, -FRONT - D - z, z); }
    expect(off, `${made.line.kind}, phone ${phone}`).toBeLessThan(0.002); expect(out, `${made.line.kind}, phone ${phone}`).toBeLessThan(0.06);
    s0.lamps.forEach((l, i) => { const [x, y, z] = l.at, q = s1.lamps[i]!.at; expect(Math.hypot(q[0] - 10 - z, q[1] - 3 - y, q[2] + 5 + x)).toBeLessThan(0.002); });
    // (all that hangs in it burns, but as two lights at most: with one for each lamp there were 13 at every spot of the street)
    if (made.line.kind !== 'card') { const all = lightsOf(made), inside = all.filter((l) => l.at[2] < -FRONT), sum = (of: readonly { power: number }[]): number => of.reduce((n, l) => n + l.power, 0); expect(all.length).toBeLessThan(3); expect(s0.lamps).toEqual(expect.arrayContaining(all)); expect(inside.length).toBeGreaterThan(0); expect(sum(inside)).toBeGreaterThan(sum(made.lamps)); expect(sum(inside)).toBeLessThan(sum(made.lamps) * 1.6); /* (nothing else it draws throws light, its sign neither: only what glows at the back of a home or a mah-jong room, two things at most, so weak that they end inside) */ const more = s0.lamps.filter((l) => !all.includes(l) && !all.some((o) => Math.hypot(o.at[0] - l.at[0], o.at[1] - l.at[1], o.at[2] - l.at[2]) < 1e-3)); expect(more.length, made.line.kind).toBeLessThan(['home', 'mahjong'].includes(made.line.kind) ? 3 : 1); expect(s0.lamps.length).toBe(all.length + more.length); for (const l of more) { expect(l.power).toBeLessThan(7); expect(l.reach + l.at[2]).toBeLessThan(0.3); } for (const l of all) expect(l.reach).toBeLessThan(6); }
  }
});
it('has its people there room by room, the same ones every tick, and none of them once the street is gone', () => {
  const scene = {}, rooms = tenants(), off = folkIn(scene, 'the-well', rooms), all = [...guestsIn(scene)]; expect(all.length).toBe(rooms.filter((r) => r.length).length); expect(all.length).toBeGreaterThan(20);
  for (const g of all) { const now = g.now(0.1); expect(g.now(0.1)).toBe(now); expect(now.length).toBeGreaterThan(0); expect(now.length).toBeLessThan(9); expect(g.box.max.x - g.box.min.x + g.box.max.z - g.box.min.z).toBeLessThan(16); for (const a of now) expect(a.many).toBe(true); }
  expect(new Set(all.flatMap((g) => g.now(0).map((a) => a.who.id))).size).toBe(all.reduce((n, g) => n + g.now(0).length, 0)); off(); expect([...guestsIn(scene)]).toEqual([]);
});
