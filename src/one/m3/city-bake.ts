// Only for tools/look/bake-valley.mjs and its test: the city over the roofs of the stair street, dressed with the tower kit. No page loads this.
// Down the street it lies low near by and climbs behind; over the theatre it stands high; at the sides one sees it only between the roofs.
import { vnoise } from '../../core/rng';
import { dice } from '../../look/stand/street';
import { clothe, FLOOR, FRONTS, HOMES, type P3, type Piece } from '../../look/towers/clothe';
import { pack } from '../../look/towers/mesh';
import { awake, shaded } from '../../look/towers/shade';
import { joined } from '../../look/towers/shipped';

/** where he and the lens go: from the street's foot to the sill */
const EYES: readonly P3[] = [[0, -5, 43], [0, -5, 34], [0, -3, 24], [0, -2, 16], [0, 1, 8], [0, 3, 3]];
function city(): Piece[] {
  const r = dice(3103), out: Piece[] = [], one = <T,>(l: readonly T[]): T => l[Math.floor(r() * l.length)];
  /** two to four boxes on each other, `top` the highest roof */
  const tower = (x: number, z: number, wide: number, deep: number, top: number): void => {
    const yaw = (vnoise(x * 0.03 + 5, z * 0.03) - 0.5) * 0.9, dye = one(FRONTS); let y = -30, w = wide / 2, q = deep / 2; const high = Math.max(2, Math.round((top - y) / FLOOR));
    for (let left = high, first = true; left > 0; first = false) { const n = Math.min(left, first ? Math.ceil(high * (0.45 + r() * 0.35)) : 2 + Math.floor(r() * 5)); out.push({ x: x + (first ? 0 : (r() - 0.5) * 2), y: y + n * FLOOR / 2, z: z + (first ? 0 : (r() - 0.5) * 2), hx: w, hy: n * FLOOR / 2, hz: q, yaw, kind: HOMES, hue: first || r() < 0.6 ? dye : one(FRONTS) }); y += n * FLOOR; left -= n; w *= 0.72 + r() * 0.26; q *= 0.72 + r() * 0.26; }
  };
  /** a row across the street's line: how far out, how wide its houses, its lowest and highest roofs, and the share of lots left empty */
  const row = (z: number, step: number, low: number, high: number, gaps: number): void => { const half = 24 + Math.abs(z) * 0.75; for (let x = -half; x < half; x += step * (0.8 + r() * 0.5)) { if (r() < gaps) continue; const hill = vnoise(x * 0.035 + 40, z * 0.03 + 8); tower(x, z + (r() - 0.5) * step * 0.4, step * (0.62 + r() * 0.35), step * (0.6 + r() * 0.3), low + (high - low) * hill * (0.6 + r() * 0.6)); } };
  row(60, 8, 0, 9, 0.12); row(72, 10, 4, 20, 0.15); row(88, 13, 8, 36, 0.2); row(110, 16, 14, 54, 0.22); row(142, 22, 20, 84, 0.25);
  row(-22, 11, 9, 20, 0.2); row(-38, 14, 14, 38, 0.25); row(-62, 19, 20, 66, 0.3);
  for (const a of [-1, 1]) for (const [out0, low, high, gaps] of [[19, 6, 20, 0.45], [34, 12, 42, 0.35]] as const) for (let z = -8; z < 52; z += 11 + r() * 4) if (r() > gaps) tower(a * (out0 + r() * 4), z, 7 + r() * 3, 8 + r() * 3, low + (high - low) * r());
  return out;
}
export function bake() {
  const own = city(), all = shaded([...own, ...clothe(own, EYES, { near: 45, reach: 110, clear: 5, down: 60, up: 90, seed: 'over the stair' })], own, { sun: [0.2, 1, 0.3], dull: 0.25, least: 0.4 }).filter((b) => b.z - b.hz > 53.5 || b.z + b.hz < -11 || Math.abs(b.x) - b.hx > 11.6);
  return { ...joined({ awake: pack(all.filter(awake), EYES), asleep: pack(all.filter((b) => !awake(b)), EYES) }), blocks: all };
}
