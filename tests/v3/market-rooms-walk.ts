// Only visual detail changes with tier. Test the same capsule, district cuts,
// room solids and route in both. The loaded city's solids are in city metres.
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { cellsNear } from '../../src/core/space';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import { bodiesOf } from '../../src/zone/city/bodies';
import { overlap } from '../../src/zone/city/cut';
import { ROOMS } from '../../src/zone/city/cuts-now';
import { withRooms } from '../../src/zone/city/district';
import type { Land } from '../../src/zone/city/land';
import type { Shapes } from '../../src/zone/city/shapes';

export interface Threshold { foot: readonly [number, number, number]; turn: number }

// The repair counter occupies the right side. At the other two houses a
// 20 cm street plinth lies just left of centre before the face of the house.
export function approach(id: string): number {
  switch (id) {
    case 'well -52.758 0': return -.74;
    case 'well -26.001 0':
    case 'well 163.132 0': return .5;
    default: return 0;
  }
}

export async function districtSolids(area: string, shapes: Shapes, phone: boolean): Promise<Solid[]> {
  const d = shapes({ phone }), at = d.at ?? { x: 0, y: 0, z: 0 };
  const bodies = (await bodiesOf(area)).map(b => ({ ...b, x: b.x - at.x, y: b.y - at.y, z: b.z - at.z }));
  const ground = { solids: [...d.ground.solids, ...bodies] };
  return withRooms({ at, ground, solids: d.solids }, ROOMS.filter(q => q.group === area))
    .ground.solids.map(b => ({ ...b, x: b.x + at.x, y: b.y + at.y, z: b.z + at.z }));
}

export async function enter(all: readonly Solid[], { foot: [x, y, z], turn }: Threshold, offset = 0, land?: Land) {
  const yaw = turn * Math.PI / 180, c = Math.cos(yaw), s = Math.sin(yaw);
  const spawn = { x: x + s * 1.3 + c * offset, y: y + .06, z: z + c * 1.3 - s * offset };
  const solids = all.filter(b => Math.hypot(b.x - x, b.z - z) < 8 + Math.hypot(b.hx, b.hz)
    && Math.abs(b.y - y) < b.hy + 5 && !b.hollow);
  const place = new Place(await Physics.create(), { solids, anchors: [], updrafts: [], labels: [], spawn });
  // The hoist yard is on the city's rock. The paving above it has no box.
  if (land) for (const cell of cellsNear(x, y, z, 6)) {
    const tris = land.get(cell);
    if (tris) place.phys.addStatic([], tris);
  }
  place.phys.step(); place.phys.refreshQueries();
  const h = new Climber(place, spawn, 0), pad = new CodePad();
  let most = -Infinity, out = -Infinity, lift = 0, insideLift = 0, highAt = 0;
  for (const sign of [-1, 1]) {
    const look = { yaw: yaw + (sign < 0 ? 0 : Math.PI), pitch: 0 };
    for (let t = 0; t < 2.5; t += M.tick) {
      pad.now += M.tick; pad.world(sign * s, sign * c, look); h.tick(pad, look); place.phys.step();
      const across = (h.pos.x - x) * s + (h.pos.z - z) * c;
      if (Math.abs(h.pos.y - y) > lift) { lift = Math.abs(h.pos.y - y); highAt = across; }
      if (across < -.35) insideLift = Math.max(insideLift, Math.abs(h.pos.y - y));
      if (sign < 0) most = Math.max(most, -across);
      else out = Math.max(out, across);
      if (sign < 0 ? most > 1.7 : out > 1.1) break;
    }
  }
  if (process.env.MARKET_TRACE && (most < .8 || lift > .15 || out < 1)) {
    const line = { x: x + c * offset, y: y + .8, z: z - s * offset, hx: .35, hy: 1, hz: 1.7,
      rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } };
    console.log('door', x.toFixed(2), y, z.toFixed(2), 'offset', offset, 'highAt', highAt.toFixed(2));
    for (const b of solids.filter(b => overlap(b, line))) {
      const side = (b.x - x) * c - (b.z - z) * s, along = (b.x - x) * s + (b.z - z) * c;
      console.log(b.inside ? 'inside' : 'street', [side, along, b.y + b.hy - y, b.hx, b.hy, b.hz].map(x => x.toFixed(2)).join(' '));
    }
  }
  place.phys.world.free();
  return { most, out, lift, insideLift };
}
