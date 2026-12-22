// The three passages out of the hall: bare concrete as the hall's own builder leaves them (look/market/market.ts, doorway). Here each gets what a wall gets
// where people have lived for forty years: tiles as high as a hand reaches, pipes, a cable with its boxes, bills over bills, and windows with a light behind.
import { dice } from '../look/stand/street';
import { ROOM } from '../look/market/hall';
import type { Block } from '../look/kit/block';
import type { Paint } from '../look/parts/shape';

type Colour = readonly [number, number, number];
/** `from`, `to`: along x. `windows`: the middle of each, on the wall in the north (-1) or in the south (1), and which room is behind it */
interface Passage { from: number; to: number; z: number; seed: number; tiles: Colour; windows: readonly { x: number; side: -1 | 1; room: number; wide: number }[] }
const { x0, x1, door } = ROOM, HALF = door.wide / 2, HIGH = 1.3;
export const PASSAGES: readonly Passage[] = [
  { from: x0 - 11, to: x0 - 0.12, z: 0, seed: 3, tiles: [0.2, 0.52, 0.42], windows: [{ x: -10.1, side: 1, room: 1, wide: 2 }] },
  { from: x0 - 9, to: x0 - 0.12, z: 10, seed: 5, tiles: [0.62, 0.3, 0.16], windows: [{ x: -11.4, side: 1, room: 3, wide: 1.7 }] },
  { from: x1 + 0.12, to: x1 + 9, z: 10, seed: 8, tiles: [0.24, 0.4, 0.62], windows: [{ x: 20.4, side: -1, room: 2, wide: 1.7 }] },
];
const IRON: Paint = { scan: 'metal-flaking', tint: [0.55, 0.52, 0.48], wet: 0.6, grime: 0.7 }, BOX: Paint = { scan: 'plain', tint: [0.2, 0.24, 0.22], wet: 0.4 }, FRAME: Paint = { scan: 'plain', tint: [0.09, 0.16, 0.13], wet: 0.6 };

export function passages(b: Block): void {
  const s = b.walls;
  for (const p of PASSAGES) for (const side of [-1, 1] as const) {
    const long = p.to - p.from, mid = (p.from + p.to) / 2, r = dice(p.seed * 7 + side), turn = side < 0 ? 0 : 180;
    /** where a point of the passage lies along this wall, from its middle */ const on = (x: number): number => (x - mid) * -side, windows = p.windows.filter((w) => w.side === side).map((w) => ({ ...w, u: on(w.x) }));
    const free = (u: number, half: number): boolean => windows.every((w) => Math.abs(w.u - u) > w.wide / 2 + half + 0.12);
    s.at([mid, 0, p.z + side * HALF], turn, () => {
      s.box([-long / 2, 0, 0], [long / 2, HIGH, 0.022], { scan: 'tile-white', tint: p.tiles, wet: 0.75, grime: 0.55 }, { bevel: 0.004 }); s.box([-long / 2, HIGH, 0], [long / 2, HIGH + 0.06, 0.04], { scan: 'plain', tint: [p.tiles[0] * 0.35, p.tiles[1] * 0.35, p.tiles[2] * 0.35], wet: 0.7 }, { bevel: 0.008 });
      // the cable, sagging from clip to clip, with a box now and then
      const n = Math.round(long / 1.1), at = (i: number): number => -long / 2 + (long * i) / n; for (let i = 0; i < n; i++) s.tube([[at(i), 3.02, 0.03], [(at(i) + at(i + 1)) / 2, 2.95 - r() * 0.05, 0.05], [at(i + 1), 3.02, 0.03]], 0.012, { scan: 'plain', tint: [0.03, 0.03, 0.03], wet: 0.4 }, 5);
      for (let i = 1; i < n; i += 3) { const u = at(i); s.box([u - 0.09, 2.92, 0], [u + 0.09, 3.12, 0.08], BOX, { bevel: 0.01 }); if (free(u, 0.05)) s.tube([[u, 2.92, 0.04], [u, HIGH + 0.06, 0.04]], 0.011, IRON, 5); }
      for (const w of windows) {
        const { u, wide } = w, a = u - wide / 2, c = u + wide / 2, lo = 1.05, hi = 2.35; s.pane({ at: [a, lo, 0.03], wide, tall: hi - lo, room: w.room, lit: 1, colour: [1.5, 0.98, 0.55] });
        for (const [q, t] of [[[a - 0.07, lo - 0.07], [c + 0.07, lo]], [[a - 0.07, hi], [c + 0.07, hi + 0.07]], [[a - 0.07, lo], [a, hi]], [[c, lo], [c + 0.07, hi]], [[u - 0.02, lo], [u + 0.02, hi]]] as const) s.box([q[0], q[1], 0], [t[0], t[1], 0.075], FRAME, { bevel: 0.008 });
        s.box([a - 0.12, lo - 0.12, 0], [c + 0.12, lo - 0.07, 0.2], FRAME, { bevel: 0.01 }); s.lamp({ at: [u, 1.75, 0.5], colour: [1, 0.7, 0.38], power: 22, reach: 5, kind: 'room' });
      }
      // bills, two or three on one another, as high as an arm
      for (let u = -long / 2 + 0.8; u < long / 2 - 0.5; u += 0.9 + r() * 0.9) if (free(u, 0.6)) for (let i = 0, m = 2 + Math.floor(r() * 3); i < m; i++) s.bill(Math.floor(r() * 12), [u + (r() - 0.5) * 0.7, 1.75 + r() * 0.65, 0.006 + i * 0.002], 0.34 + r() * 0.24);
    });
    for (const [i, k] of [0.12, 0.5, 0.93].entries()) { const x = p.from + long * k; if (free(on(x), 0.25)) b.draw('pipes', [x, 0, p.z + side * HALF], turn, { seed: p.seed * 10 + i + side, high: door.high - 0.1 }); }
  }
}
