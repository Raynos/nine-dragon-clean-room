// Two steps whose edge lies exactly on a line of the route finder's grid, far from 0. A ray down that line falls between them, and
// the stair was cut in two there.
import { expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { feel } from '../../src/ground/feel';
import { FlatNav } from '../../src/ground/flat-nav';

/** how high somebody gets on a stair of nine steps with an edge at z 5, the grid's own line */
async function climbs(at: number, old = false): Promise<number> {
  const phys = await Physics.create(), x = at + .95, boxes = [{ x, y: 199.9, z: at + 9, hx: 1, hy: .1, hz: 1.2 }, { x, y: 201.7, z: at + 2.85, hx: 1, hy: .1, hz: .75 }];
  for (let i = 0; i < 9; i++) { const a = at + 7.8 - 4.2 * i / 9, b = at + 7.8 - 4.2 * (i + 1) / 9; boxes.push({ x, y: 200 + (i + 1) * .2 - .1, z: (a + b) / 2, hx: .75, hy: .1, hz: (a - b) / 2 }); }
  // (the rule as it was: only the same floor on both sides was a seam)
  if (old) phys.below = (px, y, z, max) => { const h = phys.cast(px, y, z, 0, -1, 0, max), a = phys.cast(px + .003, y, z + .002, 0, -1, 0, max); if (!a || (h && a.t > h.t - .01)) return h; const b = phys.cast(px - .003, y, z - .002, 0, -1, 0, max); return b && Math.abs(a.t - b.t) < .01 ? a : h; };
  phys.addStatic(boxes); phys.step(); phys.refreshQueries();
  const foot = { x, y: 200, z: at + 9 }, nav = new FlatNav(feel(phys, { min: { x: at - 2, y: 199, z: at }, max: { x: at + 4, y: 204, z: at + 12 } }, [foot], []));
  let top = 0; for (let z = 9; z > 2; z -= .25) for (let y = 200; y < 202; y += .2) { const n = nav.nearest({ x, y, z: at + z }, .3); if (n && nav.joined(foot, n)) top = Math.max(top, n.y - 200); }
  phys.world.free(); return top;
}
const PLACES = [-198, -14, 0, 130, 230];
it('a stair with a step edge on the grid is one way from bottom to top', async () => { for (const at of PLACES) expect(await climbs(at), `at ${at}`).toBeCloseTo(1.8, 2); });
it('and was cut in two there by the rule before', async () => { const got = await Promise.all(PLACES.map((at) => climbs(at, true))); expect(Math.min(...got), `${got}`).toBeLessThan(1.5); });
it('nobody is sent down through a floor because a stool stands on it', async () => {
  const phys = await Physics.create(), slab = (y: number) => ({ x: 0, y: y - .1, z: 0, hx: 5, hy: .1, hz: 5 });
  phys.addStatic([slab(200), slab(203.6), { x: 0, y: 203.975, z: 0, hx: .8, hy: .375, hz: .8 }, ...[-1, 1].flatMap((s) => [{ x: s * 1.6, y: 203.85, z: 0, hx: .3, hy: .25, hz: 2 }, { x: 0, y: 203.85, z: s * 1.6, hx: 2, hy: .25, hz: .3 }])]); phys.step(); phys.refreshQueries();
  const d = feel(phys, { min: { x: -6, y: 199, z: -6 }, max: { x: 6, y: 206, z: 6 } }, 'all', []); expect(d.y.some((y) => Math.abs(y - 204.35) < .01)).toBe(true);
  for (let i = 0; i < d.drops.length; i += 2) expect(d.y[d.drops[i]] > 203 && d.y[d.drops[i + 1]] < 202, `${d.y[d.drops[i]]} to ${d.y[d.drops[i + 1]]}`).toBe(false);
});
it('nor through a gap narrower than he is; a wide one is a way down', async () => {
  for (const [gap, ways] of [[.5, false], [2.6, true]] as const) {
    const phys = await Physics.create(), roof = (s: number) => ({ x: s * (gap / 2 + 2), y: 201.4, z: 0, hx: 2, hy: .2, hz: 4 });
    phys.addStatic([{ x: 0, y: 199.9, z: 0, hx: 6, hy: .1, hz: 5 }, { ...roof(-1), y: 201.8 }, roof(1)]); phys.step(); phys.refreshQueries();
    const d = feel(phys, { min: { x: -3, y: 199, z: -3 }, max: { x: 3, y: 206, z: 3 } }, 'all', []); expect(d.drops.length > 0 && [...d.drops].some((f, i) => i % 2 === 1 && d.y[f] < 201 && d.y[d.drops[i - 1]] > 201)).toBe(ways);
  }
});
it('beside a hole it is still an edge', async () => {
  const phys = await Physics.create(); phys.addStatic([{ x: -51, y: 9, z: 0, hx: 1, hy: 1, hz: 5 }]); phys.step(); phys.refreshQueries();
  expect(phys.below(-49.998, 12, 0, 20)).toBeNull();
});

it('a second lip in the stride still catches him even when the final ray sees a stair', async () => {
  // Two slabs at the same height with an intermediate seam. The upper
  // lip is not wide enough for a waypoint. The lower step is four m down.
  const phys = await Physics.create();
  try {
    phys.addStatic([
      { x: 1, y: 50.9, z: 0, hx: 1.17, hy: .1, hz: 3 },
      { x: -.81, y: 50.9, z: 0, hx: .211, hy: .1, hz: 3 },
      { x: -1.85, y: 46.9, z: 0, hx: .95, hy: .1, hz: 3 },
    ]);
    phys.step(); phys.refreshQueries();
    const q = feel(phys, { min: { x: -3, y: 46, z: -2 }, max: { x: 2, y: 54, z: 2 } }, 'all', []);
    expect(Array.from(q.y).some(h => h === 47)).toBe(true);
    expect(Array.from(q.y).some(h => h === 51)).toBe(true);
    for (let i = 0; i < q.drops.length; i += 2) expect(q.y[q.drops[i]] - q.y[q.drops[i + 1]]).toBeLessThan(3);
  } finally { phys.world.free(); }
});
