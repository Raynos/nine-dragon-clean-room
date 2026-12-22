// The bar for a scene, as far as a machine can hold it: how long it is, how much is said in it, how long its shots stand, and how
// soon something happens. The numbers are the cutscene study's (part 4 and part 8) and the chapter's table of twelve; whether a
// scene is any good is still for people who watch it. Every length is as somebody sees it: slowed moments and waits for a press count in full.
import type { SceneData } from './data';
import { spoken } from '../audio/voices/line';
import type { Score } from './score';

export type Size = 'big' | 'ending' | 'entrance' | 'finish';
export const BAR: Readonly<Record<Size, { most: number; lines: number; shots: number }>> = {
  big: { most: 30, lines: 2, shots: 8 }, ending: { most: 60, lines: 3, shots: 10 }, entrance: { most: 15, lines: 1, shots: 3 }, finish: { most: 8, lines: 1, shots: 3 },
};
/** the scenes the bible allows more than half a minute (s) */
export const LONGER: Readonly<Record<string, number>> = { c08: 35, c12: 40 };
/** What one scene is let off, by name and with the reason; everything else in it is held to the bar like the rest.
 *  c03, the first defeat: the script gives it 28 s and 6 shots. It has 7.4 s more, 3 of them the wait for his answer, and a second of silence before the
 *  mission's title and some seconds under it; and 4 shots more, among them her boot from the side, so that one sees it meet his chest. "I kept your place.
 *  Second post, next to mine." is two short sentences of the script, which isn't changed */
export const LET_OFF: Readonly<Record<string, { most: number; shots: number; words: Readonly<Record<string, number>> }>> = { c03: { most: 35.5, shots: 10, words: { place: 9 } } };
/** words in a line; a shot's longest and shortest (s): shorter only on a hit, and never more than so many together; and by when something happens (s) */
export const WORDS = 8, HOLD = { most: 10, least: 1, together: 2 } as const, SOON = 2;

const count = (text: string): number => text.trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

/** Everything in which a scene is over the bar; [] is none. Around talk, barks and talks have limits of their own (src/talk). */
export function overBar(score: Score, size: Size = 'big'): string[] {
  const d: SceneData = score.data, out: string[] = [], { most, lines, shots } = BAR[size], off = size === 'big' ? LET_OFF[d.id] : undefined, limit = (size === 'big' && LONGER[d.id]) || off?.most || most, long = score.lasts();
  if (d.kind !== 'framed') return out;
  if (long > limit + 0.05) out.push(`it lasts ${long.toFixed(1)} s, and ${limit} is the most`);
  if (score.lines.length > lines) out.push(`${score.lines.length} spoken lines, and ${lines} is the most`);
  for (const l of score.lines) {
    // (words in Chinese are read, not heard, by most: what is written under them counts)
    const text = l.line.sub ?? spoken(l.line.text), n = count(text);
    if (!n) out.push(`"${l.id}" has nothing to read while it is said`);
    const words = off?.words[l.id] ?? WORDS; if (n > words) out.push(`"${l.id}" has ${n} words, and ${words} is the most`);
  }
  const cuts = off?.shots ?? shots; if (score.shots.length > cuts) out.push(`${score.shots.length} shots, and ${cuts} is the most`);
  let quick = 0;
  for (const s of score.shots) {
    const held = score.lasts(s.t, s.end), within = (t: number): boolean => t >= s.t - 0.05 && t < s.end;
    if (held > HOLD.most + 0.05) out.push(`shot "${s.name}" stands ${held.toFixed(1)} s, and ${HOLD.most} is the most`);
    if (held >= HOLD.least - 0.05) { quick = 0; continue; }
    if (!score.hits.some(within)) out.push(`shot "${s.name}" stands ${held.toFixed(2)} s, and nothing hits in it`);
    if (++quick === HOLD.together + 1) out.push(`more than ${HOLD.together} shots under ${HOLD.least} s together, by "${s.name}"`);
  }
  const first = score.first;
  if (first === null || score.lasts(0, first) > SOON) out.push(`nothing happens in the first ${SOON} s`);
  return out;
}
