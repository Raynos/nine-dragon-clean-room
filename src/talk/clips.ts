// The voices there are, found by folder: story/voices/<quest>/<talk>.<line>.<take>.m4a, with a said.json that holds what each one
// says. Where the line has been written anew since, the old voice is left out: nobody hears words that are not on the box.
// Which takes a quest has is a file of its own (voices/<quest>.ts, written by tools/sound/pack.mjs), fetched when that quest first
// wants to speak: the first download knows only the quests' names.
import { OWN_ONLY } from '../sound/own';
import { LINES, TALKS } from './book';
import { isChoice, isLine, type Step } from './data';
import { isSaid } from './lines';

interface List { said: Readonly<Record<string, string>>; files: Readonly<Record<string, string>> }
const lists = import.meta.glob<List>('./voices/*.ts', { import: 'default' });

/** every caption of a quest, by the name of its voice */
function captions(quest: string): Map<string, string> {
  const all = new Map<string, string>();
  const walk = (talk: string, steps: readonly Step[]): void => {
    for (const s of steps) {
      if (isLine(s)) all.set(`${talk}.${s.id}`, s.text);
      if (isChoice(s)) for (const r of s.replies) { if (!r.deed && !r.silent) all.set(`${talk}.${s.choice}.${r.id}`, r.text); walk(talk, r.then ?? []); }
    }
  };
  for (const t of Object.values(TALKS)) if (t.id.startsWith(`${quest}/`)) walk(t.id, t.steps);
  for (const q of Object.values(LINES)) if (q.quest === quest) for (const scene of q.scenes) for (const l of scene.lines) if (isSaid(l)) all.set(`${q.quest}/${scene.id}.${l.id}`, l.text);
  return all;
}

/** the takes of each voice whose words are still the words on the box, in order */
export function fresh(paths: Readonly<Record<string, string>>, words: Readonly<Record<string, string>>, now: ReadonlyMap<string, string>): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const [path, url] of Object.entries(paths).sort(([a], [b]) => (a < b ? -1 : 1))) {
    const voice = /voices\/(.+)\.\d+\.m4a$/.exec(path)?.[1];
    if (voice && words[voice] !== undefined && words[voice] === now.get(voice)) out.set(voice, [...(out.get(voice) ?? []), url]);
  }
  return out;
}
type Takes = ReadonlyMap<string, readonly string[]>;
/** What is said in passing (src/zone/aside): their names hold their words, so an old one is never asked for */
export const ASIDES: readonly string[] = ['counters', 'givers', 'asks', 'rooms', 'gangs'];
const known = new Map<string, Takes | Promise<Takes>>(), NONE: Takes = new Map();
function takesIn(quest: string): Takes | Promise<Takes> {
  const list = lists[`./voices/${quest}.ts`], had = known.get(quest); if (had) return had; if (OWN_ONLY || !list) return NONE;
  // (a list that did not come is no fault: the words go on without a voice, and the next line asks again)
  const comes = list().then((l) => { const takes = fresh(l.files, l.said, ASIDES.includes(quest) ? new Map(Object.entries(l.said)) : captions(quest)); known.set(quest, takes); return takes; }, () => { known.delete(quest); return NONE; });
  known.set(quest, comes); return comes;
}
/** the takes of a voice, best first; at once when its quest has spoken before */
export function takesOf(voice: string): readonly string[] | Promise<readonly string[]> {
  const of = (t: Takes): readonly string[] => t.get(voice) ?? [], takes = takesIn(voice.slice(0, voice.indexOf('/')));
  return takes instanceof Promise ? takes.then(of) : of(takes);
}
