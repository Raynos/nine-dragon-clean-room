import { expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { Shape } from '../../src/look/parts/shape';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import { besides } from '../../src/zone/rooms/open/near';
import { FRONT, WALL, drawRoom, finished, type Made } from '../../src/zone/rooms/open/room';
import { assembleRooms, type RoomSite } from '../../src/zone/rooms/open/sites';

const shell = {
  id: 'back-lane', owner: 'west-market', area: 'porters-row', purpose: 'fight', foot: [0, 0, 0], turn: 0,
  hole: { wide: 1.6, high: 2.4 }, wide: 4, deep: 4, high: 3,
} as const;
const clear = (site: RoomSite): Made => finished({ ...site, kind: 'home', seed: 211 }, {
  taste: 'old', finish: 0, front: 'open', cloth: [.2, .1, .1], pieces: [], stands: [], uses: [], steams: [],
  lamps: [{ at: [0, 2.65, -2.2], is: 'shade', colour: [1, .68, .3], power: 22, reach: 5 }],
});

it('leaves normal homes closed at the rear, with a solid lintel and a walkable front slab', async () => {
  const room = assembleRooms(shell.area, [{ ...shell, make: clear }])[0]!;
  const rear = -FRONT - shell.deep - WALL;
  for (const boxes of [room.made.solids, room.made.shade]) {
    const at = (x: number, y: number, z: number): boolean => boxes.some(b => Math.abs(b.at[0] - x) < b.half[0] && Math.abs(b.at[1] - y) < b.half[1] && Math.abs(b.at[2] - z) < b.half[2]);
    expect(at(0, 1, -.1)).toBe(false);
    expect(at(0, 2.5, -.1)).toBe(true);
    expect(at(.9, 1, -.1)).toBe(true);
    expect(at(0, 1, rear + WALL / 2)).toBe(true);
  }
  // The street stops at the outer face. The actual room must support him.
  const road: Solid = { tone: 'wall', x: 0, y: -.3, z: 2, hx: 3, hy: .3, hz: 2 };
  const spawn = { x: 0, y: .06, z: 1.2 };
  const place = new Place(await Physics.create(), { solids: [road, ...room.solids], anchors: [], updrafts: [], labels: [], spawn });
  place.phys.step(); place.phys.refreshQueries();
  const h = new Climber(place, spawn, 0), pad = new CodePad();
  for (const dir of [-1, 1]) {
    const look = { yaw: dir < 0 ? 0 : Math.PI, pitch: 0 };
    for (let t = 0; t < 2; t += M.tick) {
      pad.now += M.tick; pad.world(0, dir, look); h.tick(pad, look); place.phys.step();
      expect(Math.abs(h.pos.y)).toBeLessThan(.12);
      if (dir > 0 && h.pos.z > .8) break;
    }
    if (dir < 0) {
      expect(h.pos.z).toBeGreaterThan(rear + WALL);
      expect(h.pos.z).toBeLessThan(rear + WALL + .5);
    } else expect(h.pos.z).toBeGreaterThan(.8);
  }
});

it('invokes a custom drawing once in the same local frame without forcing props, keeper or counter', () => {
  for (const phone of [false, true]) {
    const shape = new Shape(), near = new Shape(), called: boolean[] = [];
    const record = {
      ...shell, turn: 90, foot: [12, 15, 18] as const, make: clear,
      draw(own: Shape, made: Made, plain: boolean, small?: Shape) {
        called.push(plain);
        drawRoom(own, made, plain, small);
        besides(own, small!).box([-1, .85, -4.18], [1, .93, -4.1], { scan: 'plain', tint: [.3, .1, .1] });
      },
    };
    const room = assembleRooms(shell.area, [record], [10, 15, 12])[0]!;
    expect(room.inside).toBeUndefined();
    expect(room.people).toEqual([]);
    room.draw(shape, phone, near);
    expect(called).toEqual([phone]);
    const p = near.build().attributes.position!;
    expect(Array.from({ length: p.count }, (_, i) => p.getX(i)).some(x => Math.abs(x + 2.18) < .001)).toBe(true);
    expect(shape.lamps).toHaveLength(1);
    expect(shape.lamps[0]!.at[2]).toBeCloseTo(6);
  }
});
