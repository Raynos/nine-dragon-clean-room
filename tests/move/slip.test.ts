// A slip from a marked climb hurts and never kills (P7). The rule is the building's to keep, and Catches.badSlips finds
// where it does not. Here it is held to what really happens to him, on walls that keep it and walls that do not.
import { describe, expect, it } from 'vitest';
import type { CatchGeo, HoldFace, Soft } from '../../src/move/catches';
import { buildClimbYard } from '../../src/move/yard';
import { Place } from '../../src/core/place';
import { Physics, type BoxCol } from '../../src/core/physics';
import { box, floor, Hands, yard } from './hands';

const face = (y0: number, y1: number): HoldFace => ({ id: 'h', x: 0, z: -1, nx: 0, nz: 1, half: 2, y0, y1 });
/** a wall 60 m high with its holds; what is under them is the case */
const wall = (h: HoldFace, under: BoxCol[], softs: Soft[] = []): { boxes: BoxCol[]; geo: CatchGeo } => ({ boxes: [floor(0), box(0, 30, -3, 5, 30, 2), ...under], geo: { holds: [h], softs } });
const ledge = (y: number, out: number): BoxCol => box(0, y - 0.25, -1 + out / 2, 3, 0.25, out / 2);
const net = (y: number): Soft => ({ ...box(0, y, 1, 3, 0.05, 2), id: 'n', kind: 'net' });

/** up the holds till his breath is gone, from `from`; what the fall does to him */
async function slip(c: ReturnType<typeof wall>, from: number, across: number) {
  const h = new Hands(await yard(c.boxes), { x: across, y: from, z: -0.6 }, c.geo);
  h.hero.teleport({ x: across, y: from, z: -0.6 }); h.stick(0, -1);
  expect(h.run(1, () => h.hero.st === 'climb'), `takes hold at ${from}`).toBe(true);
  h.hero.stamina = 0.05; h.run(1, () => h.saw('slip')); expect(h.saw('slip')).toBe(true);
  h.stick(0, 0); h.run(9, () => h.hero.grounded || h.hero.dead);
  return h.hero;
}

const CASES: [string, ReturnType<typeof wall>, boolean][] = [
  ['20 m of holds from the floor', wall(face(0, 20), []), true],
  ['36 m of holds over one ledge', wall(face(20, 56), [ledge(20, 2)]), false],
  ['holds that begin 30 m up over nothing', wall(face(30, 50), []), false],
  ['the same with a net under them', wall(face(30, 50), [], [net(28)]), true],
  ['the same with a ledge too narrow to land on', wall(face(30, 50), [ledge(28, 0.15)]), false],
  ['the same with a ledge of 2 m', wall(face(30, 50), [ledge(28, 2)]), true],
];
describe('what is under marked holds', () => {
  it.each(CASES)('%s', async (_name, c, good) => {
    const h = new Hands(await yard(c.boxes), { x: 20, y: 0, z: 20 }, c.geo), f = c.geo.holds![0], bad = h.hero.catches.badSlips(f);
    expect(bad.length === 0, JSON.stringify(bad[0])).toBe(good);
    // and so it goes with him: from the top, the worst place; from the first bad one, if there is one
    const at = bad[0]?.at ?? { x: 0, y: f.y1 - 2.2 };
    const him = await slip(c, Math.min(at.y, f.y1 - 2.2), at.x);
    expect(him.dead, `slipped at ${at.y}, down at ${him.pos.y.toFixed(1)}`).toBe(!good);
  }, 30000);
});
it('every marked climb of the climbing page keeps it', async () => {
  const y = buildClimbYard(), place = new Place(await Physics.create(), y.geo), h = new Hands(place, y.stations[0].at, y.catches);
  for (const f of y.catches.holds!) expect(h.hero.catches.badSlips(f), f.id).toEqual([]);
});
