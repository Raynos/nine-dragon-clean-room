// The night funeral of the coffin makers' street (src/districts/coffin-wall/funeral.ts): its ring is free, and nobody in it ever leaps.
import { expect, test } from 'vitest';
import { bier, LONG, Moves, onRing, PACE, stage } from '../../src/districts/coffin-wall/funeral';
import { people } from '../../src/districts/coffin-wall/people';
import { stood } from '../../src/districts/coffin-wall/shapes';
import { REST, Y } from '../../src/districts/coffin-wall/where';

const over = (x: number, z: number, wide: number) => stood().filter((q) => !q.edge && q.y + q.hy > Y + .3 && q.y - q.hy < Y + 1.9 && Math.abs(x - q.x) < q.hx + wide && Math.abs(z - q.z) < q.hz + wide && !(Math.hypot(q.x - REST.x, q.z - REST.z) < .1));
test('nothing stands in its way, and nobody', () => {
  const bad = new Set<string>();
  for (let s = 0; s < LONG; s += .25) {
    const b = bier(s), fx = Math.sin(b.yaw), fz = Math.cos(b.yaw), at = [[1.45, .42], [1.45, -.42], [-1.45, .42], [-1.45, -.42], [0, .3], [0, -.3]].map(([a, l]) => [b.x + fx * a! + fz * l!, b.z + fz * a! - fx * l!] as const);
    for (const side of [-.55, 0, .55]) { const p = onRing(s), q = onRing(s + .3), yaw = Math.atan2(q.x - p.x, q.z - p.z); at.push([p.x + Math.cos(yaw) * side, p.z - Math.sin(yaw) * side]); }
    for (const [x, z] of at) { for (const q of over(x, z, .16)) bad.add(`${q.x.toFixed(1)}, ${q.z.toFixed(1)}`); for (const w of people.stands) if (Math.hypot(w.at.x - x, w.at.z - z) < .5) bad.add(w.id); }
  }
  expect([...bad]).toEqual([]);
});
test('it goes on without a leap, round after round', () => {
  let was = stage(0), b = bier(0); const all = PACE.rests + 2 * PACE.lifts + PACE.altar + LONG / PACE.goes;
  for (let t = .1; t < all * 1.3; t += .1) { const now = stage(t), c = bier(now.s), turn = Math.abs(((c.yaw - b.yaw + 3 * Math.PI) % (2 * Math.PI)) - Math.PI); expect(Math.hypot(c.x - b.x, c.z - b.z), `${t}`).toBeLessThan(.12); expect(turn, `turns at ${t}`).toBeLessThan(.12); expect(Math.abs(now.up - was.up)).toBeLessThan(.06); was = now; b = c; }
});
test('what is carried is made of surfaces that there are', () => { expect(new Moves().movers).toHaveLength(4); });
