// The rock behind Station Road: the city draws its hill in one plain grey. A thin face of the shared rock (look/green/cliff.ts, its sheet and material) lies
// close before it, so that nothing reaches into the cliff stair's landings; what is solid stays the city's own.
import { standsOut, type Rock } from '../../look/green/cliff';
import form from '../../look/green/rock-form.json';
import { turned } from './plan';

/** where the hill's face stands at 251 m, from south to north (x, z), measured in city 54ab8281; and how far it leans back for each metre up */
const LINE = [[208.5, 28], [207.25, 24], [206, 20], [204.75, 16], [203.5, 12], [202, 8], [200.75, 4], [199.25, 0], [197.75, -4], [196, -8], [194.5, -12], [192.75, -16], [192, -20], [190.5, -24], [189.75, -28], [188.75, -32], [187.75, -36], [187.25, -40], [186, -44], [184, -48], [181.25, -52]] as const, LEAN = .061;
/** metres: its foot and its top, how close the squares are, and how far it stands before the hill at least, and at most more */
const LOW = 250, HIGH = 296, STEP = 1, BEFORE = .7, OUT = .45;
/** the mouth of the railway's tunnel stays open */
const MOUTH = { z0: -3.6, z1: 2.2, y0: 277.4, y1: 284.8 } as const;

export function rockface(rock: Rock): void {
  const run = [0]; for (let i = 1; i < LINE.length; i++) run.push(run[i - 1]! + Math.hypot(LINE[i]![0] - LINE[i - 1]![0], LINE[i]![1] - LINE[i - 1]![1]));
  const long = run.at(-1)!, cols = Math.round(long / STEP), rough = standsOut({ seed: 24, wide: long, high: HIGH - LOW, near: 1, lean: 0 }), nx = -(LINE[0]![1] - LINE.at(-1)![1]) / long, nz = (LINE[0]![0] - LINE.at(-1)![0]) / long, flat = Math.hypot(nx, nz);
  const at = (u: number, y: number): [number, number, number] => {
    let i = 0; while (i < LINE.length - 2 && run[i + 1]! < u) i++; const t = (u - run[i]!) / (run[i + 1]! - run[i]!), a = LINE[i]!, b = LINE[i + 1]!, out = BEFORE + OUT * Math.min(1, Math.max(0, (rough(u - long / 2, y - LOW) + .7) / 3));
    return [a[0] + (b[0] - a[0]) * t + Math.max(0, y - 251) * LEAN + nx / flat * out, y, a[1] + (b[1] - a[1]) * t + nz / flat * out];
  };
  // from the top down; below the sheet's first half its lower half comes again and again, with a row of its own where it begins
  const rows: { y: number; v: number; cut?: true }[] = [], loop = 1 - form.half; let v = 0; for (let y = HIGH; y > LOW - .01; y -= STEP) { rows.push({ y, v }); v += STEP / form.high; if (v > 1) { v -= loop; rows.push({ y: y - STEP, v: v + loop }, { y: y - STEP, v, cut: true }); v += STEP / form.high; y -= STEP; } }
  let was: { y: number; ids: number[] } | null = null;
  for (const { y, v: down, cut } of rows) {
    const ids = Array.from({ length: cols + 1 }, (_, i) => { const u = i / cols * long, a = at(Math.min(long, u + .5), y), b = at(Math.max(0, u - .5), y), c = at(u, y + .5), d = at(u, y - .5), p = [a[0] - b[0], a[1] - b[1], a[2] - b[2]] as const, q = [c[0] - d[0], c[1] - d[1], c[2] - d[2]] as const, n: [number, number, number] = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], l = Math.hypot(...n) * (n[0] < 0 ? 1 : -1); return rock.point(at(u, y), [n[0] / l, n[1] / l, n[2] / l], u / form.wide, down); });
    if (was && !cut) for (let i = 0; i < cols; i++) { const [, , z] = at((i + .5) / cols * long, y); if (z > MOUTH.z0 && z < MOUTH.z1 && was.y > MOUTH.y0 && y < MOUTH.y1) continue; rock.tri(was.ids[i]!, ids[i + 1]!, ids[i]!); rock.tri(was.ids[i]!, was.ids[i + 1]!, ids[i + 1]!); }
    was = { y, ids };
  }
}

/** The face is not solid, so the lens would slip in behind it and see the plain hill. This keeps it out, as high as one gets here */
export const rockLens = (): { x: number; y: number; z: number; hx: number; hy: number; hz: number; rot: ReturnType<typeof turned> }[] => LINE.slice(1).flatMap((b, i) => {
  const a = LINE[i]!, dx = b[0] - a[0], dz = b[1] - a[1], long = Math.hypot(dx, dz), thick = .5, out = BEFORE + OUT - thick / 2, rise = 4; // (nx, nz) = (dz, -dx) / long points to the road
  return [0, 1, 2, 3].map((n) => { const y = LOW + rise * (n + .5), back = Math.max(0, y - 251) * LEAN; return { x: (a[0] + b[0]) / 2 + back + dz / long * out, y, z: (a[1] + b[1]) / 2 - dx / long * out, hx: long / 2, hy: rise / 2, hz: thick / 2, rot: turned(Math.atan2(-dz, dx) * 180 / Math.PI) }; });
});
