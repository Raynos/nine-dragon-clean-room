// Over the roofs of mission 8: a courier with a stick and a jump button comes from the first ridge to the opening over the coils, and past the second roof only along the wall.
import { expect, it } from 'vitest';
import type { PlaceParts } from '../../pages/one/types';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { BACK, GUARDS, HATCH, ROOFS, roofOf, tops, WALL } from '../../src/one/m8/roofs';
import { Hands } from '../move/hands';

const built = (tops as unknown as () => PlaceParts & { ground: { solids: Solid[] } })();
const place = async (without?: 'wall'): Promise<Place> => new Place(await Physics.create(), { solids: built.ground.solids.filter((s) => without !== 'wall' || Math.abs(s.x - s.hx - WALL.x) > 0.01), anchors: [], updrafts: [], labels: [], spawn: BACK[0].at });
const stands = (h: Hands, secs = 4): boolean => h.run(secs, () => h.hero.grounded);
/** runs to `z`, steering to x, and jumps there; `again`: a second jump in the air */
function leaps(h: Hands, z: number, x: number, again = false, lean = 0): void {
  h.run(8, () => { const p = h.hero.pos; h.stick(Math.max(-1, Math.min(1, (x - p.x) * 2)), -1); return p.z <= z; }); h.pad.press('jump'); if (lean) h.stick(lean, -1); h.run(0.3); h.pad.release('jump'); if (again) { h.run(0.12); h.pad.press('jump'); h.run(0.2); h.pad.release('jump'); } h.run(3, () => h.hero.grounded || h.hero.st === 'wallrun');
}
it('every place he or a guard stands on has a roof under it', async () => {
  for (const m of [...BACK, ...GUARDS.map((g) => g.at)]) { const h = new Hands(await place(), { ...m.at, y: m.at.y + 0.05 }); stands(h); expect(Math.abs(h.hero.pos.y - m.at.y), JSON.stringify(m.at)).toBeLessThan(0.2); }
  expect(BACK.map((b) => roofOf(b.at))).toEqual([0, 1, 2, 3]); for (const g of GUARDS) expect(roofOf(g.at.at)).toBe(g.roof);
});
it('from the first ridge to the opening', async () => {
  const h = new Hands(await place(), { ...BACK[0].at, y: 6.05 }), log: string[] = [], note = (w: string): void => { const { x, y, z } = h.hero.pos; log.push(`${w} ${x.toFixed(1)} ${y.toFixed(1)} ${z.toFixed(1)} ${h.pad.now.toFixed(1)}s`); };
  leaps(h, -13.2, 0); note('second'); expect(roofOf(h.hero.pos)).toBe(1); expect(h.hero.pos.y).toBeGreaterThan(4);
  // over its ridge, down to the wall, and along it
  leaps(h, -24.6, 2.6, false, 0.4); note('wall'); expect(h.hero.st, log.join('; ')).toBe('wallrun'); h.stick(0.35, -1); h.run(0.9, () => h.hero.st !== 'wallrun'); note('off'); h.stick(-0.3, -1); h.pad.press('jump'); h.run(0.25); h.pad.release('jump'); stands(h); note('third');
  expect(roofOf(h.hero.pos)).toBe(2); expect(h.hero.pos.y).toBeGreaterThan(4); leaps(h, -48.8, -1.4); note('temple'); expect(roofOf(h.hero.pos)).toBe(3); expect(h.hero.pos.y).toBeGreaterThan(6);
  h.run(4, () => { const p = h.hero.pos; h.stick(Math.max(-1, Math.min(1, (HATCH.x - p.x) * 2)), -1); return Math.hypot(p.x - HATCH.x, p.z - HATCH.z) < 1.7; }); note('hatch'); console.log(log.join('\n')); expect(h.hero.pos.y).toBeGreaterThan(HATCH.y - 0.7);
});
it('without the wall two jumps are not enough', async () => { for (const z of [-24.4, -25]) { const h = new Hands(await place('wall'), { x: 1, y: ROOFS.second.ridge + 0.05, z: -20 }); leaps(h, z, 1, true); expect(h.hero.pos.y, `${h.hero.pos.z}`).toBeLessThan(4); } });
