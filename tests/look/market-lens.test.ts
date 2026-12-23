// What hangs over the night market is known to the lens as it is drawn: in mission 1's fight a cloth stood right before it, and a lantern exactly over hero and sergeant (23 December).
import { expect, it } from 'vitest';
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
