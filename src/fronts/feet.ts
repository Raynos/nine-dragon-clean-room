// The bare walls that many houses stand on: concrete of up to 5 m, which somebody else draws ("wall", page/kinds.ts). It stays as it is. What the people who live there have put up before it is ours:
// where a floor runs along it, shops that are shut for the night, a few of them with their light on, and doors; everywhere else pipes, a cooler, now and then a small barred window. All of it lies on the wall
// in shallow frames, `BEFORE` metres deep, so that no hole has to be cut and nothing behind it changes. A foot has the name of the house over it: it stands and goes with that.
import type { Bay, Behind, Front } from './form';
import type { Box } from './around';
import type { Eyes, House } from './eyes';
import { hash, isHouse, PITCH, sidesOf, tradeOf } from './plain';

/** m: how deep a frame is; how high a shut front's hole is, and a door's */
const BEFORE = .18, HOLE = 2.5, DOOR = 2.15;
/** the walls that a house stands on, each with that house. `isWall`: is it one of the city's own concrete walls? */
export function feetOf(boxes: readonly Box[], isWall: (b: Box) => boolean): (readonly [foot: Box, house: Box])[] {
  const by = new Map<string, Box[]>(), key = (x: number, z: number): string => `${Math.floor(x / 4)} ${Math.floor(z / 4)}`; for (const h of boxes) if (isHouse(h)) { const k = key(h.x, h.z), l = by.get(k); if (l) l.push(h); else by.set(k, [h]); }
  return boxes.flatMap((b) => {
    if (b.hy < 1.3 || b.hy > 2.505 || Math.max(b.hx, b.hz) < 3 || Math.min(b.hx, b.hz) < .5 || !isWall(b)) return [];
    for (const i of [-4, 0, 4]) for (const j of [-4, 0, 4]) for (const h of by.get(key(b.x + i, b.z + j)) ?? []) if (Math.abs(h.y - h.hy - b.y - b.hy) < .3 && Math.hypot(h.x - b.x, h.z - b.z) < 1.5) return [[b, h] as const];
    return [];
  });
}
/** `house`: the name of the house over it (plain.ts, nameOf) */
export function footFronts(b: House, w: Eyes, house: string): Front[] {
  const out: Front[] = [], foot = b.y - b.hy, high = 2 * b.hy;
  for (const side of sidesOf(b)) {
    if (side.wide < 2) continue; const n = Math.max(1, Math.round(side.wide / PITCH)), wide = side.wide / n, bays: Bay[] = [];
    for (let col = 0; col < n; col++) {
      const x = col * wide, open = w.seen(side, x, foot + .15, wide, 2.3); if (!open) continue;
      const seed = col * 7 + b.own * 31 + side.name.charCodeAt(0) * 211 + side.name.charCodeAt(1) * 17 + 5100, h = (k: number): number => hash(seed + k), floor = wide > 1.9 && w.along(side, x, wide, foot - .3, foot + .3).length > 0, lamp: Behind = { home: 'workshop', lit: .55 + .4 * h(1), hue: [1, .52 + .16 * h(2), .2 + .16 * h(2)], curtain: 0 };
      const bay = (more: Partial<Bay>): void => { bays.push({ col, row: 0, x, y: 0, wide, high, seed, fill: { is: 'wall' }, hung: [], ...more }); }, pipe = { is: 'pipe' as const, x: -wide / 2 + .12, y: 0, wide: .12, high, out: .14, seed: seed + 9 };
      if (floor && open === 2) {
        const k = h(3), board = { is: 'board' as const, x: 0, y: HOLE + .1, wide: wide - .5, high: Math.min(.45, high - HOLE - .12), out: .12, seed: seed + 4, trade: tradeOf(seed + 5), lit: true };
        // of six, one with its light on behind glass; three shutters; a door. Each has a light of its own, so that the band along the floor doesn't break
        if (k < .17) bay({ walk: true, hole: { x: .3, y: .5, wide: wide - .6, high: HOLE - .5 }, fill: { is: 'window', kind: 'wide', behind: lamp }, hung: board.high > .1 ? [board] : [] });
        else if (k < .67) bay({ walk: true, hole: { x: .3, y: 0, wide: wide - .6, high: HOLE }, fill: { is: 'shutter' }, hung: board.high > .1 ? [board] : [] });
        else if (k < .83) bay({ walk: true, hole: { x: wide / 2 - .5, y: 0, wide: 1, high: DOOR }, fill: { is: 'door', lit: .4 + .4 * h(6) }, hung: h(7) < .5 ? [pipe] : [] });
        else bay({ hung: [pipe] });
      } else {
        const k = h(3); if (k < .3) bay({ hung: [pipe] }); else if (open < 2 || high < 3) continue;
        else if (k < .42) bay({ hole: { x: wide / 2 - .45, y: 1.5, wide: .9, high: .9 }, fill: { is: 'window', kind: 'barred', behind: { ...lamp, home: 'kitchen', lit: h(8) < .17 ? lamp.lit : 0, curtain: h(9) } } });
        else if (k < .5) bay({ hung: [{ is: 'airbox', x: 0, y: 1.9, wide: .8, high: .5, out: .4, seed: seed + 10 }] });
      }
    }
    if (bays.length) { const street = bays.some((q) => q.walk); out.push({ id: `${house} foot:${b.x.toFixed(2)},${b.y.toFixed(2)},${b.z.toFixed(2)}:${side.name}`, at: [side.x - Math.cos(side.a) * side.wide / 2 + side.nx * .02, foot, side.z + Math.sin(side.a) * side.wide / 2 + side.nz * .02], turn: side.a * 180 / Math.PI, wide: side.wide, high, deep: .3, seed: b.own, street, free: street ? 1 : 0, reach: 1.2, before: BEFORE, bays }); }
  }
  return out;
}
