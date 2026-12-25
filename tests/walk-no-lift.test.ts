// Walking alone never lifts anybody onto what is higher than a step: along walls, round corners and between two posts, with the real body and no jump.
import { expect, it } from 'vitest';
import { Physics } from '../src/core/physics';
import { Place, type Solid } from '../src/core/place';
import { dice } from '../src/look/stand/street';
import { M } from '../src/metrics';
import { CodePad } from '../src/move/climb-bot';
import { Climber } from '../src/move/climber';

const box = (x: number, z: number, hx: number, hz: number, high: number, turn = 0): Solid => ({ tone: 'wall', x, y: high / 2, z, hx, hy: high / 2, hz, rot: { x: 0, y: Math.sin(turn / 2), z: 0, w: Math.cos(turn / 2) } });
const floor: Solid = { tone: 'wall', x: 0, y: -0.5, z: 0, hx: 12, hy: 0.5, hz: 12 };
/** posts so far apart, a long wall with its two ends, and a corner of two walls */
const yard = (high: number, gap: number): Solid[] => [floor, ...[0, 1, 2, 3].map((i) => box(-3 + i * (gap + 0.34), -2, 0.17, 0.17, high)), box(0, 1.5, 1.6, 0.25, high), box(3, -1, 0.3, 1.2, high), box(2.2, -2.4, 0.6, 0.3, high, 0.4), box(-3, 2, 0.5, 0.5, high, 0.8)];
async function walks(high: number, gap: number, seed: number, secs: number): Promise<{ up: number; at: string }> {
  const from = { x: 0, y: 0.05, z: 0 }, place = new Place(await Physics.create(), { solids: yard(high, gap), anchors: [], updrafts: [], labels: [], spawn: from }); place.phys.step(); place.phys.refreshQueries();
  const h = new Climber(place, from, 0), pad = new CodePad(), look = { yaw: 0, pitch: 0 }, r = dice(seed); let up = 0, at = '', to = { x: 0, z: -1 }, till = 0;
  for (let t = 0; t < secs; t += M.tick) {
    pad.now += M.tick; if (t >= till) { till = t + 0.5 + r() * 0.9; to = { x: (r() - 0.5) * 9, z: (r() - 0.5) * 7 }; }
    const dx = to.x - h.pos.x, dz = to.z - h.pos.z, d = Math.hypot(dx, dz) || 1; if (d < 0.2) till = t; look.yaw = Math.atan2(-dx, -dz); pad.world(dx / d, dz / d, look); h.tick(pad, look); place.phys.step();
    if (h.pos.y > 0.15 && up <= 0.15) at = `${h.pos.x.toFixed(2)} ${h.pos.z.toFixed(2)} ${h.st}`; up = Math.max(up, h.pos.y);
  }
  return { up, at };
}
it('up no low wall, no corner and no gap', async () => {
  const wrong: string[] = []; for (const high of [0.72, 0.9, 1.1, 1.5, 2]) for (const gap of [0.4, 0.52, 0.56, 0.6, 0.64]) for (const seed of [1, 2]) { const { up, at } = await walks(high, gap, seed, 25); if (up > 0.15) wrong.push(`${high} m high, ${gap} m apart: up to ${up.toFixed(2)} from ${at}`); }
  expect(wrong).toEqual([]);
}, 100_000);
