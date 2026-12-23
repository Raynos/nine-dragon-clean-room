// A thin face of the gorge's rock (cliff.ts) close before the hill, wherever a district would show it in the city's one plain grey. What is solid stays the
// city's own; where its hill stands is measured once for each place, along a line at its foot.
import { standsOut, type Rock } from './cliff';
import form from './rock-form.json';

export interface Face {
  /** where the hill's face stands at the height `foot` (x, z), so that the open side lies to the left of whoever walks along it */ line: readonly (readonly [number, number])[]; foot: number;
  /** how far it leans back for each metre up (x, z) */ lean: readonly [number, number]; low: number; high: number; seed: number;
  /** what is left out: the middle of a square's lower side, and the height of its upper one */ open?: (at: readonly [number, number, number], top: number) => boolean;
}
/** metres: how close the squares are, and how far it stands before the hill at least, and at most more */
const STEP = 1, BEFORE = .7, OUT = .45;

export function rockface(rock: Rock, { line: LINE, low: LOW, high: HIGH, foot, lean, seed, open }: Face): void {
  const run = [0]; for (let i = 1; i < LINE.length; i++) run.push(run[i - 1]! + Math.hypot(LINE[i]![0] - LINE[i - 1]![0], LINE[i]![1] - LINE[i - 1]![1]));
  const long = run.at(-1)!, cols = Math.round(long / STEP), rough = standsOut({ seed, wide: long, high: HIGH - LOW, near: 1, lean: 0 }), nx = -(LINE[0]![1] - LINE.at(-1)![1]) / long, nz = (LINE[0]![0] - LINE.at(-1)![0]) / long, flat = Math.hypot(nx, nz);
  const at = (u: number, y: number): [number, number, number] => {
    let i = 0; while (i < LINE.length - 2 && run[i + 1]! < u) i++; const t = (u - run[i]!) / (run[i + 1]! - run[i]!), a = LINE[i]!, b = LINE[i + 1]!, out = BEFORE + OUT * Math.min(1, Math.max(0, (rough(u - long / 2, y - LOW) + .7) / 3));
    return [a[0] + (b[0] - a[0]) * t + Math.max(0, y - foot) * lean[0] + nx / flat * out, y, a[1] + (b[1] - a[1]) * t + Math.max(0, y - foot) * lean[1] + nz / flat * out];
  };
  // from the top down; below the sheet's first half its lower half comes again and again, with a row of its own where it begins
  const rows: { y: number; v: number; cut?: true }[] = [], loop = 1 - form.half; let v = 0; for (let y = HIGH; y > LOW - .01; y -= STEP) { rows.push({ y, v }); v += STEP / form.high; if (v > 1) { v -= loop; rows.push({ y: y - STEP, v: v + loop }, { y: y - STEP, v, cut: true }); v += STEP / form.high; y -= STEP; } }
  let was: { y: number; ids: number[] } | null = null;
  for (const { y, v: down, cut } of rows) {
    const ids = Array.from({ length: cols + 1 }, (_, i) => { const u = i / cols * long, a = at(Math.min(long, u + .5), y), b = at(Math.max(0, u - .5), y), c = at(u, y + .5), d = at(u, y - .5), p = [a[0] - b[0], a[1] - b[1], a[2] - b[2]] as const, q = [c[0] - d[0], c[1] - d[1], c[2] - d[2]] as const, n: [number, number, number] = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], l = Math.hypot(...n) * (n[0] * nx + n[2] * nz > 0 ? 1 : -1); return rock.point(at(u, y), [n[0] / l, n[1] / l, n[2] / l], u / form.wide, down); });
    if (was && !cut) for (let i = 0; i < cols; i++) { if (open?.(at((i + .5) / cols * long, y), was.y)) continue; rock.tri(was.ids[i]!, ids[i + 1]!, ids[i]!); rock.tri(was.ids[i]!, was.ids[i + 1]!, ids[i + 1]!); }
    was = { y, ids };
  }
}

/** The face is not solid, so the lens would slip in behind it and see the plain hill. This keeps it out, `rows` times 4 m up from its foot */
export const rockLens = ({ line, low, foot, lean }: Face, rows = 4): { x: number; y: number; z: number; hx: number; hy: number; hz: number; rot: { x: number; y: number; z: number; w: number } }[] => line.slice(1).flatMap((b, i) => {
  const a = line[i]!, dx = b[0] - a[0], dz = b[1] - a[1], long = Math.hypot(dx, dz), thick = .5, out = BEFORE + OUT - thick / 2, rise = 4, yaw = Math.atan2(-dz, dx) / 2; // (dz, -dx) / long points to the open side
  return Array.from({ length: rows }, (_, n) => { const y = low + rise * (n + .5), back = Math.max(0, y - foot); return { x: (a[0] + b[0]) / 2 + back * lean[0] + dz / long * out, y, z: (a[1] + b[1]) / 2 + back * lean[1] - dx / long * out, hx: long / 2, hy: rise / 2, hz: thick / 2, rot: { x: 0, y: Math.sin(yaw), z: 0, w: Math.cos(yaw) } }; });
});
