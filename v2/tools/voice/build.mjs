// Makes what the game plays from what was recorded: for every line of src/audio/voices/lines.ts its mouth tracks
// and lengths, and the compressed clips. All clips go to STORE, outside the repo, each with a stamp of its sound in its
// name; ship.ts takes them from there. The repo keeps only a few demo clips: those already in clips/ are made again, and
// any named here are added. A take whose recording, text and tools are as they were is left as it is.
// So: put a new recording in its place, run this, done.
//   node v2/tools/voice/build.mjs [line.take ...]        (take counts from 1; train.mjs must have run once)
//   node v2/tools/voice/build.mjs --repo                 also put every clip in v2/voices/, to be committed: a build made
//                                                        elsewhere then has them. Once that folder is there it is kept up
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { line, LINES } from '../../src/audio/voices/lines.ts';
import { mouthTrack } from './mouth.mjs';
import { makeClip } from './level.mjs';
import { CACHE } from './words.mjs';

const FROM = process.env.VOICES ?? join(homedir(), '.cache', 'nine-dragon-voices');
const STORE = process.env.VOICE_STORE ?? join(homedir(), '.cache', 'nine-dragon-voices', 'built');
const REPO = join(import.meta.dirname, '../../voices');
const TO = join(import.meta.dirname, '../../src/audio/voices');
for (const d of [join(TO, 'tracks'), join(TO, 'clips'), STORE]) mkdirSync(d, { recursive: true });
const hash = (...parts) => { const h = createHash('sha256'); for (const p of parts) h.update(p); return h.digest('hex').slice(0, 8); };
const read = (f, or) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : or);
// what a take was last made from: its recording, its words, and everything that makes it
const tool = (...names) => names.map((f) => readFileSync(join(import.meta.dirname, f)));
const clipper = hash(...tool('level.mjs')), maker = hash(...tool('mouth.mjs', 'hmm.mjs', 'sound.mjs', 'words.mjs', 'rules.en.mjs', 'lexicon.en.txt', 'lexicon.own.txt'), ...['en.json', 'zh.json'].map((f) => join(CACHE, f)).filter(existsSync).map((f) => readFileSync(f)));
const made = read(join(STORE, 'made.json'), {}), demo = new Set([...readdirSync(join(TO, 'clips')).map((f) => f.replace(/\.m4a$/, '')), ...process.argv.slice(2)]);
const lengths = {}, stamps = {}, guessed = new Set(), bad = [];
let bytes = 0, seconds = 0, tracks = 0, fresh = 0;
const missing = [];
for (const id of Object.keys(LINES)) line(id).takes.forEach((take, i) => {
  const l = line(id), key = `${id}.${i + 1}`, src = join(FROM, `${take}.wav`), trackFile = join(TO, 'tracks', `${key}.json`);
  if (!existsSync(src)) { missing.push(key); return; }
  const wav = readFileSync(src), forMouth = hash(wav, l.text, l.lang, maker), forClip = hash(wav, clipper), was = made[key];
  let stamp = was?.stamp, said = '';
  // (the list is shared by every checkout, the track is not: after a merge it may be an older one)
  if (was?.mouth !== forMouth || !existsSync(trackFile) || was.track !== hash(readFileSync(trackFile))) {
    let r;
    try { r = mouthTrack(src, l.text, l.lang, guessed); } catch (e) { bad.push(`${key}: ${e.message}`); return; }
    writeFileSync(trackFile, JSON.stringify(r.track) + '\n');
    said += ` ${r.track.length.toFixed(1)} s, ${r.track.keys.length} keys, ${r.words.length} words`;
  }
  if (was?.clip !== forClip || !existsSync(join(STORE, `${key}.${stamp}.m4a`))) {
    const tmp = join(STORE, `${key}.new.m4a`), { gain, gated, limited } = makeClip(src, tmp);
    stamp = hash(readFileSync(tmp));
    for (const f of readdirSync(STORE)) if (f.startsWith(`${key}.`) && f !== `${key}.new.m4a`) rmSync(join(STORE, f));
    renameSync(tmp, join(STORE, `${key}.${stamp}.m4a`));
    said += ` clip ${gain > 0 ? '+' : ''}${gain.toFixed(0)} dB${gated ? ', hiss held down' : ''}${limited ? ', peaks held' : ''}`;
  }
  if (said) { fresh++; console.log(`${key}:${said}`); }
  made[key] = { mouth: forMouth, track: hash(readFileSync(trackFile)), clip: forClip, stamp };
  // (kept as it goes: a stopped run is not lost)
  if (fresh % 10 === 9) writeFileSync(join(STORE, 'made.json'), JSON.stringify(made));
  const clip = join(STORE, `${key}.${stamp}.m4a`);
  const track = read(trackFile);
  lengths[key] = [track.length, ...track.words]; stamps[key] = stamp;
  bytes += statSync(clip).size; seconds += track.length; tracks += statSync(trackFile).size;
  if (demo.has(key)) copyFileSync(clip, join(TO, 'clips', `${key}.m4a`));
});
// a take that is no longer said leaves nothing behind
const known = new Set(Object.keys(LINES).flatMap((id) => line(id).takes.map((_, i) => `${id}.${i + 1}`)));
for (const f of readdirSync(join(TO, 'tracks'))) if (!known.has(f.replace(/\.json$/, ''))) rmSync(join(TO, 'tracks', f));
for (const key of Object.keys(made)) if (!known.has(key)) { rmSync(join(STORE, `${key}.${made[key].stamp}.m4a`), { force: true }); delete made[key]; }
if (process.argv.includes('--repo') || existsSync(REPO)) {
  const want = new Set(Object.entries(stamps).map(([k, s]) => `${k}.${s}.m4a`));
  mkdirSync(REPO, { recursive: true });
  for (const f of readdirSync(REPO)) if (f.endsWith('.m4a') && !want.has(f)) rmSync(join(REPO, f));
  for (const f of want) if (!existsSync(join(REPO, f))) copyFileSync(join(STORE, f), join(REPO, f));
  console.log(`${want.size} clips in ${REPO}`);
}
const list = (o) => `{\n${Object.entries(o).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`;
writeFileSync(join(STORE, 'made.json'), list(made));
writeFileSync(join(TO, 'lengths.json'), list(lengths)); writeFileSync(join(TO, 'stamps.json'), list(stamps));
const n = Object.keys(lengths).length;
console.log(`${n} takes, ${fresh} made now: ${(seconds / 60).toFixed(1)} minutes, clips ${(bytes / 1e6).toFixed(2)} MB (${(bytes / 1000 / Math.max(1, seconds)).toFixed(1)} KB a second) in ${STORE}, tracks ${(tracks / 1000).toFixed(0)} KB`);
if (missing.length) console.log(`no recording for ${missing.length}: ${missing.slice(0, 8).join(' ')}${missing.length > 8 ? ' ...' : ''}`);
if (bad.length) console.log(`the text does not fit the recording:\n${bad.join('\n')}`);
if (guessed.size) console.log(`worked out from their spelling: run lexicon.mjs, or add them to lexicon.own.txt: ${[...guessed].join(' ')}`);
