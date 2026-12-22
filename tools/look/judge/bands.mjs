// Is a frame as dark as the approved pictures of its hour? (row L1)
//   node tools/look/judge/bands.mjs <hour> <picture.png|jpg>...     hour: dusk, night, deep or noon
//
// Three shares of a frame: average grey, how much of it is nearly black (under 15% grey), and how much is strong colour
// (bright and far from grey). Dusk, night and deep share one band, measured on the nine approved city pictures
// in docs/mockups/both-hands/scenes: 18 to 29% grey, where picture 02 is 17.9. Noon has only one draft picture behind it, so its band is a guess round
// that one. The old day band, for the game that is being replaced, stays in tools/capture/grey.mjs.
import { execFileSync } from 'node:child_process';

export const NEARLY_BLACK = 0.15;
const DARK_CITY = { mean: [0.175, 0.29], dark: [0.20, 0.59], strong: [0, 0.09] };
export const BANDS = { dusk: DARK_CITY, night: DARK_CITY, deep: DARK_CITY, noon: { mean: [0.36, 0.50], dark: [0, 0.10], strong: [0, 0.09] } };

/** The shares of a picture held as rows of 8-bit RGB. */
export function shares(rgb) {
  let sum = 0, dark = 0, strong = 0;
  const limit = Math.floor(NEARLY_BLACK * 255), n = rgb.length / 3;
  for (let i = 0; i < rgb.length; i += 3) {
    const r = rgb[i], g = rgb[i + 1], b = rgb[i + 2], grey = Math.floor((r * 299 + g * 587 + b * 114) / 1000);
    sum += grey;
    if (grey <= limit) dark++;
    const top = Math.max(r, g, b);
    if (top > 128 && (top - Math.min(r, g, b)) / top > 0.6) strong++;
  }
  return { mean: sum / n / 255, dark: dark / n, strong: strong / n };
}

/** What is wrong with a frame's shares for its hour. Empty when nothing is. */
export function faults(read, hour) {
  const band = BANDS[hour];
  if (!band) throw new Error(`no band for ${hour}: ${Object.keys(BANDS).join(', ')}`);
  const pc = (v) => `${(v * 100).toFixed(1)}%`, wrong = [];
  for (const [key, name] of [['mean', 'average grey'], ['dark', 'nearly black'], ['strong', 'strong colour']]) {
    const [low, high] = band[key];
    if (read[key] < low - 5e-4) wrong.push(`${name} ${pc(read[key])}, under ${pc(low)}`);
    if (read[key] > high + 5e-4) wrong.push(`${name} ${pc(read[key])}, over ${pc(high)}`);
  }
  return wrong;
}

/** Any picture ffmpeg can open, at the size it has. */
export function read(file) {
  return shares(execFileSync('ffmpeg', ['-loglevel', 'error', '-i', file, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 28 }));
}

export const say = (r) => `grey ${(r.mean * 100).toFixed(1)}%, nearly black ${(r.dark * 100).toFixed(1)}%, strong colour ${(r.strong * 100).toFixed(1)}%`;

if (process.argv[1] === import.meta.filename) {
  const [hour, ...files] = process.argv.slice(2);
  if (!files.length) { console.error('usage: node tools/look/judge/bands.mjs <dusk|night|deep|noon> <picture>...'); process.exit(2); }
  for (const file of files) {
    const r = read(file), wrong = faults(r, hour);
    if (wrong.length) process.exitCode = 1;
    console.log(`${file.split('/').pop().padEnd(44)} ${say(r)}: ${wrong.length ? `NO. ${wrong.join('; ')}` : 'yes'}`);
  }
}
