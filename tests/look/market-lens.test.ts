// What hangs over the night market is known to the lens as it is drawn: in mission 1's fight a cloth stood right before it, and a lantern exactly over hero and sergeant (23 December).
import { expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { G_PLATFORM, G_SHELL, G_VEIL, G_WORLD, Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { Block } from '../../src/look/kit/block';
import { market } from '../../src/look/market/market';

it('names every cloth that hangs over the market and every lantern to the lens, where they are drawn', () => {
  const m = market(), drawn = m.look.awnings.build(), known = (x: number, y: number, z: number, near = 0.12): boolean => m.lens.some((b) => Math.abs(x - b.x) <= b.hx + near && Math.abs(y - b.y) <= b.hy + near && Math.abs(z - b.z) <= b.hz + near);
  // (only what is shown: a roof that lies on the ground has its points all in one)
  const at = drawn.attributes.position!.array, of = drawn.index!.array, out: string[] = []; let seen = 0;
  for (let i = 0; i < of.length; i += 3) { if (of[i] === of[i + 1] && of[i] === of[i + 2]) continue; const k = of[i]! * 3, x = at[k]!, y = at[k + 1]!, z = at[k + 2]!; seen++; if (!known(x, y, z)) out.push(`${x.toFixed(2)} ${y.toFixed(2)} ${z.toFixed(2)}`); }
  expect(seen).toBeGreaterThan(1000); expect(out.slice(0, 8), `${out.length} of ${seen}`).toEqual([]);
  // the lanterns, drawn once more by themselves: only the paper, 5 to a string
  const b = new Block(); b.draw('lanterns', [1.8, 6.4, -6], 0, { seed: 4, open: true, to: [-.4, -.1, 12.8] }); const lamps = b.walls.lamps; expect(lamps.length).toBeGreaterThan(1); for (const q of lamps) expect(known(q.at[0], q.at[1], q.at[2] - .25), `the lantern at ${q.at.map((v) => v.toFixed(1)).join(' ')}`).toBe(true);
});

it('stays under a cloth when a leap takes his head up into it', async () => {
  const m = market(), phys = await Physics.create(); new Place(phys, { solids: m.ground.solids, veils: m.lens, anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: .05, z: 0 } }); phys.world.step();
  const cam = new SpringCamera(phys), e = { x: 0, y: 0, z: 0 }; let n = 0, gone = 0;
  for (const aspect of [1.6, .462]) for (const y of [.9, 1.3]) for (let x = -4.2; x < 13.4; x += .8) for (let z = -5.6; z < 6.4; z += .8) {
    if ([.7, 1.3].some((up) => phys.holds(.3, { x, y: y + up, z }, G_WORLD | G_PLATFORM | G_SHELL))) continue;
    for (let turn = 0; turn < 12; turn++) { cam.probe({ x, y, z }, aspect, turn * Math.PI / 6, -.35, e); n++; if ([.6, 1.2, 1.6].every((up) => { const X = x - e.x, Y = y + up - e.y, Z = z - e.z, d = Math.hypot(X, Y, Z); return d > .1 && !!phys.cast(e.x, e.y, e.z, X / d, Y / d, Z / d, d, G_VEIL); })) gone++; }
  }
  // (before, he was gone behind the cloth he had leapt into in 6 % of them)
  expect(n).toBeGreaterThan(5000); expect(gone / n).toBeLessThan(.01);
}, 60_000);
