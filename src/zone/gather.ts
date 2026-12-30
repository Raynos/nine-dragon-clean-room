// More people for the middle distance (8 to 30 m from him): a district only lists the places, `crowd` in its people.ts, and this makes the people: in uneven
// groups and never in a row, two that talk turned to each other, no two alike side by side in six colours that stand out from the paving, and nobody within
// 8 m of somebody who carries the same. They live with the others in the one crowd (open/people.ts): beyond 15 m they are figures, one draw for all of a look.
//
//   crowd: { places: [
//     { does: 'stands', along: [at(59, -7), at(68, -7)], facing: west, many: 3 },   // before a row of shops, looking at it
//     { does: 'sits', along: [bench], facing: east, seat: .45, many: 1 },            // a point, or a line, on a bench
//     { does: 'walks', along: way(57, 98, -4.7), many: 3 },                          // there and back; 3.5 m of the street stay free beside it
//   ] },
import type { Vec } from '../core/hook';
import { hash2 } from '../core/rng';
import type { Dye, RGB } from '../town/clothes';
import type { StreetVoiceId } from '../town/lines';
import type { Does, Goes, People, Stands } from './people';

export interface Gathers { does: 'stands' | 'sits' | 'walks'; /** on the floor (the city's metres) */ along: readonly Vec[]; many: number; /** what they look at: the counter, the street (rad, as everywhere) */ facing?: number; /** how high they sit (m) */ seat?: number }
export interface Gathering { places: readonly Gathers[]; /** how many at most in the whole district, 14 unless said */ most?: number; /** and on a phone, 6 unless said */ phone?: number;
  /** While that goes on in the street (street.event), or is about to (street.soon), no more than so many of them are about, on a phone the second number: a big event brings people and things of its own. They go and come back unseen, as at the change of an hour, so it takes a while */ during?: Readonly<Record<string, number | readonly [number, number]>> }
export const MOST = 14, PHONE = 6;
/** m: nearer than this nobody carries the same, or wears the same colour */
export const GOODS = 8, ALIKE = 7, ROOM = 0.85;

const rgb = (h: number, k = 1): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2 * k) as RGB;
/** faded indigo, brick, cream, jade, ochre and plum */
const COATS = [0x354966, 0xa34f3e, 0xdbc69d, 0x46796b, 0xca873b, 0x794055] as const, LEGS = [0x2b2a2e, 0x3a3128, 0x25262a, 0x40392e].map((h) => rgb(h));
/** In a packed aisle, washed slate and undyed cotton when all six dyes are already in sight. */
const DYES = [...COATS, 0x627f8a, 0x9d8b74];
const VOICES: readonly StreetVoiceId[] = ['shop', 'porter', 'bun', 'skewer', 'shop', 'tiles', 'porter', 'granny'], ALONE: readonly Does[] = ['over', 'hip', 'behind', 'haggles', 'pockets', 'points'], CARRIES: readonly Does[] = ['sack', 'bag', 'crate', 'pole', 'cage', 'strap'];
type Made = { dye: Dye; crowd: true };
export type Extra = { stands: (Stands & Made)[]; rounds: (Goes & Made)[] };

/** a point of a line, `k` from 0 to 1 */
function on(line: readonly Vec[], k: number): Vec {
  const long = line.slice(1).map((p, i) => Math.hypot(p.x - line[i]!.x, p.z - line[i]!.z)); let left = k * long.reduce((a, b) => a + b, 0);
  for (let i = 0; i < long.length; i++) { if (left > long[i]! && i < long.length - 1) { left -= long[i]!; continue; } const a = line[i]!, b = line[i + 1]!, t = long[i] ? left / long[i]! : 0; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t }; }
  return { ...line[0]! };
}
const length = (line: readonly Vec[]): number => line.slice(1).reduce((n, p, i) => n + Math.hypot(p.x - line[i]!.x, p.z - line[i]!.z), 0);
// Each walker stops for several seconds at both ends. Space these stops
// along the path, keeping each turn on the same tread and off the next bend.
function pause(from: Vec, to: Vec, rank: number, count: number): Vec {
  const d = Math.hypot(to.x - from.x, to.z - from.z);
  const step = Math.min(ROOM / (d || 1), .3 / (count - 1));
  return on([from, to], step * rank);
}
/** where somebody may be met: their place, or a point each 2 m of their way */
const met = (line: readonly Vec[]): Vec[] => { const n = Math.ceil(length(line) / 2); return Array.from({ length: n + 1 }, (_, i) => on(line, n ? i / n : 0)); };
export const apart = (a: readonly Vec[], b: readonly Vec[]): number => { let d = Infinity; for (const p of a) for (const q of b) d = Math.min(d, Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z)); return d; };
/** in groups of one to three, uneven */
function groups(many: number, seed: number): number[] { const out: number[] = []; for (let left = many, i = 0; left > 0; i++) { const n = Math.min(left, 1 + Math.floor(hash2(seed, 40 + i) * 3)); out.push(n); left -= n; } return out; }

/** The people of those places, in an order of which any beginning is spread over all of them, and `most` of them */
export function gather(people: Pick<People, 'stands' | 'rounds'>, { places, most = MOST, phone = PHONE }: Gathering, onPhone = false): Extra {
  const all: { turn: number; id: string; seed: number; line: Vec[]; as(dye: Dye, carries: Does | undefined): { stand: Stands & Made } | { round: Goes & Made }; /** two of three who walk carry something */ loaded: boolean }[] = [];
  /** who stands there already: nobody of these comes nearer to them than ROOM */ const taken: Vec[] = people.stands.map((s) => s.at), free = (at: Vec): boolean => taken.every((q) => Math.hypot(q.x - at.x, q.y - at.y, q.z - at.z) >= ROOM);
  places.forEach((p, n) => {
    const seed = n * 31 + 7, wide = length(p.along), look = p.facing ?? 0, left = { x: Math.cos(look), z: -Math.sin(look) }, back = { x: -Math.sin(look), z: -Math.cos(look) }; let k = 0;
    const add = (seedOf: number, line: Vec[], loaded: boolean, as: (typeof all)[number]['as']): void => { all.push({ turn: (k + 0.5) / p.many, id: `crowd-${n}-${k}`, seed: seedOf, line, as, loaded }); k++; };
    if (p.does === 'walks') for (let i = 0; i < p.many; i++) {
      const s = seed + i * 13, aside = (hash2(s, 1) - 0.5) * 0.5, line = p.along.map((v) => ({ ...v })), a = line[0]!, b = line[line.length - 1]!, d = Math.hypot(b.x - a.x, b.z - a.z) || 1; for (const v of line) { v.x += (b.z - a.z) / d * aside; v.z -= (b.x - a.x) / d * aside; }
      const id = `crowd-${n}-${i}`, last = line.length - 1, mid = Math.floor(last * (0.3 + 0.4 * hash2(s, 2)));
      if (p.many > 1 && last > 0) {
        const start = pause(a, line[1]!, i, p.many);
        line[last] = pause(b, line[last - 1]!, p.many - 1 - i, p.many);
        line[0] = start;
      }
      add(s, line, i % 3 !== 2, (dye, carries) => ({ round: { id, along: line, voice: VOICES[(n * 3 + i) % VOICES.length]!, dry: true, dye, crowd: true, carries, pace: 0.8 + 0.4 * hash2(s, 3), stops: [{ at: 0, secs: 3 + 6 * hash2(s, 4) }, ...(mid > 0 && mid < last && hash2(s, 5) < 0.6 ? [{ at: mid, secs: 4 + 5 * hash2(s, 6) }] : []), { at: last, secs: 3 + 6 * hash2(s, 7) }] } }));
    }
    else {
      const parts = groups(p.many, seed); let i = 0; parts.forEach((size, g) => {
        // (each group somewhere in its own stretch of the line, and nobody in it as far back as the next)
        const gap = p.does === 'sits' ? 0.56 : 0.72, first = parts.length > 1 ? 0.2 + 0.6 * hash2(seed, 50 + g) : 0.5, whole = (at: Vec): boolean => Array.from({ length: size }, (_, q) => (q - (size - 1) / 2) * gap).every((o) => free({ x: at.x + left.x * o + back.x * 0.2, y: at.y, z: at.z + left.z * o + back.z * 0.2 }));
        let middle = on(p.along, (g + first) / parts.length); if (p.does === 'stands') for (let j = 1; j < 9 && !whole(middle); j++) middle = on(p.along, (g + (first + j * 0.13) % 1) / parts.length);
        for (let q = 0; q < size; q++, i++) {
          const s = seed + i * 13, off = Math.max(-wide / 2, Math.min(wide / 2, (q - (size - 1) / 2) * gap)) * (wide ? 1 : 0), deep = p.does === 'sits' ? 0 : hash2(s, 8) * 0.38 + (q === 1 && size === 3 ? 0.3 : 0), at = { x: middle.x + left.x * off + back.x * deep, y: middle.y, z: middle.z + left.z * off + back.z * deep };
          // (their left is where q grows: the first looks that way, the last back at the first)
          const turned = size > 1 ? (q === 0 ? 0.75 : q === size - 1 ? -0.75 : 0) : (hash2(s, 9) - 0.5) * 0.7, does: Does = size > 1 ? (q === 0 ? 'tells' : q === size - 1 ? 'hears' : 'over') : ALONE[Math.floor(hash2(s, 10) * ALONE.length)]!, id = `crowd-${n}-${i}`, voice = VOICES[(n * 3 + i) % VOICES.length]!; if (size === 1 || q === size - 1) taken.push(middle);
          add(s, [at], false, (dye) => ({ stand: { id, at, facing: look + turned * (p.does === 'sits' ? 0.4 : 1), voice, dry: true, dye, crowd: true, ...(p.does === 'sits' ? { role: 'sitter', does: size > 1 ? 'chats' : 'cup', seat: p.seat } : { role: 'customer', does }) } }));
        }
      });
    }
  });
  const most_ = onPhone ? phone : most, chosen = all.sort((a, b) => a.turn - b.turn || (a.id < b.id ? -1 : 1)).slice(0, most_), out: Extra = { stands: [], rounds: [] }, worn: { at: Vec[]; coat: number }[] = [];
  const goods: { at: Vec[]; what: Does }[] = [...people.stands.flatMap((s) => (s.does ? [{ at: [s.at], what: s.does }] : [])), ...people.rounds.flatMap((r) => (r.carries ? [{ at: met(r.along), what: r.carries }] : []))];
  for (const c of chosen) {
    const at = met(c.line), first = Math.floor(hash2(c.seed, 11) * COATS.length);
    const near = DYES.map((_, i) => Math.min(ALIKE * 2, ...worn.filter(w => w.coat === i).map(w => apart(w.at, at))));
    const order = DYES.map((_, i) => i < COATS.length ? (first + i) % COATS.length : i);
    const coat = order.find(i => near[i]! >= ALIKE) ?? order.reduce((a, b) => near[b]! > near[a]! ? b : a);
    worn.push({ at, coat });
    let what: Does | undefined; if (c.loaded) { const from = Math.floor(hash2(c.seed, 13) * CARRIES.length); what = CARRIES.map((_, i) => CARRIES[(from + i) % CARRIES.length]!).find((x) => goods.every((q) => q.what !== x || apart(q.at, at) >= GOODS)); if (what) goods.push({ at, what }); }
    const fade = 0.8 + 0.25 * hash2(c.seed, 14), made = c.as({ coat: rgb(DYES[coat]!, fade), trim: rgb(DYES[coat]!, fade * 0.35), legs: LEGS[Math.floor(hash2(c.seed, 15) * LEGS.length)]! }, what); if ('stand' in made) out.stands.push(made.stand); else out.rounds.push(made.round);
  }
  return out;
}
