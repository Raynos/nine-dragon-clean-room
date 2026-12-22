// Measures sound files, for those who cannot listen: length, loudness, peak, clipping and silences.
//   node tools/sound/measure.mjs file.wav another.m4a ...
import { measure } from './audio.mjs';

const n = (x, d = 1) => (x === null ? '–' : x.toFixed(d)).padStart(6);
console.log('  secs   LUFS   peak   clip   head   tail    gap  file');
for (const file of process.argv.slice(2)) {
  const m = measure(file);
  console.log(`${n(m.secs)} ${n(m.loud)} ${n(m.peak)} ${String(m.clipped).padStart(6)} ${n(m.head, 2)} ${n(m.tail, 2)} ${n(m.gap, 2)}  ${file.split('/').at(-1)}`);
}
