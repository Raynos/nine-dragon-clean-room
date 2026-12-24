// Over the roofs of mission 8: a courier with a stick and a jump button comes from the first ridge to the opening over the coils, and past the second roof only along the wall.
import { expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { Set4 } from '../../src/look/hall/build';
import { Shape } from '../../src/look/parts/shape';
import { BACK, fell, GUARDS, HATCH, ROOFS, roofOf, tops, WALL } from '../../src/one/m8/roofs';
import { ROOFS_AT } from '../../src/one/m8/where';
import { Hands } from '../move/hands';
import { now } from './by-keys';
import { hands8 } from './m8-keys';

const built = new Set4(new Shape()); tops(built);
const place = async (without?: 'wall'): Promise<Place> => new Place(await Physics.create(), { solids: built.solids.filter((s) => without !== 'wall' || Math.abs(s.x - s.hx - WALL.x) > 0.01), anchors: [], updrafts: [], labels: [], spawn: BACK[0].at });
const stands = (h: Hands, secs = 4): boolean => h.run(secs, () => h.hero.grounded);
/** runs to `z`, steering to x, and jumps there; `again`: a second jump in the air */
function leaps(h: Hands, z: number, x: number, again = false, lean = 0): void {
  h.run(8, () => { const p = h.hero.pos; h.stick(Math.max(-1, Math.min(1, (x - p.x) * 2)), -1); return p.z <= z; }); h.pad.press('jump'); if (lean) h.stick(lean, -1); h.run(0.3); h.pad.release('jump'); if (again) { h.run(0.12); h.pad.press('jump'); h.run(0.2); h.pad.release('jump'); } h.run(3, () => h.hero.grounded || h.hero.st === 'wallrun');
}
it('after three falls from one roof he gets up on the next, and stays on the last', () => { const been = { roof: 0, falls: 0 }, seen: number[] = []; for (let i = 0; i < 11; i++) { fell(been); seen.push(been.roof); } expect(seen).toEqual([0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3]); });
it('where he gets up, two metres any way are still roof', async () => { for (const b of BACK) for (let a = 0; a < 8; a++) { const x = b.at.x + 2 * Math.sin(a * Math.PI / 4), z = b.at.z + 2 * Math.cos(a * Math.PI / 4), h = new Hands(await place(), { x, y: b.at.y + 1.2, z }); stands(h); expect(h.hero.pos.y, `${x} ${z}`).toBeGreaterThan(b.at.y - 1.2); } });
it('every place he or a guard stands on has a roof under it', async () => {
  for (const m of [...BACK, ...GUARDS.map((g) => g.at)]) { const h = new Hands(await place(), { ...m.at, y: m.at.y + 0.05 }); stands(h); expect(Math.abs(h.hero.pos.y - m.at.y), JSON.stringify(m.at)).toBeLessThan(0.2); }
  expect(BACK.map((b) => roofOf(b.at))).toEqual([0, 1, 2, 3]); for (const g of GUARDS) expect(roofOf(g.at.at)).toBe(g.roof);
});
it('from the first ridge to the opening', async () => {
  const h = new Hands(await place(), { ...BACK[0].at, y: 6.05 }), log: string[] = [], note = (w: string): void => { const { x, y, z } = h.hero.pos; log.push(`${w} ${x.toFixed(1)} ${y.toFixed(1)} ${z.toFixed(1)} ${h.pad.now.toFixed(1)}s`); };
  leaps(h, -14.2, 0); note('second'); expect(roofOf(h.hero.pos)).toBe(1); expect(h.hero.pos.y).toBeGreaterThan(4);
  // over its ridge, down to the wall, and along it
  leaps(h, -24.6, 2.6, false, 0.4); note('wall'); expect(h.hero.st, log.join('; ')).toBe('wallrun'); h.stick(0.35, -1); h.run(0.9, () => h.hero.st !== 'wallrun'); note('off'); h.stick(-0.3, -1); h.pad.press('jump'); h.run(0.25); h.pad.release('jump'); stands(h); note('third');
  expect(roofOf(h.hero.pos)).toBe(2); expect(h.hero.pos.y).toBeGreaterThan(4); leaps(h, -48.8, -1.4); note('temple'); expect(roofOf(h.hero.pos)).toBe(3); expect(h.hero.pos.y).toBeGreaterThan(6);
  h.run(4, () => { const p = h.hero.pos; h.stick(Math.max(-1, Math.min(1, (HATCH.x - p.x) * 2)), -1); return Math.hypot(p.x - HATCH.x, p.z - HATCH.z) < 1.7; }); note('hatch'); console.log(log.join('\n')); expect(h.hero.pos.y).toBeGreaterThan(HATCH.y - 0.7);
});
it('without the wall two jumps are not enough', async () => { for (const z of [-24.4, -25]) { const h = new Hands(await place('wall'), { x: 1, y: ROOFS.second.ridge + 0.05, z: -20 }); leaps(h, z, 1, true); expect(h.hero.pos.y, `${h.hero.pos.z}`).toBeLessThan(4); } });
it('the hands of its walk get over all four roofs, from wherever he gets up, also when their keys come four ticks late or the lens is a little turned', async () => {
  for (const from of [0, 1, 2]) for (const [late, turned] of [[0, 0], [4, 0], [0, -5], [0, 5]] as const) {
    const solids = built.solids.map((s) => ({ ...s, ...ROOFS_AT.to(s.x, s.y, s.z) })), b = BACK[from]!.at, h = new Hands(new Place(await Physics.create(), { solids, anchors: [], updrafts: [], labels: [], spawn: ROOFS_AT.to(b.x, b.y, b.z) }), ROOFS_AT.to(b.x, b.y + 0.05, b.z));
    const n = now('roofs', { hero: h.hero, fight: { foes: [], fighter: {} } } as never, { hands: 'all' } as never, 0, h.look), did: { y: number; jump: boolean }[] = []; hands8.begins(n); let p = ROOFS_AT.from(h.hero.pos);
    for (let t = 0; t < 20 && p.y > 3 && !(roofOf(p) === 3 && h.hero.grounded); t += 1 / 60) { n.t = t; hands8.acts(n); did.push({ y: n.hand.move.y, jump: n.hand.isHeld('jump') }); const q = did.at(-1 - late) ?? { y: 0, jump: false }; h.pad.push(0, q.y); if (q.jump) h.pad.press('jump'); else h.pad.release('jump'); const look = h.look as { yaw: number }, { yaw } = look; if (!h.hero.grounded) look.yaw += turned * Math.PI / 180; h.tick(); look.yaw = yaw; p = ROOFS_AT.from(h.hero.pos); }
    expect([from, late, turned, roofOf(p), p.y > 6]).toEqual([from, late, turned, 3, true]);
  }
});
