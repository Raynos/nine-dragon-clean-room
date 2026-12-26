// What hangs and stands along the two ring streets below The Well, where the city's file has nothing: signs, air boxes, washing, flags over the way, and crates, bottles and drums between the shops.
//
// Nothing here has a body, for the ways of the missions run there. So whatever stands on the ground is flat against the wall, on the strip between two shops and never before a door, and the rest hangs higher
// than anybody reaches (3 m and more; a jump on a roof is not one of this street's ways). The homes and what they are, open or shut, with or without a roof over the way, come from The Well's own list
// and its own dice (src/districts/the-well/middle.ts, `front`): if they change there, this changes with them.
import { hash2 } from '../core/rng';
import type { Quat } from '../core/physics';
import { cellOf, type CellId } from '../core/space';
import type { Kind } from '../page/kinds';
import type { Part } from '../zone/city/painted';
import { AT, RAD } from '../districts/the-well/where';
import well from '../districts/the-well/well.json';

/** kinds of things that only this list has */
export type Own = 'crate stack' | 'line' | 'open stall' | 'on a table' | 'left on a table';
export interface Placed extends Part { /** drawn as this, whatever its kind */ own?: Own }

const DYES = [0xa23f36, 0x365175, 0x997e36, 0x489999, 0xc66c87, 0x639963, 0xbdbdab, 0xcfb451] as const, NEON = [0xfc63bd, 0xfc5163, 0x3ff3e1, 0xfca251, 0xbd75fc, 0x51ea99] as const;
/** old plastic */ const CRATES = [0x6e3a30, 0x39506e, 0x6b5a34, 0x3c6a5c, 0x5a5a52] as const;
/** m from the wall's face to the ring's edge */ const DEEP = 5.4;
const pick = <T>(of: readonly T[], k: number): T => of[Math.min(of.length - 1, Math.floor(k * of.length))]!;
/** a bar's own x, stood upright */ const UP: Quat = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };

/** the cell they are told of under: none of the city's own */ export const RINGS: CellId = '99,99,99';
export function ringThings(): Placed[] {
  const out: Placed[] = []; let no = 2_000_000;
  for (const [x, y, z, l, h, w] of well.homes as unknown as readonly (readonly number[])[]) {
    const r = Math.hypot(x!, z!), foot = y! - h! / 2, wall = r - w! / 2; if (foot > -14 || r > 43 || wall > 39) continue;
    const a = Math.atan2(x!, z!) / RAD, own = Math.round(a * 7 + foot), its = (k: number): number => hash2(own + 1500, k), dice = (k: number): number => hash2(own + 7700, k), t = a * RAD, half = l! / 2;
    /** open, and with a roof of tin over the way: as The Well draws it */
    const open = its(3) < 0.65, roof = its(5) < 0.6;
    /** `u` m to the right as one looks out of the house, `up` m over the street, `out` m from the wall. `turn`: 0, its back (+z) to the wall; 90, it stands out from the wall, which is on its -x side */
    const puts = (kind: Kind, [u, up, off]: readonly [number, number, number], [sl, sh, sw]: readonly [number, number, number], tint: number, turn = 0, more: { own?: Own; rot?: Quat } = {}): void => {
      const at = { x: AT.x + Math.sin(t) * (wall - off) - Math.cos(t) * u, y: AT.y + foot + up, z: AT.z + Math.cos(t) * (wall - off) + Math.sin(t) * u };
      out.push({ no: no++, kind, cell: cellOf(at.x, at.y, at.z), ...at, l: sl, h: sh, w: sw, yaw: (a + turn) * RAD, tint, boxes: [], dyes: [], as: 0, ...more } as unknown as Placed);
    };
    const side = dice(1) < 0.5 ? 1 : -1, strip = half - 0.1;
    // a sign that stands out from the strip between two shops, over the roofs of tin; a second one on some
    const tall = 1.7 + dice(2) * 1.7, wide = 0.62 + dice(3) * 0.34; if (dice(4) < 0.85) puts('sign', [side * strip, 3.45 + tall / 2, 0.34 + wide / 2], [wide, tall, 0.16], pick(NEON, dice(5)), 90);
    if (dice(6) < 0.4) { const b = 1.2 + dice(7) * 0.9; puts('sign', [-side * strip, 3.7 + b / 2, 0.34 + 0.3], [0.6, b, 0.14], pick(NEON, dice(8)), 90); }
    // and an open shop's name, in the hand's breadth between its opening and the windows over it
    if (open && !roof) puts('sign', [(dice(9) - 0.5) * 0.8, 3.08, 0.12], [3.4 + dice(10) * 1.4, 0.62, 0.13], pick(NEON, dice(11)));
    // under the upper windows: air boxes, and washing on a line
    for (const [i, u] of [-2, 0, 2].entries()) if (dice(20 + i) < 0.42) puts('air box', [u, 5.62, 0.27], [0.82, 0.56, 0.44], 0x999999);
    if (dice(12) < 0.62 && h! > 9) { const n = 4 + Math.floor(dice(13) * 4), y0 = 8.35, gap = 0.62; puts('wash rod', [0, y0, 0.95], [n * gap + 0.4, 0.03, 0.03], 0x7e7e75, 0, { own: 'line' }); for (let i = 0; i < n; i++) { const tallOne = 0.7 + dice(30 + i) * 0.45; puts('washing', [(i - (n - 1) / 2) * gap, y0 - tallOne / 2, 0.95], [0.5, tallOne, 0.05], pick(DYES, dice(40 + i))); } }
    // flags on a line over the way, from this strip to the ring's edge
    if (dice(14) < 0.55) { const y0 = 4.9 + dice(15) * 1.1, n = 9; puts('wash rod', [-side * (strip + 0.3), y0, DEEP / 2], [DEEP - 0.1, 0.02, 0.02], 0x3a3a38, 90, { own: 'line' }); const one = pick(DYES, dice(16)), two = pick(DYES, dice(17)); for (let i = 0; i < n; i++) { const e = 0.45 + (DEEP - 0.9) * i / (n - 1), tallOne = 0.42 + dice(50 + i) * 0.12; puts('pennant', [-side * (strip + 0.3), y0 - tallOne / 2, e], [0.34, tallOne, 0.03], i % 2 ? one : two, 90); } }
    // on the ground, flat against the strip: crates in a stack, bottles of gas, a drum. An open shop has crates on both sides of its opening
    for (const s of [1, -1]) {
      const k = s > 0 ? 60 : 70, what = dice(k); if (what < (open ? 0.75 : 0.45)) puts('crate', [s * (strip - 0.05), 0.42, 0.25], [0.48, 0.84, 0.4], pick(CRATES, dice(k + 1)), 0, { own: 'crate stack' });
      else if (what < 0.8) for (const e of [0, 1]) puts('drum', [s * (strip - 0.2 + e * 0.32), 0.36, 0.18], [0.72, 0.28, 0.28], pick(DYES, dice(k + 2)), 0, { rot: turned(UP, (a + 90) * RAD) });
    }
  }
  return out;
}
/** `q`, then turned by so much about the upright */
function turned(q: Quat, by: number): Quat { const s = Math.sin(by / 2), c = Math.cos(by / 2); return { x: c * q.x + s * q.z, y: c * q.y + s * q.w, z: c * q.z - s * q.x, w: c * q.w - s * q.y }; }
