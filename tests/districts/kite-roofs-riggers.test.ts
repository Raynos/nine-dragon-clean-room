// The riggers' climb on the tower's east wall (src/districts/kite-roofs/riggers.ts): from the rope store up four ropes and round to the dark side, by the
// stick and the jump alone; whoever lets go lies on the board below; and nobody walks off a side that has no rope.
import { describe, expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { BALCONY, BOARDS, riggersRims, riggersSolids, ROPES, ROUND } from '../../src/districts/kite-roofs/riggers';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';

/** the tower as measured, its two balconies beside the highest boards, and a floor far below */
const TOWER: Solid[] = [{ tone: 'wall', x: 157.1, y: 405, z: -184.3, hx: 5.1, hy: 52, hz: 13 }, { tone: 'floor', x: 163.5, y: 418.5, z: -193.5, hx: .95, hy: .1, hz: 2.5 }, { tone: 'floor', x: 163.5, y: 426.1, z: -193.5, hx: .95, hy: .1, hz: 2.5 }, { tone: 'floor', x: 165, y: 330, z: -185, hx: 40, hy: 1, hz: 40 }];
async function climb(x: number, y: number, z: number): Promise<Climber> {
  const place = new Place(await Physics.create(), { solids: [...TOWER, ...riggersSolids(), ...riggersRims()], anchors: [], updrafts: [], labels: [], spawn: { x, y, z } }); place.phys.step(); place.phys.refreshQueries();
  const h = new Climber(place, { x, y, z }, 0); h.roams = true; h.catches.grips('riggers', ROPES); place.phys.refreshQueries(); return h;
}
/** toward a point until `done`; says how long it took, or null */
function toward(h: Climber, x: number, z: number, secs: number, done: () => boolean, tap = false): number | null {
  const pad = new CodePad(); let look = { yaw: 0, pitch: 0 };
  for (let t = 0, n = 0; t < secs; t += M.tick, n++) { pad.now += M.tick; const dx = x - h.pos.x, dz = z - h.pos.z, d = Math.hypot(dx, dz); if (d > .1) { look = { yaw: Math.atan2(dx, dz) + Math.PI, pitch: 0 }; pad.world(dx / d, dz / d, look); } else pad.world(0, 0, look); if (tap && n % 40 === 10) pad.press('jump'); else if (n % 40 === 20) pad.release('jump'); h.tick(pad, look); h.place.phys.step(); if (done()) return t; if (h.dead) return null; }
  return null;
}
const say = (h: Climber): string => `${h.st} ${h.pos.x.toFixed(2)} ${h.pos.y.toFixed(2)} ${h.pos.z.toFixed(2)}`;

describe('the riggers\' climb', () => {
  it('goes from the store up every rope and round the corner to the dark side', async () => {
    const h = await climb(163.4, BOARDS[0].y + .1, -178.2);
    for (const [i, r] of ROPES.entries()) {
      const up = BOARDS[i + 1]!, near = r.z + r.nz * .5; toward(h, r.x, near, 6, () => Math.hypot(h.pos.x - r.x, h.pos.z - near) < .25);
      const t = toward(h, r.x, r.z - r.nz * 1.4, 24, () => h.grounded && h.pos.y > up.y - .1, true); expect(t, `rope ${i + 1}: ${say(h)}`).not.toBeNull();
    }
    for (const [x, z] of [[163.4, -188], [163.6, -194.5], [163.7, -198.6], [159.6, -198.6]] as const) expect(toward(h, x, z, 6, () => Math.hypot(h.pos.x - x, h.pos.z - z) < .4), `to ${x}, ${z}: ${say(h)}`).not.toBeNull();
    expect(h.pos.y).toBeCloseTo(BALCONY.y, 0);
  }, 60000);
  it('lets nobody fall farther than the board below', async () => { const h = await climb(163.4, BOARDS[0].y + .1, -178.2); for (const r of ROPES) expect(h.catches.badSlips(r), r.id).toEqual([]); });
  it('holds him on foot along every side without a rope', async () => {
    const wrong: string[] = [];
    for (const [n, b] of [...BOARDS, BALCONY, ...ROUND].entries()) for (let z = b.z0 + .5; z < b.z1 - .4; z += 1.2) { if (n === 0 && z > -178.5) continue; const x = (b.x0 + b.x1) / 2, h = await climb(x, b.y + .1, z); toward(h, n === 7 ? x : 172, n === 7 ? -206 : z, 1.6, () => false); if (h.pos.y < b.y - .4) wrong.push(`board ${n} at ${z.toFixed(1)}: ${say(h)}`); }
    expect(wrong).toEqual([]);
  }, 60000);
});
