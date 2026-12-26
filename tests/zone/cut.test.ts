// Rooms cut out of the city's full blocks (src/zone/city/cut.ts)
import { describe, expect, it } from 'vitest';
import { Physics, turn, type BoxCol } from '../../src/core/physics';
import { boxesByCell } from '../../src/core/space';
import { joinMesh } from '../../src/page/cells';
import { showsFar } from '../../src/far/far';
import { cutRooms, opened, overlap, roomOf, shut, type Room } from '../../src/zone/city/cut';

const block = (more: Partial<BoxCol> = {}): BoxCol => ({ x: 10, y: 5, z: 10, hx: 4, hy: 5, hz: 4, ...more });
const room = (box: Room['box'], id = 'a', group = 'g'): Room => ({ id, group, box });
const size = (l: readonly BoxCol[]): number => l.reduce((n, b) => n + 8 * b.hx * b.hy * b.hz, 0);
const has = (b: BoxCol, x: number, y: number, z: number): boolean => overlap(b, { x, y, z, hx: 0.03, hy: 0.03, hz: 0.03 });
/** a shop in the block's side to +z: 4 m wide, 3 m high, 3 m deep */
const SHOP = { x: 10, y: 1.5, z: 13, hx: 2, hy: 1.5, hz: 1.5 };

describe('a room in a block', () => {
  it('takes out what lies in it and nothing else', () => {
    const all = [block()], told = cutRooms(all, [room(SHOP)]), open = opened(all); expect(told.left).toEqual([]);
    expect(size(open)).toBeCloseTo(8 * 10 * 8 - 4 * 3 * 2.5, 6); expect(open.some((b) => has(b, 10, 1, 13))).toBe(false);
    for (const [x, y, z] of [[7, 1, 13], [13, 1, 13], [10, 4, 13], [10, 1, 10]] as const) expect(open.filter((b) => has(b, x, y, z)).length).toBeGreaterThan(0);
  });
  it('does the same in a block that is turned, whichever of its sides the room is in', () => {
    for (const deg of [0, 37, 90, 163, 270]) for (const side of [0, 90, 180, 270]) {
      const a = (deg * Math.PI) / 180, s = a + (side * Math.PI) / 180, all = [block({ rot: turn('y', a) })], told = cutRooms(all, [room({ ...SHOP, x: 10 + 3 * Math.sin(s), z: 10 + 3 * Math.cos(s), rot: turn('y', s) })]);
      expect(told.left).toEqual([]); expect(size(opened(all))).toBeCloseTo(640 - 30, 5); expect(opened(all).some((b) => has(b, 10 + 3 * Math.sin(s), 1, 10 + 3 * Math.cos(s)))).toBe(false);
    }
  });
  it('goes through two houses one behind the other, and two rooms go into one house', () => {
    const two = [block({ hz: 2, z: 12 }), block({ hz: 2, z: 8 })]; cutRooms(two, [room({ ...SHOP, z: 11, hz: 3 })]); expect(size(opened(two))).toBeCloseTo(640 - 4 * 3 * 6, 5);
    const one = [block()]; cutRooms(one, [room({ ...SHOP, x: 8, hx: 1 }), room({ ...SHOP, x: 12, hx: 1 }, 'b')]); expect(size(opened(one))).toBeCloseTo(640 - 2 * 2 * 3 * 2.5, 5);
  });
  it('leaves the street under it whole, and what it doesn’t touch is the same thing as before', () => {
    const floor = block({ y: -0.1, hy: 0.1, hx: 40, hz: 40 }), far = block({ x: 60 }), all = [floor, far, block()]; cutRooms(all, [room(SHOP)]);
    expect(all[0]).toBe(floor); expect(all[1]).toBe(far); expect(floor.room).toBeUndefined(); expect(far.room).toBeUndefined();
  });
  it('cuts a leaning rail across, and says no to a leaning block, a stone, one askew and a second group', () => {
    const rail = block({ x: 10, y: 1.5, z: 13, hx: 5, hy: 0.04, hz: 0.04, rot: turn('z', 0.2) }), all = [rail]; expect(cutRooms(all, [room(SHOP)]).left).toEqual([]); expect(opened(all)).toHaveLength(2); expect(opened(all).some((b) => has(b, 10, 1.5, 13))).toBe(false);
    const why = (b: BoxCol): (string | undefined)[] => { const l = [b]; return cutRooms(l, [room(SHOP)]).left.map((q) => q.why); };
    expect(why(block({ rot: turn('x', 0.1) }))).toEqual(['leans']); expect(why(block({ rot: turn('y', 0.2) }))).toEqual(['askew']); expect(why(block({ hull: [] }))).toEqual(['shaped']);
    expect(cutRooms([block()], [room({ ...SHOP, x: 8, hx: 1 }), room({ ...SHOP, x: 12, hx: 1 }, 'b', 'other')]).left.map((q) => [q.room, q.why])).toEqual([['b', 'shared']]);
  });
});
describe('until the room stands', () => {
  it('the house is as whole as ever for whoever bumps into it, and then it is open, in one moment', async () => {
    const all = [block()]; cutRooms(all, [room(SHOP)]); expect(shut(all)).toHaveLength(1); const phys = await Physics.create(); phys.addCell('0,0,0', { boxes: all }); phys.refreshQueries();
    const z = (): number => { const h = phys.cast(10, 1, 20, 0, 0, -1, 15); return h ? 20 - h.t : NaN; };
    expect(z()).toBeCloseTo(14, 3); phys.openRoom(roomOf('g'), true); phys.refreshQueries(); expect(z()).toBeCloseTo(11.5, 3); phys.openRoom(roomOf('g'), false); phys.refreshQueries(); expect(z()).toBeCloseTo(14, 3);
    // (and a cell that comes in later comes as it is by then)
    phys.openRoom(roomOf('g'), true); phys.addCell('1,0,0', { boxes: all.map((b) => ({ ...b, x: b.x + 64 })) }); phys.refreshQueries(); const h = phys.cast(74, 1, 20, 0, 0, -1, 15); expect(20 - h!.t).toBeCloseTo(11.5, 3); expect(all.filter((b) => phys.absent(b))).toEqual([all[0]]);
  });
  it('a cell that comes in over many steps, after they have opened, has no uncut wall left before any of them', async () => {
    const all = [0, 40, 80].map((x) => ({ ...block({ x: 10 + x }), of: 'house' })), phys = await Physics.create(); cutRooms(all, [0, 40, 80].map((x, i) => room({ ...SHOP, x: SHOP.x + x }, `r${i}`)));
    const z = (x: number): number => { const h = phys.cast(10 + x, 1, 20, 0, 0, -1, 15); return h ? 20 - h.t : NaN; }, cuts = [0, 40, 80].map(() => 11.5);
    phys.openRoom(roomOf('g'), true); for (const _ of phys.addingCell('0,0,0', { boxes: all }, 1)) phys.step(); phys.step(); phys.refreshQueries(); [0, 40, 80].forEach((x, i) => { expect(z(x), `opening ${i}`).toBeCloseTo(cuts[i]!, 3); });
    phys.openRoom(roomOf('g'), false); phys.step(); phys.refreshQueries(); for (const x of [0, 40, 80]) expect(z(x)).toBeCloseTo(14, 3);
  });
  it('from afar only whole blocks are drawn', () => { const all = [block()]; cutRooms(all, [room(SHOP)]); expect(all.filter(showsFar)).toEqual([all[0]]); });
  it('the windows on its walls stay where they were', () => {
    const paint = { as: 64, tint: 3, pitch: 2 }, look = (l: BoxCol[]): Set<string> => { const m = joinMesh(l as never, undefined, [0, 0, 0]), out = new Set<string>(); for (let i = 0; i < m.pos.length; i += 3) if (m.nrm[(i / 3) * 4 + 2] === 127 && m.pos[i + 1] === 10) out.add(`${m.pos[i]} ${m.paint![i + 1]} ${m.paint![i + 2]}`); return out; };
    const all = [{ ...block(), paint } as BoxCol], was = look([all[0]!]); cutRooms(all, [room(SHOP)]); expect(look(opened(all))).toEqual(was);
    const m = joinMesh(opened(all) as never, undefined, [0, 0, 0]), seen = new Set<string>(); for (let i = 0; i < m.pos.length; i += 3) if (m.nrm[(i / 3) * 4 + 2] === 127 && m.pos[i + 2] === 14) seen.add(`${m.pos[i]} ${m.paint![i + 1]}`); expect([...seen].sort()).toEqual(['12 3', '14 4', '6 0', '8 1']);
  });
  it('a house across a border of two cells is counted in each as its whole part there', () => {
    const all = [block({ x: 0, hx: 10 })]; cutRooms(all, [room({ ...SHOP, x: 5 })]); for (const list of boxesByCell(all).values()) { const whole = list.find((b) => !b.since)!; for (const p of list.filter((b) => b.since)) { expect(p.was!.x).toBeCloseTo(whole.x, 6); expect(p.was!.hx).toBeCloseTo(whole.hx, 6); } }
  });
});
