// Mission 2's own places without a picture: everybody stands on a floor, and one can walk from the station's door to the gap in the footbridge and jump on to the train.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import quest from '../../story/quests/m2.json';
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { Carrier } from '../../src/kit/carry';
import { KitPad } from '../../src/kit/pad';
import { M2 } from '../../src/one/m2';
import { BRIDGE, GAP, nine, ROOF, roofUnder, station, TRACK, TRAIN, wall } from '../../src/one/m2/places';
import { noCanvas } from './no-canvas';

vi.mock('../../src/look/catalogue/luggage', async (real) => ({ ...await real<object>(), layLuggage: async () => ({ mesh: new (await import('three/webgpu')).Object3D(), ties: [], triangles: 0 }) }));
vi.mock('../../src/look/catalogue/market-props', async () => { const { PROPS } = await vi.importActual<typeof import('../../src/look/catalogue/catalogue')>('../../src/look/catalogue/catalogue'), { Object3D } = await import('three/webgpu'); return { marketProps: async (all: { name: keyof typeof PROPS; at: number[]; turn: number; small?: boolean }[]) => ({ mesh: new Object3D(), triangles: 0, solids: all.filter((q) => !q.small).map(({ name, at, turn }) => { const [w, h, d] = PROPS[name].size; return { x: at[0], y: at[1] + h / 2, z: at[2], hx: w / 2, hy: h / 2, hz: d / 2, yaw: turn * Math.PI / 180 }; }) }) }; });
vi.mock('../../src/look/catalogue/station', async (real) => ({ ...await real<object>(), openStation: async () => { const { Object3D } = await import('three/webgpu'); return { put() {}, mesh: () => new Object3D() }; } }));
vi.mock('../../src/look/catalogue/roofs', () => ({ openRoofs: async () => { const { Object3D } = await import('three/webgpu'); return { put() {}, mesh: () => new Object3D() }; } }));
vi.mock('../../src/one/m2/station-dress', async (real) => { const { Object3D } = await import('three/webgpu'); return { ...await real<object>(), torn: async () => new Object3D(), steams: () => ({ mesh: new Object3D(), tick() {} }) }; });
vi.mock('../../src/one/stills', async () => { const { Object3D } = await import('three/webgpu'); return { stillPeople: async () => ({ group: new Object3D(), triangles: 0, stop() {} }) }; });
vi.mock('../../src/one/m2/prints', () => ({ signs: async () => [] }));
const DRIFT = { gone: 0, speed: 0, to: 0 };
async function stands(build: typeof wall, at: string): Promise<{ hero: Carrier; phys: Physics; marks: Readonly<Record<string, { at: Vec; facing: number }>> }> {
  const p = await build(DRIFT), phys = await Physics.create(), m = p.marks[at], place = new Place(phys, { solids: p.ground.solids, anchors: p.ground.anchors ?? [], updrafts: [], labels: [], spawn: { ...m.at } });
  return { hero: new Carrier(place, { ...m.at }, m.facing, p.ground.catches), phys, marks: p.marks };
}
/** walks to these, one after the other; false: he has not come to one of them in twelve seconds */
function walks(hero: Carrier, phys: Physics, to: readonly (readonly [number, number])[]): boolean {
  const pad = new KitPad(), look = { yaw: 0, pitch: 0 };
  return to.every(([x, z]) => { for (let i = 0; i < 720; i++) { const d = Math.hypot(x - hero.pos.x, z - hero.pos.z); if (d < 0.4) return true; pad.world((x - hero.pos.x) / d, (z - hero.pos.z) / d, look); hero.tick(pad, look); phys.step(); } return false; });
}

describe('mission 2', () => {
  beforeAll(noCanvas);
  it('ends the steps of its story in their order', () => { expect(M2.flatMap((b) => ('step' in b ? [b.step] : []))).toEqual(quest.steps.map((s) => s.id)); });
  it('has a floor under everybody', async () => {
    for (const [build, first] of [[wall, 'foot'], [station, 'start'], [nine, 'start']] as const) {
      const { phys, marks } = await stands(build, first); phys.step();
      for (const [name, { at }] of Object.entries(marks)) { const hit = phys.cast(at.x, at.y + 0.6, at.z, 0, -1, 0, 1.2); expect(hit && hit.t, name).toBeCloseTo(0.65, 1); }
    }
  });
  it('lets him walk from the door to the tea table, up on the bridge and through its rail', async () => {
    const { hero, phys } = await stands(station, 'start');
    expect(walks(hero, phys, [[5, 8.8], [-7.6, 9.4], [-8.2, 5]])).toBe(true); expect(walks(hero, phys, [[-5, 5], [-4.6, 2.6], [5.6, 2.6], [5.7, 0], [5.4, -2]])).toBe(true);
    expect(hero.pos.y).toBeGreaterThan(BRIDGE - 0.1); walks(hero, phys, [[GAP + 1.5, TRACK]]); expect(hero.pos.x).toBeGreaterThan(GAP); expect(hero.pos.y).toBeLessThan(BRIDGE);
  });
  it('has a roof under the gap for some seconds of every round, and lower than the bridge', () => {
    let on = 0; for (let t = 0; t < TRAIN.every; t += 0.05) if (roofUnder(t, GAP + 0.6, 0.8)) on += 0.05;
    expect(on).toBeGreaterThan(6); expect(on).toBeLessThan(TRAIN.every - 2); expect(ROOF).toBeLessThan(BRIDGE - 0.2);
  });
});
