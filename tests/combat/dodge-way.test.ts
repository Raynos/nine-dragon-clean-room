// A dodge goes where the stick points, whatever he was doing when he pressed it. Out of a cut or a parry it used to go straight
// back: the stick was his again only when the act was over.
import { expect, it } from 'vitest';
import { ring } from './ring';

const WAYS = { left: [-1, 0], right: [1, 0], forward: [0, 1], back: [0, -1] } as const;
/** where a dodge that way takes him from the middle of `first` */
async function dodge(first: 'attack' | 'parry' | null, stick: readonly [number, number]): Promise<{ x: number; z: number; left: boolean }> {
  const r = await ring(), foe = r.face(['cleaver_boy'], 2)[0]; foe.begin = () => {};
  r.run(0.3);
  if (first) { r.hand.tap(first); r.run(0.1); }
  const was = { ...r.hero.pos };
  r.hand.move.x = stick[0]; r.hand.move.y = stick[1]; r.hand.tap('dodge');
  r.run(0.3);
  const x = r.hero.pos.x - was.x, z = r.hero.pos.z - was.z, l = Math.hypot(x, z);
  return { x: x / l, z: z / l, left: l > 2 };
}
it.each(Object.keys(WAYS) as (keyof typeof WAYS)[])('%s: out of a cut and out of a parry as from standing', async (way) => {
  const plain = await dodge(null, WAYS[way]);
  expect(plain.left).toBe(true);
  for (const first of ['attack', 'parry'] as const) {
    const d = await dodge(first, WAYS[way]);
    expect(d.left, first).toBe(true);
    expect(d.x * plain.x + d.z * plain.z, `${first}: the same way`).toBeGreaterThan(0.97);
  }
});
