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

interface Stroke { path: [number, number][]; /** millimetres */ wide: number; depth: number }

/** The eye and lip cuts have their own rows even on the small mesh.
 * Fit the fine relief to those rows on this person's face, in their
 * existing map. The skin pulls the strokes along with it as it moves. */
export function grooves(m: Partial<HeadMarks>, tile: number): Stroke[] {
  const { lidUp, lidLow, lipLine, mw, yM, zL } = m;
  if (!lidUp || !lidLow || !lipLine || mw == null || yM == null || zL == null) return [];
  const out: Stroke[] = [], age = Math.floor(tile % 6 / 2) * .5;
  const stroke = (path: [number, number][], wide: number, depth: number) => out.push({ path, wide, depth });
  const lip = (gap: number) => lipLine.map(([x, y, z]) => uvAtSkin(x, y + gap, z));
  stroke(lip(0), 2.1, .30);
  stroke(lip(-.009).slice(1, -1), 3.7, .18);
  for (const side of [-1, 1]) {
    const kink = (tile & 1 ? -1 : 1) * side;
    const eye = (row: number[][], shift: number) => row.slice(1, -1).map(([x, y, z], i) => {
      const offset = .00025 * Math.sin(kink + i * 1.72);
      return uvAtSkin(x * side, y + shift + offset, z);
    });
    stroke(eye(lidUp, .0035 + kink * .00041), 2.1, .27);
    stroke(eye(lidLow, -.0037), 1.9, .16 + .1 * age);
    stroke(eye(lidLow, -.0097), 3.6, .06 + .23 * age);
    if (age > 0) {
      const [x, y, z] = lidLow[lidLow.length - 1];
      for (const k of [-1, 1]) stroke([0, .5, 1].map(t => uvAtSkin(side * (x + t * .008),
        y + (.002 * k + .0021 * k * t) - .0012 * t * t, z - t * .008)), 1.6, .14 * age);
    }
    // A hollow from beside the nose toward the outer corner of the
    // mouth. Fade it before it crosses the wet edge of the lip.
    const cheek = [0, .25, .5, .75, 1].map(t => {
      const x = .015 + (mw - .009) * (1 - (1 - t) ** 1.6);
      return uvAtSkin(side * x, yM + .028 - .034 * t, zL - .003 - .009 * t);
    });
    stroke(cheek, 3.6 + .8 * age, .135 + .24 * age);
    // Border of each nose wing and the paired ridges of the philtrum.
    stroke([0, .25, .5, .75, 1].map(t => uvAtSkin(side * (.011 + .0056 * Math.sin(Math.PI * t)),
      yM + .015 + .011 * t, zL + .001)), 2.6, .27);
    stroke([0, .5, 1].map(t => uvAtSkin(side * (.0051 - t * .003), yM + .006 + .009 * t, zL)), 1.6, .095);
  }
  return out;
}

/** A one-millimetre depression would leave no alpha. The painter needs
 * much less than that. Two passes leave a shallow shoulder either side
 * of each recess without blurring across neighbouring features. */
function carve(pen: OffscreenCanvasRenderingContext2D, size: number, marks: Partial<HeadMarks>, tile: number): void {
  const mm = size * (uvAtSkin(0, .001, 0)[1] - uvAtSkin(0, 0, 0)[1]);
  pen.globalCompositeOperation = 'destination-out';
  pen.lineCap = pen.lineJoin = 'round'; pen.strokeStyle = '#000';
  for (const { path, depth, wide } of grooves(marks, tile)) {
    pen.beginPath();
    for (let i = 0; i < path.length; ++i) {
      const [x, y] = path[i];
      if (i) pen.lineTo(x * size, (1 - y) * size); else pen.moveTo(x * size, (1 - y) * size);
    }
    pen.lineWidth = wide * mm * 1.54; pen.globalAlpha = depth * .32; pen.stroke();
    pen.lineWidth = wide * mm * .67; pen.globalAlpha = depth * .69; pen.stroke();
  }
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
export function stain(map: ImageBitmap, tile: number, bitmap: ImageBitmap, marks: Partial<HeadMarks>, body: Painted, relief = false): ImageBitmap {
  const pos = registration(marks);
  if (!pos) return bitmap;
  const size = bitmap.width, cv = new OffscreenCanvas(size, size), pen = cv.getContext('2d');
  if (!pen) return bitmap;
  const [x, y, w, h] = pos, tw = map.width / 4, th = map.height / 3;
  pen.fillStyle = '#ddd'; pen.fillRect(0, 0, size, size);
  pen.drawImage(map, tile % 4 * tw, (tile >> 2) * th, tw, th, x * size, y * size, w * size, h * size);
  pen.globalCompositeOperation = 'multiply';
  pen.drawImage(bitmap, 0, 0);
  if (relief) carve(pen, size, marks, tile);
  const result = cv.transferToImageBitmap();
  bitmap.close();
  // Middle grey in the source is #ddd, so that raised skin can catch a
  // little more light. Restore its linear brightness on the face alone.
  for (let i = body.head[0]; i < body.head[1]; i++) if (body.mat[i] === MAT.face) {
    for (let j = 0; j < 3; j++) body.col[i * 4 + j] *= 1.384;
  }
  return result;
}
