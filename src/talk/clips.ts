// The voices there are, found by folder: story/voices/<quest>/<talk>.<line>.<take>.m4a. said.json holds what each one
// says. Where the line has been written anew since, the old voice is left out: nobody hears words that are not on the box.
import said from '../../story/voices/said.json';
import { OWN_ONLY } from '../sound/own';
import { LINES, TALKS } from './book';
import { isChoice, isLine, type Step } from './data';
import { isSaid } from './lines';

const files = import.meta.glob<string>('../../story/voices/*/*.m4a', { eager: true, import: 'default', query: '?url' });

/** every caption, by the name of its voice */
function captions(): Map<string, string> {
  const all = new Map<string, string>();
  const walk = (talk: string, steps: readonly Step[]): void => {
    for (const s of steps) {
      if (isLine(s)) all.set(`${talk}.${s.id}`, s.text);
      if (isChoice(s)) for (const r of s.replies) { if (!r.deed && !r.silent) all.set(`${talk}.${s.choice}.${r.id}`, r.text); walk(talk, r.then ?? []); }
    }
  };
  for (const t of Object.values(TALKS)) walk(t.id, t.steps);
  for (const q of Object.values(LINES)) for (const scene of q.scenes) for (const l of scene.lines) if (isSaid(l)) all.set(`${q.quest}/${scene.id}.${l.id}`, l.text);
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
const takes = fresh(files, said, captions());
export const takesOf = (voice: string): readonly string[] => (OWN_ONLY ? [] : takes.get(voice) ?? []);
