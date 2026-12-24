// The houses that a district draws out of a baked file (src/districts/<id>/towers.bin, src/look/towers/shipped.ts), as boxes in city metres. No picture is needed for it,
// so a test that asks what one sees can ask for them too: the page alone draws them, and for the tests they were not there (378 of them lost their bodies that way).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import type { Solid } from '../../src/core/place';

const DIR = 'src/districts';
/** the districts that have such a file */
export const withHouses = (): string[] => readdirSync(DIR).filter((id) => existsSync(`${DIR}/${id}/towers.bin`));
/** laid out as in src/look/towers/mesh.ts, `Packed`: all places, then all sizes, the lamps, the turns, the colours */
export function housesOf(id: string): Solid[] {
  const file = `${DIR}/${id}/towers.bin`; if (!existsSync(file)) return []; const raw = readFileSync(file), bytes = raw[0] === 0x1f && raw[1] === 0x8b ? gunzipSync(raw) : raw, view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const lists = JSON.parse(readFileSync(`${DIR}/${id}/towers.json`, 'utf8')) as Record<string, readonly { n: number; span: number; wide: number }[]>, out: Solid[] = []; let from = 0;
  for (const { n, span, wide } of Object.values(lists).flat()) {
    const at = (i: number, k: number): number => view.getInt16(from + (i * 4 + k) * 2, true) / 32767 * span, size = (i: number, k: number): number => view.getUint16(from + (n + i) * 8 + k * 2, true) / 65535 * wide, turn = (i: number, k: number): number => view.getInt16(from + n * 24 + i * 4 + k * 2, true) / 32767;
    for (let i = 0; i < n; i++) { const t = Math.atan2(turn(i, 1), turn(i, 0)) / -2; out.push({ tone: 'wall', x: at(i, 0), y: at(i, 1), z: at(i, 2), hx: size(i, 0), hy: size(i, 1), hz: size(i, 2), rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }); }
    from += n * 36;
  }
  if (from !== bytes.byteLength) throw new Error(`${file}: ${bytes.byteLength} bytes, ${from} read; has its layout changed?`); return out;
}
/** does a point lie in one of them, or within `near` metres of it? */
export function inHouse(houses: readonly Solid[], x: number, y: number, z: number, near = 0): boolean {
  return houses.some((b) => { const t = 2 * Math.atan2(b.rot!.y, b.rot!.w), c = Math.cos(t), s = Math.sin(t), dx = x - b.x, dz = z - b.z; return Math.abs(y - b.y) <= b.hy + near && Math.abs(dx * c - dz * s) <= b.hx + near && Math.abs(dx * s + dz * c) <= b.hz + near; });
}
