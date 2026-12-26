// A room of a district's `indoors.ts` (../card.ts) as one that stands open at street level: the same furniture, lamps, people and things to do, in the same places, drawn and solid like every
// other open room (room.ts). Its card says `street: true`, its door is the middle of its threshold on the wall's face, and `STREET` gives the rest of where it lies, so that whatever asks a card
// for a place in it (`placeIn`, `holds`) is right here as well.
import type { Vec } from '../../../core/hook';
import { seedOf } from '../../../look/things/all';
import type { Piece as Old, RoomCard } from '../card';
import { lookOf, stands } from '../shell';
import { bunches, stocked } from './goods';
import { FRONT, STEP, finished, type Hangs, type Made, type Piece, type Stand } from './room';

/** goes on the card's line: its floor's height over the street, and its door wall behind the front's face */
export const STREET = { street: true, up: STEP, behind: FRONT, aside: 0 } as const;
/** the old rooms had their light to themselves; here the street's comes in and the eye is set for that */
const MORE = 2.2;
/** What a doctor's room has beyond its card, so that it is full to the ceiling: all of it hangs, so nothing narrows the way. The desk is on one side of the back wall, the bed on the other */
function medicine(c: RoomCard, mid: number): { pieces: Piece[]; lamps: Hangs[] } {
  const [wide, deep, h] = c.size, k = c.pieces[0]!.at[0] < 0 ? -1 : 1, back = mid - deep / 2, side = k * (wide / 2 - 0.14), hangs = (it: Piece['it'], x: number, z: number, up: number, turn = 0): Piece => ({ it, x, z, turn, up, thin: true, seed: seedOf(`${c.id} hangs ${x.toFixed(1)} ${z.toFixed(1)}`) });
  return {
    pieces: [hangs(stocked(1.35, 'jars', 1.02), k * (wide / 2 - 0.78), back + 0.19, 1.42), hangs(bunches(1.5), k * (wide / 2 - 0.85), back + 0.62, h - 0.8), hangs(stocked(1.1, 'jars', 0.72), side, mid + 0.42, 1.62, -k * 90), hangs(bunches(1), -k * (wide / 2 - 0.62), mid + deep / 2 - 0.5, h - 0.8)],
    lamps: [{ at: [k * -0.35, 1.98, mid - 0.2], is: 'shade', colour: c.front?.lamp ?? [1, 0.8, 0.55], power: 24, reach: 6 }],
  };
}
/** `hole`: how the front stands open. More lamps than its own: one just inside the hole, so that it falls out on the paving */
export function roomOfCard(c: RoomCard, hole: { wide: number; high: number }): Made {
  const [wide, deep, h] = c.size, mid = -FRONT - deep / 2, f = c.front, seed = seedOf(c.id), piece = (p: Old, i: number): Piece => ({ it: lookOf(p.it), x: p.at[0], z: mid + p.at[1], turn: p.turn ?? 0, up: p.up ?? 0, thin: !stands(p), seed: p.seed ?? seedOf(`${c.id} ${i}`) });
  const lamps: Hangs[] = c.lamps.map((l) => ({ at: [l.at[0], l.at[1] + STEP, mid + l.at[2]], is: l.bare ? 'none' : 'bulb', colour: l.colour, power: l.power * MORE, reach: 6 })); if (f) lamps.push({ at: [0, 2.12, -FRONT - 0.55], is: 'shade', colour: f.lamp, power: 20, reach: 8 });
  const more = c.front?.sign === 'clinic' ? medicine(c, mid) : { pieces: [], lamps: [] };
  return finished({ id: c.id, kind: 'card', seed, hole, wide, deep, high: h + STEP, outside: { sign: 0 } }, {
    taste: c.taste, finish: c.finish ?? seed, front: 'open', cloth: f?.cloth ? /* (over a lit door the colours of the old curtains glared) */ [f.cloth[0] * 0.3, f.cloth[1] * 0.3, f.cloth[2] * 0.3] : [0.42, 0.05, 0.03], ...(f && { sign: { id: f.sign, tall: !!f.tall } }), pieces: [...c.pieces.map(piece), ...more.pieces], lamps: [...lamps, ...more.lamps], steams: [],
    stands: (c.lives ?? []).map((l, i): Stand => ({ is: i ? (l.does === 'sit' ? 'sits' : 'leans') : 'keeps', at: [l.at[0], 0, mid + l.at[1]], turn: l.turn, ...(l.does === 'sit' && { seat: l.seat ?? 0.45 }) })),
    uses: c.does.map((d) => ({ id: d.id, is: 'look', at: [d.at[0], 0, mid + d.at[1]], turn: 180, word: d.word })),
  });
}
/** the middle of its threshold, for `s.at(...)` in the metres of whoever draws it, whose zero is `from` */
export const thresholdOf = (c: RoomCard, from: Vec = { x: 0, y: 0, z: 0 }): readonly [number, number, number] => { const [x, y, z] = c.door.at; return [x - from.x, y - from.y, z - from.z]; };
export const turnOf = (c: RoomCard): number => c.door.out * 180 / Math.PI;
