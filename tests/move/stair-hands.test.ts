// Whoever runs down a stair walks: his feet leave it for up to 0.2 s, and he ran up the wall beside him, or his hands took the end of a stone that looks out of it.
// (On the way down from the Foundry he hung by one for 77 s, 26 December 2026.) After a jump he still does both.
import { expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';

const tone = 'wall' as const, STEPS = 6, LONG = 2.5, DOWN = 0.5, y = (i: number): number => -i * DOWN;
/** broad steps down along -x between two walls, and at the head of each the end of a stone, 3 cm of it, so high over the step */
const stair = (over: number): Solid[] => [
  { tone, x: 1.5, y: -0.5, z: 0, hx: 1.5, hy: 0.5, hz: 0.6 }, ...[-1, 1].map((s) => ({ tone, x: -STEPS * LONG / 2, y: 0, z: 0.8 * s, hx: STEPS * LONG, hy: 9, hz: 0.2 })),
  ...Array.from({ length: STEPS }, (_, i) => ({ tone, x: -(i + 0.5) * LONG, y: y(i + 1) - 0.5, z: 0, hx: LONG / 2, hy: 0.5, hz: 0.6 })), ...Array.from({ length: STEPS }, (_, i) => ({ tone, x: -i * LONG - 1, y: y(i + 1) + over - 0.3, z: 0.67, hx: 0.8, hy: 0.3, hz: 0.1 })),
];
async function down(over: number, lean: number, jumps: boolean): Promise<string> {
  const from = { x: 1.5, y: 0.03, z: 0.2 }, place = new Place(await Physics.create(), { solids: stair(over), anchors: [], updrafts: [], labels: [], spawn: from }), hero = new Climber(place, from, 0), pad = new CodePad(), look = { yaw: Math.PI / 2, pitch: 0 }; hero.roams = true; place.phys.step(); place.phys.refreshQueries();
  for (let t = 0; t < 8; t += M.tick) {
    pad.now += M.tick; const go = t > 0.3; pad.world(go ? -Math.cos(lean) : 0, go ? Math.sin(lean) : 0, look); if (jumps && hero.pos.x < 0.4 && hero.grounded) pad.press('jump'); else pad.release('jump');
    hero.tick(pad, look); place.phys.step(); if (hero.st !== 'move') return `${hero.st} at ${hero.pos.x.toFixed(2)}, ${hero.pos.y.toFixed(2)}`; if (hero.pos.x < -(STEPS - 1) * LONG - 1) return 'down';
  }
  return `stands at ${hero.pos.x.toFixed(2)}, ${hero.pos.y.toFixed(2)}`;
}
const tries = async (jumps: boolean): Promise<string[]> => { const all: string[] = []; for (const over of [1.8, 1.95, 2.1, 2.25]) for (let lean = 0.1; lean < 0.8; lean += 0.05) all.push(await down(over, lean, jumps)); return all; };
it('running down along the wall he comes down, up no wall and hanging by nothing', async () => { expect((await tries(false)).filter((s) => s !== 'down')).toEqual([]); }, 60_000);
it('after a jump he still takes a wall or an edge that he reaches', async () => { expect((await tries(true)).filter((s) => /^(hang|mantle|wallrun)/.test(s)).length).toBeGreaterThan(20); }, 60_000);
