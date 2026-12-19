// Makes what the game plays from what was recorded: for every line of src/audio/voices/lines.ts its mouth tracks
// and lengths, and the compressed clips. The repo keeps only a couple of demo clips: those already in clips/ are
// made again, and any named here are added.
//   node v2/tools/voice/build.mjs [line.take ...]        (take counts from 1; train.mjs must have run once)
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { LINES } from '../../src/audio/voices/lines.ts';
import { mouthTrack } from './mouth.mjs';

const FROM = process.env.VOICES ?? join(homedir(), '.cache', 'nine-dragon-voices');
const TO = join(import.meta.dirname, '../../src/audio/voices');
/** AAC, one channel: plays on every iPhone, and starts on its first sample (MP3 comes 13 ms late) */
const KBPS = 48;
/** every clip is brought to this loudness (LUFS), never over this peak (dB) */
const LOUD = -19, PEAK = -1.5;

const ff = (...a) => execFileSync('ffmpeg', ['-hide_banner', '-nostats', '-y', ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
function measure(file) {
  const r = execFileSync('bash', ['-c', 'ffmpeg -hide_banner -nostats -i "$1" -af ebur128=peak=true -f null - 2>&1', '-', file], { encoding: 'utf8' });
  const all = r.slice(r.lastIndexOf('Summary:'));
  return { loud: +/I:\s+(-?[\d.]+) LUFS/.exec(all)[1], peak: +/Peak:\s+(-?[\d.]+) dBFS/.exec(all)[1] };
}

for (const d of ['tracks', 'clips']) mkdirSync(join(TO, d), { recursive: true });
const clips = new Set([...readdirSync(join(TO, 'clips')).map((f) => f.replace(/\.m4a$/, '')), ...process.argv.slice(2)]);
const lengths = {}, guessed = new Set();
let bytes = 0, seconds = 0, tracks = 0, missing = 0;
for (const [id, line] of Object.entries(LINES)) line.takes.forEach((take, i) => {
  const key = `${id}.${i + 1}`, src = join(FROM, `${take}.wav`);
  if (!existsSync(src)) { missing++; console.log(`${key}: no recording at ${src}`); return; }
  const { track, words } = mouthTrack(src, line.text, line.lang, guessed), json = JSON.stringify(track);
  lengths[key] = [track.length, ...track.words];
  tracks += json.length;
  writeFileSync(join(TO, 'tracks', `${key}.json`), json + '\n');
  if (clips.has(key)) {
    const { loud, peak } = measure(src), gain = Math.min(LOUD - loud, PEAK - peak), out = join(TO, 'clips', `${key}.m4a`);
    ff('-i', src, '-ac', '1', '-af', `volume=${gain.toFixed(2)}dB`, '-c:a', 'aac_at', '-b:a', `${KBPS}k`, '-map_metadata', '-1', '-movflags', '+faststart', out);
    bytes += statSync(out).size; seconds += track.length;
  }
  console.log(`${key}: ${track.length.toFixed(1)} s, ${track.keys.length} keys, ${json.length} bytes${clips.has(key) ? ', clip' : ''}, ${words.length} words`);
});
writeFileSync(join(TO, 'lengths.json'), `{\n${Object.entries(lengths).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
if (seconds) console.log(`clips: ${(bytes / 1e6 / seconds * 60).toFixed(2)} MB a minute`);
console.log(`tracks: ${Math.round(tracks / Math.max(1, Object.keys(lengths).length))} bytes a line${missing ? `; ${missing} recordings missing` : ''}`);
if (guessed.size) console.log(`worked out from their spelling, look at them (lexicon.en.txt): ${[...guessed].join(' ')}`);
