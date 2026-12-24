// Levels the takes that are good, writes them small, and puts them where the game finds them.
//   node tools/sound/pack.mjs voices  jobs.json lines/          story/voices/<quest>/<talk>.<line>.<take>.m4a and its said.json
//                                                              (--add: beside those that are there already; --most 2: so many takes of a line, or else 3)
//   node tools/sound/pack.mjs auditions jobs.json lines/        src/sound/files/auditions/
//   node tools/sound/pack.mjs effects effects/ [picks-m1]       src/sound/files/effects/<name>.<take>.m4a, cut as picks.json (or that one) says
//   node tools/sound/pack.mjs mixed   mixed/                  the same, for what mix.py made: its levels stay as they are
//   node tools/sound/pack.mjs loop    fight.3/ fight            src/sound/files/loops/<name>.<layer>.m4a and <name>.json
// lines/ holds heard.json from hear.py: a take that was not heard word for word is left out. So is one named in bad.json.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { measure, write } from './audio.mjs';

const HOME = join(import.meta.dirname, '../..'), FILES = join(HOME, 'src/sound/files');
const json = (path) => JSON.parse(readFileSync(path, 'utf8'));
const save = (path, data) => { mkdirSync(join(path, '..'), { recursive: true }); writeFileSync(path, `${JSON.stringify(data, null, 1)}\n`); };

/** how loud the voiced half of a line is, dB. A line spoken quietly stays a little quieter */
const SPEECH = -19, HUSHED = -22;
const [what, ...rest] = process.argv.slice(2);

/** the highest point of a finished file, between its samples too, dB */
const peak = (file) => Number(/Peak:\s+(-?[\d.]+|-inf)/.exec(spawnSync('ffmpeg', ['-hide_banner', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr)?.[1] ?? 0);

function voice(from, to, hushed) {
  const m = measure(from), gain = (hushed ? HUSHED : SPEECH) - m.voiced;
  // cut the silence at both ends, lift, and let the limiter take the few peaks that go over
  const start = Math.max(0, m.head - 0.04), end = Math.min(m.secs, m.secs - m.tail + 0.12);
  // (the compression itself can throw a peak over the top: whatever comes out above -1 dB is made again with a lower ceiling)
  for (let limit = 0.8; limit > 0.3; limit *= 0.85) {
    write(from, to, `atrim=${start.toFixed(3)}:${end.toFixed(3)},asetpts=PTS-STARTPTS,highpass=f=70,volume=${gain.toFixed(2)}dB,alimiter=limit=${limit.toFixed(3)}:level=0:attack=2:release=60,afade=t=in:d=0.01,afade=t=out:st=${(end - start - 0.05).toFixed(3)}:d=0.05`, { kbps: 48 });
    if (peak(to) < -1) break;
  }
  return m;
}

if (what === 'voices' || what === 'auditions') {
  const [jobs, lines] = rest, heard = json(join(lines, 'heard.json')), left = [], all = json(jobs);
  // (what each quest's voices say lies in its own folder, and a file in src/talk/voices lists its takes for the game)
  const to = (id) => (what === 'voices' ? join(HOME, `story/voices/${id.split('/')[0]}/said.json`) : join(FILES, 'auditions/said.json')), books = new Map();
  const book = (id) => { const at = to(id); if (!books.has(at)) books.set(at, rest.includes('--add') && existsSync(at) ? json(at) : {}); return books.get(at); };
  const bad = existsSync(join(lines, 'bad.json')) ? json(join(lines, 'bad.json')) : [];
  const most = rest.includes('--most') ? Number(rest[rest.indexOf('--most') + 1]) : 3; let n = 0;
  for (const job of all) {
    if (job.id.includes('/') !== (what === 'voices')) continue;
    let take = 0;
    for (let t = 1; existsSync(join(lines, `${job.id}.${t}.wav`)); t++) {
      const id = `${job.id}.${t}`, h = heard[id];
      if (!h || h.error > 0 || bad.includes(id)) { left.push(`${id}: ${h?.error ? `heard "${h.heard}"` : bad.includes(id) ? 'rings' : 'was not listened to'}`); continue; }
      if (take === most) continue;
      voice(join(lines, `${id}.wav`), join(what === 'voices' ? join(HOME, 'story/voices') : join(FILES, 'auditions'), `${job.id}.${++take}.m4a`), /^\[(?:quiet|soft|whisper)/.test(job.text));
      n++;
    }
    // (an older take of this line says the old words, or is one too many)
    if (take && what === 'voices') for (let k = take + 1; existsSync(join(HOME, 'story/voices', `${job.id}.${k}.m4a`)); k++) rmSync(join(HOME, 'story/voices', `${job.id}.${k}.m4a`));
    if (take) book(job.id)[job.id] = job.caption; else left.push(`${job.id}: no good take at all`);
  }
  for (const [at, said] of books) {
    save(at, said); const quest = at.split('/').at(-2);
    if (what === 'voices') writeFileSync(join(HOME, `src/talk/voices/${quest}.ts`), `import said from '../../../story/voices/${quest}/said.json';\n\nexport default { said, files: import.meta.glob<string>('../../../story/voices/${quest}/*.m4a', { eager: true, import: 'default', query: '?url' }) };\n`);
  }
  console.log(`${n} takes written; ${[...books.values()].reduce((s, b) => s + Object.keys(b).length, 0)} lines in ${books.size} lists.${left.length ? `\nLeft out:\n  ${left.join('\n  ')}` : ''}`);
} else if (what === 'effects') {
  const [folder, of = 'picks'] = rest, picks = json(join(import.meta.dirname, `${of}.json`));
  for (const [name, pick] of Object.entries(picks)) pick.takes.forEach((cut, i) => {
    const from = join(folder, `${cut.file}.wav`), to = join(FILES, `effects/${name}.${i + 1}.m4a`), long = cut.to - cut.from;
    write(from, to, `atrim=${cut.from}:${cut.to},asetpts=PTS-STARTPTS,highpass=f=${cut.low ?? 30},volume=${cut.gain}dB,alimiter=limit=0.89:level=0:attack=1:release=50,afade=t=in:d=0.003,afade=t=out:st=${Math.max(0, long - (cut.fade ?? 0.08)).toFixed(3)}:d=${cut.fade ?? 0.08}`, { kbps: 80 });
  });
  console.log(`${Object.values(picks).reduce((n, p) => n + p.takes.length, 0)} takes of ${Object.keys(picks).length} effects written.`);
} else if (what === 'mixed') {
  const [folder] = rest, files = readdirSync(folder).filter((f) => f.endsWith('.wav'));
  // (beds and trains are long: fewer bits than a click needs)
  for (const f of files) write(join(folder, f), join(FILES, `effects/${f.slice(0, -4)}.m4a`), 'anull', { kbps: measure(join(folder, f)).secs > 4 ? 64 : 80 });
  console.log(`${files.length} mixed sounds written.`);
} else if (what === 'loop') {
  const [folder, name, lufs = '-18'] = rest, fact = json(join(folder, 'loop.json'));
  const layers = readdirSync(folder).filter((f) => f.endsWith('.wav') && f !== 'whole.wav').map((f) => f.slice(0, -4));
  // one gain for every layer, so that together they are the piece as it was recorded
  const gain = Number(lufs) - measure(join(folder, 'whole.wav')).loud;
  for (const layer of layers) write(join(folder, `${layer}.wav`), join(FILES, `loops/${name}.${layer}.m4a`), `volume=${gain.toFixed(2)}dB,alimiter=limit=0.89:level=0:attack=2:release=80`, { kbps: 112, channels: 2 });
  save(join(FILES, `loops/${name}.json`), { secs: fact.secs, pad: fact.pad, bpm: fact.bpm, bars: fact.bars, layers });
  console.log(name, fact.secs, 's', layers.join(', '), `lifted ${gain.toFixed(1)} dB`);
} else { console.error('voices, auditions, effects, mixed or loop'); process.exitCode = 1; }
