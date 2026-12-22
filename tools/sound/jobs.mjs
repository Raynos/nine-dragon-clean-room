// The list of lines to be spoken, straight from the story, and the auditions.
//   node tools/sound/jobs.mjs [quest or talk ...] > jobs.json        then: voices.py speak jobs.json out/ --model <Drama 3>
// Named: only those, such as "m1" or "m10/the-pump". story/say.json says who has which voice and how names are said.
// A line's own `tone` is the cue for the actor, and its Chinese, where it has some, is what is spoken.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '../..'), json = (path) => JSON.parse(readFileSync(join(root, path), 'utf8')), only = process.argv.slice(2);
const say = json('story/say.json'), cast = json('tools/sound/cast.json'), jobs = [], mute = new Map(), turn = new Map();
const files = (folder) => (existsSync(join(root, folder)) ? readdirSync(join(root, folder), { recursive: true }).filter((f) => f.endsWith('.json')).sort().map((f) => json(`${folder}/${f}`)) : []);
const wanted = (id) => !only.length || only.some((o) => id === o || id.startsWith(`${o}/`) || id.startsWith(`${o}.`));

export const asSaid = (text) => Object.entries(say.words).reduce((t, [word, said]) => t.replace(new RegExp(`\\b${word}\\b`, 'g'), said), text);
function job(id, voice, words, caption, takes = 2) {
  if (!wanted(id)) return;
  jobs.push({ id, voice, seed: cast[voice].seed, say: cast[voice].say, text: asSaid(words), caption, takes });
}
function line(id, who, l) {
  if (l.deed || l.silent) return;
  // (the street has several voices: they take turns, one line each)
  const all = [say.voices[who]].flat(), n = turn.get(who) ?? 0, voice = all[n % all.length]; turn.set(who, n + 1);
  // (somebody without a voice yet is counted, not guessed)
  if (!cast[voice]) { if (wanted(id)) mute.set(who, (mute.get(who) ?? 0) + 1); return; }
  job(id, voice, `${l.tone ? `[${l.tone}] ` : ''}${l.han ?? l.text}`, l.text);
}
if (!only.length || only.includes('auditions')) for (const { voices, lines } of Object.values(say.auditions)) for (const v of voices) for (const [id, text] of Object.entries(lines)) jobs.push({ id: `${v}.${id}`, voice: v, seed: cast[v].seed, say: cast[v].say, text: asSaid(text), caption: text.replace(/^\[.*?\] */, ''), takes: 2 });
for (const talk of files('story/talks')) {
  const walk = (steps) => {
    for (const s of steps) {
      if (s.who) line(`${talk.id}.${s.id}`, s.who, s);
      for (const r of s.replies ?? []) { line(`${talk.id}.${s.choice}.${r.id}`, 'tao', r); walk(r.then ?? []); }
    }
  };
  walk(talk.steps);
}
for (const quest of files('story/lines')) for (const scene of quest.scenes) for (const l of scene.lines) if (l.who) line(`${quest.quest}/${scene.id}.${l.id}`, l.who, l);
console.log(JSON.stringify(jobs, null, 1));
if (mute.size) console.error(`No voice in story/say.json yet: ${[...mute].map(([who, n]) => `${who} (${n})`).join(', ')}`);
