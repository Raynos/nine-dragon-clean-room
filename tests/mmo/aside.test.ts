// The mark over the goal gives way to a caption, and only to one that is open.
import { expect, it } from 'vitest';
import { aside } from '../../src/mmo/hud/aside';

// an upright phone, 390 x 844, with the caption where it was measured
const box = { left: 40, right: 350, top: 317, bottom: 376 }, mid = { x: 195, y: 435 }, room = { left: 26, right: 364, top: 83, bottom: 789 };
const free = (p: { x: number; y: number }): boolean => p.x + 20 <= box.left || p.x - 20 >= box.right || p.y + 26 <= box.top || p.y - 26 >= box.bottom;

it('leaves a mark alone while nobody speaks, and one that is not in the box', () => {
  expect(aside(200, 350, null, mid, room)).toEqual({ x: 200, y: 350, way: 0 });
  expect(aside(200, 500, box, mid, room)).toEqual({ x: 200, y: 500, way: 0 });
});
it('goes to the nearer edge, on the line from the middle of the picture', () => {
  const low = aside(200, 370, box, mid, room), high = aside(200, 312, box, mid, room);
  expect(low.way).toBe(-1); expect(low.y).toBeCloseTo(406); expect(high.way).toBe(1); expect(high.y).toBeCloseTo(287);
  for (const p of [low, high]) expect((p.x - mid.x) / (p.y - mid.y)).toBeCloseTo(p === low ? 5 / -65 : 5 / -123);
});
it('is out of the box from everywhere in it, and in the picture', () => {
  for (let x = 26; x <= 364; x += 13) for (let y = 290; y <= 402; y += 7) { const p = aside(x, y, box, mid, room); expect(free(p), `${x} ${y}`).toBe(true); expect(p.x > 20 && p.x < 370 && p.y > 80, `${x} ${y}`).toBe(true); }
});
it('does not jump to and fro over the middle of the box', () => {
  expect(aside(195, 344, box, mid, room, 1).way).toBe(1); expect(aside(195, 344, box, mid, room, -1).way).toBe(-1);
  expect(aside(195, 310, box, mid, room, -1).way).toBe(1);
});
it('goes outwards where the caption stands over the middle itself, and stays in the picture where there is no room outside', () => {
  const over = { left: 40, right: 350, top: 400, bottom: 470 }; expect(aside(195, 420, over, mid, room).way).toBe(1);
  const low = { left: 16, right: 374, top: 700, bottom: 780 }; expect(aside(195, 770, low, mid, room)).toMatchObject({ way: -1, y: 670 });
});
