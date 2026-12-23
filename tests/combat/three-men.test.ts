// Three men on him in a street, the lens left to itself (src/combat/framing.ts): who strikes next is in the picture. And with a wall behind him the lens goes
// up over him and comes down again. It stayed up there: 17 % of the pictures on a phone, with room behind him by then.
import { expect, it } from 'vitest';
import type { SpringCamera } from '../../src/actors/camera';
import { ORDINARY } from '../../src/combat/bot';
import { Framing } from '../../src/combat/framing';
import type { Vec } from '../../src/core/hook';
import { box } from '../move/hands';
import { ring } from './ring';

/** knees or head of somebody there are in the picture */
const sees = ({ eye, look, fov }: SpringCamera, aspect: number, p: Vec): boolean => [0.6, 1.6].some((up) => {
  const dx = p.x - eye.x, dy = p.y + up - eye.y, dz = p.z - eye.z, sy = Math.sin(look.yaw), cy = Math.cos(look.yaw), sp = Math.sin(look.pitch), cp = Math.cos(look.pitch), tv = Math.tan((fov * Math.PI) / 360), a = -sy * cp * dx + sp * dy - cy * cp * dz;
  return a > 0.1 && Math.abs(cy * dx - sy * dz) < a * tv * aspect && Math.abs(sy * sp * dx + cp * dy + cy * sp * dz) < a * tv;
});
it.each([['wide, open ground', 16 / 9, false], ['upright, open ground', 390 / 844, false], ['wide, a wall behind him', 16 / 9, true], ['upright, a wall behind him', 390 / 844, true]] as const)('three men on him: the next to strike is in the picture (%s)', { timeout: 60_000 }, async (_, aspect, wall) => {
  let n = 0, over = 0, blows = 0, unseen = 0;
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const r = await ring({ level: 3, seed, boxes: wall ? [box(0, 53, 1.2, 12, 3, 0.2)] : [] }), told = new Map<object, { n: number; seen: number }>(); let framing: Framing | null = null;
    for (const [k, x, z] of [['cleaver_boy', -4, -4], ['cleaver_boy', 0, -6], ['runner', 4, -4]] as const) r.fight.spawn(k, 3, { x, y: 50, z }).wake();
    r.play(ORDINARY, seed, { ranged: false, hook: false, heavy: true });
    r.film(aspect, 60, (cam) => {
      if (!r.fight.foes.some((f) => f.alive && Math.hypot(f.pos.x - r.hero.pos.x, f.pos.z - r.hero.pos.z) < 6)) return; n++; if ((framing as unknown as { wantOver: number }).wantOver) over++;
      for (const t of r.fight.director.tells) if (!t.struck && !t.cancelled && t.strikeAt - r.fight.time < 0.42) { const q = told.get(t) ?? { n: 0, seen: 0 }; q.n++; if (sees(cam, aspect, t.foe.pos)) q.seen++; told.set(t, q); }
    }, (cam, dt) => { (framing ??= new Framing(cam, r.fight)).update(dt, r.hero.pos, aspect); });
    r.run(40, () => r.fighter.down || (r.fight.time > 4 && !r.fight.fighting)); for (const q of told.values()) { blows++; if (q.seen < q.n / 2) unseen++; }
  }
  if (process.env.LOUD) console.info('THREE', _, (over / n).toFixed(3), blows, unseen);
  expect(blows).toBeGreaterThan(15); expect(unseen, `of ${blows} blows`).toBeLessThanOrEqual(1); expect(over / n, 'share of the pictures from up over him').toBeLessThan(0.06);
});
