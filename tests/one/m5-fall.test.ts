// A fall in mission 5 costs a few seconds and not the step: off the bridge before the gate, and past the terrace in the glide.
import * as THREE from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import { Desk, pageFor } from './desk';

vi.mock('../../src/crowd/view', () => ({ CrowdView: class { group = new THREE.Group(); async make(): Promise<void> {} drew: unknown[] = []; draw(): void {} } }));
vi.mock('../../src/faces/worn', () => ({ Worn: { on: async () => null } }));

const opens = async (beat: string): Promise<Desk> => {
  pageFor('m5'); const { mission } = await import('../../src/one/m5-play'), d = new Desk(mission); d.run.begin(beat);
  expect(await d.until(() => d.run.phase === 'on', 5)).toBe(true); await d.until(() => false, 0.3); return d;
};
const lost = (d: Desk): number => d.events.filter((e) => e.type === 'lost').length;

it('puts him back on the bridge, on this side of the gate, and the step goes on', { timeout: 120_000 }, async () => {
  const d = await opens('gate'), { hero } = d.game!;
  for (const side of [-1, 1]) {
    // (a step on the bridge first, and then over the rail)
    hero.teleport({ x: 0, y: hero.pos.y, z: 4 }, Math.PI); await d.until(() => false, 0.5); hero.teleport({ x: side * 3.4, y: 0.4, z: -2 }, Math.PI);
    const from = d.t, fell = await d.until(() => hero.pos.y < -5, 3); expect(fell).toBe(true); expect(await d.until(() => hero.grounded && !hero.dead && hero.pos.y > -0.5, 6)).toBe(true);
    if (process.env.TELL) console.log(`off the bridge, side ${side}: back after ${(d.t - from).toFixed(1)} s at ${hero.pos.x.toFixed(1)}, ${hero.pos.z.toFixed(1)}`);
    expect(d.t - from).toBeLessThan(5); expect(hero.pos.z).toBeGreaterThan(-11.5); expect(lost(d)).toBe(0); expect(d.run.beat.id).toBe('gate');
  }
  d.run.stop();
});
it('puts him on the ledge again when he comes down short of the terrace, or past it', { timeout: 120_000 }, async () => {
  const d = await opens('glide'), { hero } = d.game!;
  for (const [x, y, z] of [[13, 8, -110], [20, 6, -176]]) {
    hero.teleport({ x, y, z }, Math.PI); const from = d.t; await d.until(() => !hero.grounded, 1); const ledge = await d.until(() => hero.grounded && !hero.dead && hero.pos.y > 40, 12);
    if (process.env.TELL) console.log(`glide, down at ${x}, ${y}, ${z}: ${ledge ? 'on the ledge again' : 'not on the ledge'} after ${(d.t - from).toFixed(1)} s, at ${[hero.pos.x, hero.pos.y, hero.pos.z].map((v) => v.toFixed(1))}, beat ${d.run.beat.id}`);
    expect(ledge).toBe(true); expect(lost(d)).toBe(0); expect(d.run.beat.id).toBe('glide');
  }
  d.run.stop();
});
