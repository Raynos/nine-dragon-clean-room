// Project our authored skin onto the street's UVs. The residents keep
// their own landmarks, eyelids, eyebrow paint, hairline and skin colour.
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const dir = 'src/faces/heads';
const subjects = ['runner', 'nam', 'porter', 'watchman', 'cook', 'roofer', 'carrier', 'lin', 'fishmonger', 'neighbour', 'tea-seller', 'mrs-fong'];
const temp = mkdtempSync(resolve(tmpdir(), 'market-'));
const basis = 'node_modules/three/examples/jsm/libs/basis/basis_transcoder';
copyFileSync(basis + '.js', temp + '/basis.cjs');
const B = await createRequire(import.meta.url)(temp + '/basis.cjs')({ wasmBinary: readFileSync(basis + '.wasm') });
B.initializeBasis();
function read(file) {
  const tex = new B.KTX2File(new Uint8Array(readFileSync(file)));
  try {
    if (!tex.startTranscoding()) throw new Error(file);
    const data = new Uint8Array(tex.getImageTranscodedSizeInBytes(0, 0, 0, 13));
    if (!tex.transcodeImage(data, 0, 0, 0, 13, 0, -1, -1)) throw new Error(file);
    return { data, w: tex.getWidth(), h: tex.getHeight() };
  } finally { tex.close(); tex.delete(); }
}
const W = 384, H = 448, cols = 4, tw = 320, th = 272;
const out = new Uint8ClampedArray(tw * th * 3 * subjects.length);
function paint(who, tile) {
  const root = dir + '/' + who + '/';
  const {eyes: [A, D], lips, parts: { close: part }} = JSON.parse(readFileSync(root + 'head.json', 'utf8'));
  const raw = readFileSync(root + 'close.bin'), tex = read(root + 'color.ktx2');
  const from = (T, [at, n]) => new T(raw.buffer, raw.byteOffset + at, n);
  const index = from(Uint16Array, part.index), xy = from(Int16Array, part.place), uv = from(Uint16Array, part.uv);
  // Register eye and lip line in a 168 x 204 mm rectangle common to everyone.
  const midX = (A[0] + D[0]) / 2, midY = (A[1] + D[1]) / 2;
  const dx = A[0] - D[0], dy = A[1] - D[1], Sx = 63 / dx, Sy = 68 / (midY - lips.seam[1]), m = part.place[2] / 32767;
  const xyz = Array.from({length: part.points}, (_,i) => {
    const x = xy[i * 3] * m - midX, y = xy[i * 3 + 1] * m - midY - x * dy / dx;
    return { x: W * (.5 + x * Sx / 168), y: H * (81 - y * Sy) / 204, z: xy[i * 3 + 2] * m,
      u: uv[i * 2] * tex.w / 65535, v: uv[i * 2 + 1] * tex.h / 65535 };
  });
  const z = new Float32Array(W * H).fill(-30), skin = new Uint8ClampedArray(W * H * 3);
  for (let i = 0; i < index.length; i += 3) {
    const a = xyz[index[i]], b = xyz[index[i + 1]], c = xyz[index[i + 2]];
    const x0 = Math.max(0, Math.ceil(Math.min(a.x, b.x, c.x))), x1 = Math.min(W - 1, Math.floor(Math.max(a.x, b.x, c.x)));
    const y0 = Math.max(0, Math.ceil(Math.min(a.y, b.y, c.y))), y1 = Math.min(H - 1, Math.floor(Math.max(a.y, b.y, c.y)));
    const bx = b.x - a.x, by = b.y - a.y, cx = c.x - a.x, cy = c.y - a.y, det = bx * cy - cx * by;
    if (Math.abs(det) < 1e-8) continue;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const t = ((x - a.x) * cy - (y - a.y) * cx) / det, s = ((y - a.y) * bx - (x - a.x) * by) / det, w = 1 - t - s;
      if (w < 0 || t < 0 || s < 0) continue;
      const h = a.z * w + b.z * t + c.z * s, n = y * W + x;
      if (h <= z[n]) continue;
      z[n] = h;
      const tx = Math.floor(a.u * w + b.u * t + c.u * s), ty = Math.floor(a.v * w + b.v * t + c.v * s);
      const k = (ty * tex.w + tx) * 4;
      for (let j = 0; j < 3; j++) skin[n * 3 + j] = tex.data[k + j];
    }
  }
  transfer(skin, z, tile);
}

const smooth = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
function transfer(skin, z, tile) {
  // Remove each head's broad tone, retaining capillaries, pores, freckles,
  // age lines and stubble. No baked eyes or painted duplicate lip edges.
  const n = skin.length, detail = new Float32Array(n);
  const mean = [0, 0, 0]; let count = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, X = Math.abs((x / W - .5) * 168), Y = y / H * 204 - 81;
    if (z[i] < -26 || X > 55 || Y < -37 || Y > 93) continue;
    for (let k = 0; k < 3; k++) mean[k] += skin[i * 3 + k];
    count++;
  }
  const avg = mean.map(x => x / count);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, X = Math.abs((x / W - .5) * 168), Y = y / H * 204 - 81;
    if (z[i] <= -29) continue;
    const nose = Math.hypot(X / 18, (Y - 38) / 11);
    const brow = Math.hypot((X - 32) / 25, (Y + 16) / 8);
    const eye = Math.hypot((X - 31) / 20, Y / 8.8), lip = Math.hypot(X / 26, (Y - 68) / 10);
    const parts = smooth(.85, 1.34, Math.min(brow, lip, nose)) * smooth(.86, 1.67, eye);
    const edge = smooth(65, 45, X) * smooth(-54, -36, Y) * smooth(110, 87, Y) * smooth(-26, -5, z[i]);
    const young = tile % 6 < 2, soft = smooth(8, 26, Y) * smooth(62, 37, Y);
    const weight = parts * edge * (young ? .61 + .36 * soft : .87 + .13 * soft);
    for (let k = 0; k < 3; k++) {
      let sum = 0;
      for (let iy = -6; iy <= 6; iy += 3) for (let ix = -6; ix <= 6; ix += 3)
        sum += skin[(i + iy * W + ix) * 3 + k] || avg[k];
      const c = skin[i * 3 + k];
      detail[i * 3 + k] = weight * ((c - sum / 25) * 1.15 + (c - avg[k]) * .63);
    }
  }
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    const to = ((Math.floor(tile / cols) * th + y) * tw * cols + tile % cols * tw + x) * 3;
    const acc = [0,0,0];
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
      // Invert hero/head.ts's cylindrical U. Eye centres are 63 mm apart,
      // at U=.35 and .65 before the 62% crop (see crowd/complexion.ts).
      // V varies linearly with height above the mouth.
      const u = ((x + (a + .5) / 3) / tw - .5) * 1.24;
      const X = Math.sin(Math.PI * u / (3 - 2 * Math.abs(u))) * 82.31;
      const Y = (y + (b + .5) / 3) / th * 176 - 60;
      const from = Math.floor((Y + 81) * H / 204) * W + Math.floor((X / 168 + .5) * W);
      for (let j = 0; j < 3; j++) acc[j] += detail[from * 3 + j];
    }
    for (let j = 0; j < 3; j++) out[to + j] = Math.max(98, 221 + acc[j] / 9);
  }
}
try {
  subjects.forEach(paint);
  const w = tw * cols, h = th * subjects.length / cols;
  writeFileSync(temp + '/market.ppm', Buffer.concat([Buffer.from('P6\n'+ w +' '+ h +'\n255\n'), Buffer.from(out.buffer)]));
  execFileSync('cwebp', ['-q', '89', '-m', '5', '-quiet', temp + '/market.ppm', '-o', process.argv[2] ?? dir + '/market.webp']);
} finally { rmSync(temp, {recursive: true}); }
