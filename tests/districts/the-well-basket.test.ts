// The race with the dinner basket in The Well, run by the real body among all that is solid there: the iron takes him up, and he can be first everywhere.
import * as THREE from 'three/webgpu';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { Rides } from '../../src/core/rides';
import { chase } from '../../src/districts/the-well/basket';
import { hoist } from '../../src/districts/the-well/hoist';
import { hooks } from '../../src/districts/the-well/hooks';
import { load } from '../../src/districts/the-well/look';
import { AT, RAD, TERRACE, on } from '../../src/districts/the-well/where';
import well from '../../src/districts/the-well/well.json';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import { anchorOf } from '../../src/zone/hooks';
let all: Solid[] = [];
beforeAll(async () => {
  const city: Solid[] = (well.boxes as unknown as number[][]).map(([x, y, z, l, h, w, deg]) => ({ tone: 'wall', x: x!, y: y!, z: z!, hx: l! / 2, hy: h! / 2, hz: w! / 2, rot: { x: 0, y: Math.sin((deg! * RAD) / 2), z: 0, w: Math.cos((deg! * RAD) / 2) } }) as Solid);
  all = [...city, ...((await load({ phone: false } as never)).ground!.solids as Solid[])].map((s) => ({ ...s, x: s.x + AT.x, y: s.y + AT.y, z: s.z + AT.z }));
}, 90_000);
const w = (deg: number, r: number, y = 0.05) => { const [x, h, z] = on(deg, r, y); return { x: AT.x + x, y: AT.y + h, z: AT.z + z }; };
/** by the stick from place to place; `up`: he throws the hook at the iron first */
async function runs(way: readonly (readonly [deg: number, r: number, jump?: 'jump'])[], speed = 1): Promise<{ at: number[]; y: number[]; stuck: number | null }> {
  const iron = anchorOf(hooks[0]!, 'the-well'), place = new Place(await Physics.create(), { solids: all, anchors: [iron], updrafts: [], labels: [], spawn: chase.start }), rides = new Rides(place.phys, []), extra = hoist(new THREE.Group()).begin({ fight: { phys: place.phys }, rides, sound() {} } as unknown as Game); place.phys.step(); place.phys.refreshQueries();
  const pad = new CodePad(), him = new Climber(place, { ...chase.start }, 0), look = { yaw: 0, pitch: 0 }, at: number[] = [], y: number[] = []; let time = 0;
  const step = (x = 0, z = 0): void => { pad.now += M.tick; if (x || z) look.yaw = Math.atan2(x, z) + Math.PI; pad.world(x, z, look); him.tick(pad, look); rides.tick(him); extra.tick?.(M.tick); place.phys.step(); time += M.tick; };
  for (const [deg, r, does] of way) {
    const q = w(deg, r); if (does) pad.press(does); let t = 0, d = 9;
    for (; t < 7; t += M.tick) { const x = q.x - him.pos.x, z = q.z - him.pos.z; d = Math.hypot(x, z); if (d < 0.6) break; if (t > 0.2) pad.release('jump'); step((x / d) * speed, (z / d) * speed); }
    if (d >= 0.6) return { at, y, stuck: deg };
    if (deg === -13) { look.yaw = Math.atan2(iron.x - him.pos.x, iron.z - him.pos.z) + Math.PI; pad.press('grapple'); for (let s = 0; s < 1.6 && him.pos.y < AT.y + TERRACE.y - 0.2; s += M.tick) step(); pad.release('grapple'); }
    at.push(time); y.push(him.pos.y - AT.y);
  }
  return { at, y, stuck: null };
}
describe('the race with the basket in The Well', () => {
  it('is on the terrace by the iron, and at the repair shop, well before the basket', async () => {
    const good = await runs([[-10.5, 37.5], [-13, 37], [-24, 36.6], [-31, 34.6], [-41, 36.6], [-45.5, 36.6, 'jump'], [-52.75, 36.6]]);
    expect(good.stuck).toBe(null); expect(good.y[3]).toBeCloseTo(TERRACE.y + 0.05, 1); expect(good.y.at(-1)).toBeLessThan(0.3);
    // (from the start on he is as fast as the one who has no eye for anything else: the basket for bronze is 5 s at the terrace)
    expect(good.at[3]).toBeLessThan(3.5); expect(good.at.at(-1)).toBeLessThan(7);
  }, 30_000);
});
