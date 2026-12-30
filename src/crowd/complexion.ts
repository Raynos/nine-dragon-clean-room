// The same hand-painted skin as the speaking parts, registered to a
// resident's eyes and mouth. Burn it into the existing texture once, on the
// worker. The street still has one draw and one face texture per person.
import { MAT } from '../hero/geo';
import { uvAtSkin, uvU, type HeadMarks } from '../hero/head';

export const complexion = (age: number, sex: number, variation: number): number =>
  age < 18 ? -1 : (sex >= .5 ? 6 : 0) + (age < 32 ? 0 : age < 60 ? 2 : 4) + (variation & 1);

// The authoring pass retains just the middle 62% of the cylindrical map.
// Account for that crop when locating the two eyes, 63 mm apart, on it.
const halfEyes = (uvU(Math.asin(31.5 / 82.31)) - .5) / .62;

/** The eyes and lip seam are rows 60 and 128 of 176 mm in tools/faces/market.mjs. */
export function registration({ ex, ey, ez, R, yM }: Partial<HeadMarks>): [number, number, number, number] | null {
  if (ex == null || ey == null || ez == null || R == null || yM == null) return null;
  const [u, v] = uvAtSkin(ex, ey, ez + R);
  const width = (u - .5) / halfEyes, line = (v - uvAtSkin(0, yM, 0)[1]) / 68;
  return [.5 - width / 2, 1 - v - line * 60, width, line * 176];
}

let pending: Promise<ImageBitmap | null> | undefined;
async function read(): Promise<ImageBitmap | null> {
  // In a slow or disconnected street keep the resident's own painted face.
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 1500);
  try {
    const url = new URL('../faces/heads/market.webp', import.meta.url);
    const r = await fetch(url, { signal: stop.signal });
    return r.ok ? await createImageBitmap(await r.blob()) : null;
  } catch { return null; }
  finally { clearTimeout(timer); }
}
export const skinDetails = (): Promise<ImageBitmap | null> | null =>
  typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined' ? null : pending ??= read();

interface Painted { head: readonly [number, number]; mat: ArrayLike<number>; col: number[] | Float32Array }
export function stain(map: ImageBitmap, tile: number, bitmap: ImageBitmap, marks: Partial<HeadMarks>, body: Painted): ImageBitmap {
  const pos = registration(marks);
  if (!pos) return bitmap;
  const size = bitmap.width, cv = new OffscreenCanvas(size, size), pen = cv.getContext('2d');
  if (!pen) return bitmap;
  const [x, y, w, h] = pos, tw = map.width / 4, th = map.height / 3;
  pen.fillStyle = '#ddd'; pen.fillRect(0, 0, size, size);
  pen.drawImage(map, tile % 4 * tw, (tile >> 2) * th, tw, th, x * size, y * size, w * size, h * size);
  pen.globalCompositeOperation = 'multiply';
  pen.drawImage(bitmap, 0, 0);
  const result = cv.transferToImageBitmap();
  bitmap.close();
  // Middle grey in the source is #ddd, so that raised skin can catch a
  // little more light. Restore its linear brightness on the face alone.
  for (let i = body.head[0]; i < body.head[1]; i++) if (body.mat[i] === MAT.face) {
    for (let j = 0; j < 3; j++) body.col[i * 4 + j] *= 1.384;
  }
  return result;
}
