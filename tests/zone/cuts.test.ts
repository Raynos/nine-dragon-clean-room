// The rooms that are cut out of the city: the list that goes out with it (src/zone/city/cuts), what a district does with its own (withRooms), and which rooms are let in (cuts-bake.ts)
import { describe, expect, it } from 'vitest';
import type { Solid } from '../../src/core/place';
import { fit, joined, outside } from '../../src/zone/city/cuts-bake';
import { overlap, type Room } from '../../src/zone/city/cut';
import { roomOfRow, rowOf } from '../../src/zone/city/cuts';
import { withRooms } from '../../src/zone/city/district';

const wall = (more: Partial<Solid> = {}): Solid => ({ tone: 'wall', x: 0, y: 5, z: -4, hx: 4, hy: 5, hz: 4, ...more });
const room = (box: Partial<Room['box']> = {}, id = 'a', group = 'g'): Room => ({ id, group, box: { x: 0, y: 1.52, z: -2, hx: 1.5, hy: 1.5, hz: 2, ...box } });
const hole = { hole: { x: 0, wide: 2, high: 2.6 } };

describe('the list', () => {
  it('comes back as it was written, to a millimetre and a thousandth of a degree', () => { const a = 0.7, r = room({ rot: { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) } }), back = roomOfRow(rowOf(r)); expect(back.box.rot!.y).toBeCloseTo(r.box.rot!.y, 5); expect({ ...back.box, rot: 0 }).toEqual({ ...r.box, rot: 0 }); });
});
describe('a district with rooms', () => {
  it('is hollow in what it set in itself, wherever its own zero lies, and keeps what stands in the room', () => {
    const at = { x: 100, y: 200, z: -50 }, table = wall({ x: 0, y: 0.5, z: -2, hx: 0.3, hy: 0.4, hz: 0.3, inside: true }), look = { at, ground: { solids: [wall(), table] }, solids: [{ x: 0, y: 5, z: -4, hx: 4, hy: 5, hz: 4, yaw: 0 }] };
    const is = withRooms(look, [room({ x: 100, y: 201.52, z: -52 })]), here = { x: 0, y: 1.5, z: -2, hx: 0.1, hy: 0.1, hz: 0.1 }; expect(is.ground.solids).toContain(table); expect(is.ground.solids.filter((b) => b !== table).some((b) => overlap(b, here))).toBe(false); expect(is.solids.some((b) => overlap(b, here))).toBe(false); expect(is.solids.length).toBeGreaterThan(1); expect(withRooms(look, [])).toBe(look);
  });
});
describe('which rooms are let in', () => {
  it('a room gives way in height, depth or width, as little as it can, and keeps its foot and its front', () => {
    const low = fit(hole, room({ hy: 1.6, y: 1.62 }), (r) => r.box.y + r.box.hy <= 3)!; expect(low.less).toEqual([0.3, 0, 0]); expect(low.room.box.y - low.room.box.hy).toBeCloseTo(0.02, 6);
    const short = fit(hole, room(), (r) => r.box.z - r.box.hz >= -3.3)!; expect(short.less).toEqual([0, 0.8, 0]); expect(short.room.box.z + short.room.box.hz).toBeCloseTo(0, 6);
    expect(fit(hole, room(), (r) => r.box.hx < 1)).toBeNull(); expect(fit(hole, room(), () => true)!.less).toEqual([0, 0, 0]);
  });
  it('rooms that share a block open together', () => { const now = joined([wall()], [room({ x: -2 }, 'a', 'one'), room({ x: 2 }, 'b', 'two'), room({ x: 60 }, 'c', 'three')]); expect(now[0]!.group).toBe(now[1]!.group); expect(now[2]!.group).toBe('three'); });
  it('knows how far a point lies outside', () => { expect(outside(room(), { x: 0, y: 1, z: -2 }).side).toBeLessThan(0); expect(outside(room(), { x: 2.5, y: 1, z: -2 }).side).toBeCloseTo(1, 6); expect(outside(room(), { x: 0, y: 4, z: -2 }).up).toBeCloseTo(0.98, 6); });
});
