// The brightness check: is a frame as light as the day paintings are?
//   node tools/capture/grey.mjs <picture.png>...
// Two numbers of a frame, both of its grey (0.299 R + 0.587 G + 0.114 B of the picture as shown, 0 to 255):
//   mean grey, as a share of white: wanted 31 to 42 %
//   the share of the frame under 15 % grey ("nearly black"): wanted 3 to 15 %
// The band is that of the sixty day paintings in docs/mockups/day/. Measure at 402x874 and at 1440x900, with the
// frame as the player has it: no building taken away for the number.
// PNG only (8 bits, RGB or RGBA, not interlaced: what a browser's screenshot is), so nothing is installed for it.
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

export const BAND = { mean: [0.31, 0.42], dark: [0.03, 0.15], under: 0.15 };

/** @param {Buffer} png @returns {{ mean: number, dark: number, ok: boolean, w: number, h: number }} */
export function grey(png) {
  if (png.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG');
  let at = 8, w = 0, h = 0, bpp = 0;
  const data = [];
  while (at < png.length) {
    const len = png.readUInt32BE(at), type = png.toString('latin1', at + 4, at + 8), body = png.subarray(at + 8, at + 8 + len);
    if (type === 'IHDR') {
      w = body.readUInt32BE(0); h = body.readUInt32BE(4);
      const depth = body[8], colour = body[9], lace = body[12];
      if (depth !== 8 || (colour !== 2 && colour !== 6) || lace) throw new Error(`a PNG of ${depth} bits, colour type ${colour}, interlace ${lace}: not read here`);
      bpp = colour === 6 ? 4 : 3;
    } else if (type === 'IDAT') data.push(body);
    else if (type === 'IEND') break;
    at += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(data)), line = w * bpp, cur = Buffer.alloc(line), prev = Buffer.alloc(line);
  const limit = Math.floor(BAND.under * 255);
  let sum = 0, dark = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[y * (line + 1)], src = y * (line + 1) + 1;
    for (let i = 0; i < line; i++) {
      const a = i >= bpp ? cur[i - bpp] : 0, b = prev[i], c = i >= bpp ? prev[i - bpp] : 0, x = raw[src + i];
      let v = x;
      if (f === 1) v = x + a;
      else if (f === 2) v = x + b;
      else if (f === 3) v = x + ((a + b) >> 1);
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v = x + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); }
      cur[i] = v & 255;
    }
    for (let i = 0; i < line; i += bpp) {
      const g = Math.floor((cur[i] * 299 + cur[i + 1] * 587 + cur[i + 2] * 114) / 1000);
      sum += g;
      if (g <= limit) dark++;
    }
    cur.copy(prev);
  }
  const mean = sum / (w * h) / 255, share = dark / (w * h);
  return { mean, dark: share, ok: mean >= BAND.mean[0] && mean <= BAND.mean[1] && share >= BAND.dark[0] && share <= BAND.dark[1], w, h };
}

/** one line for a report */
export function greyLine(g) {
  const pc = (v) => (v * 100).toFixed(1);
  return `mean grey ${pc(g.mean)}% (${BAND.mean[0] * 100} to ${BAND.mean[1] * 100}), under ${BAND.under * 100}% grey ${pc(g.dark)}% (${BAND.dark[0] * 100} to ${BAND.dark[1] * 100}): ${g.ok ? 'PASS' : 'FAIL'}`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let bad = 0;
  for (const f of process.argv.slice(2)) {
    const g = grey(readFileSync(f));
    if (!g.ok) bad++;
    console.log(`${f.split('/').pop()} ${g.w}x${g.h}: ${greyLine(g)}`);
  }
  process.exit(bad ? 1 : 0);
}
