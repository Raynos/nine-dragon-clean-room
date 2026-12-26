// Is a picture of the game black? For the look after each publish (.github/workflows/light.yml): on 24 December 2026 one sheet of signs was too high for the graphics chip, and the city
// stayed black from the first picture on, with a HUD that looked well.
//
//   node tools/light.mjs out/1.png [least]      the mean light of its middle, 0 to 255. Under `least` (20) it ends with 1. Dragon Gate Square has about 80, the black city had 3
//
// Is `first.json` beside it (tools/first-folk.mjs), it is asked as well whether the street's people were there when the cover went. Under FOLK of them, or with somebody made and not drawn, it ends with 1.
// No picture at all ends with 1 as well: light.yml has tried twice by then, and nobody has seen whether the city is black.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { inflateSync } from 'node:zlib';

/** so few of the square's people in his first picture is an empty square. It had none when they came too late */ const FOLK = 4;
/** what is wrong with who stands in the first picture; null: nothing */
export const missesFolk = (folk) => (typeof folk?.drawn !== 'number' || (folk.drawn >= FOLK && folk.drawn >= folk.there) ? null : `only ${folk.drawn} people stand in a new player's first picture (${folk.there} are made), and it has to be all of them, and ${FOLK} at least`);

/** a png as Chrome writes it: 8 bits, red, green, blue and perhaps how solid, not interlaced */
export function pixelsOf(png) {
  const wide = png.readUInt32BE(16), high = png.readUInt32BE(20), [bits, kind, , , laced] = png.subarray(24, 29), n = { 2: 3, 6: 4 }[kind]; if (bits !== 8 || !n || laced) throw new Error(`a png of another kind: ${bits} bits, kind ${kind}`);
  const parts = []; for (let at = 8; at < png.length;) { const size = png.readUInt32BE(at); if (png.toString('latin1', at + 4, at + 8) === 'IDAT') parts.push(png.subarray(at + 8, at + 8 + size)); at += size + 12; }
  const raw = inflateSync(Buffer.concat(parts)), line = wide * n, out = new Uint8Array(line * high);
  for (let y = 0; y < high; y++) {
    const how = raw[y * (line + 1)], from = y * (line + 1) + 1, to = y * line;
    for (let x = 0; x < line; x++) {
      const a = x >= n ? out[to + x - n] : 0, b = y ? out[to + x - line] : 0, c = x >= n && y ? out[to + x - line - n] : 0; let add = 0;
      if (how === 1) add = a; else if (how === 2) add = b; else if (how === 3) add = (a + b) >> 1; else if (how === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); add = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      out[to + x] = raw[from + x] + add;
    }
  }
  return { wide, high, n, out };
}
/** the mean light of the middle: the HUD is round the rim, and it is there in a black picture too */
export function lightOf(png) {
  const { wide, high, n, out } = pixelsOf(png); let sum = 0, k = 0;
  for (let y = Math.floor(high * 0.2); y < high * 0.8; y++) for (let x = Math.floor(wide * 0.2); x < wide * 0.7; x++) { const i = (y * wide + x) * n; sum += 0.299 * out[i] + 0.587 * out[i + 1] + 0.114 * out[i + 2]; k++; }
  return sum / k;
}

if (process.argv[1] && import.meta.filename === process.argv[1]) {
  const [, , file, least = '20'] = process.argv; if (!file) { console.error('usage: node tools/light.mjs <picture.png> [least]'); process.exit(2); }
  const list = join(dirname(file), 'first.json'), folk = existsSync(list) ? JSON.parse(readFileSync(list, 'utf8')) : null, empty = missesFolk(folk); console.log(`people in the first picture: ${folk ? JSON.stringify(folk) : 'nobody has counted'}`); if (empty) { console.log(`::error title=The square is empty::${empty}`); process.exitCode = 1; }
  if (!existsSync(file)) { console.log(`::error title=No first picture::${file} was not drawn, not at the second try either, so nobody has seen whether the city is black`); process.exit(1); }
  const light = lightOf(readFileSync(file)); console.log(`the mean light of the first picture: ${light.toFixed(1)}, and ${least} is the least`);
  if (light < Number(least)) { console.log('::error title=The city is black::The first picture of the game is as good as black, and it is public'); process.exit(1); }
}
