// The shows of the missions (row K18): what is on every screen, line by line, and who says goodnight back. Nothing is written
// here. The words are read out of story/lines and the pictures out of story/shows.json, so a line that changes there changes on thirty screens, and a new scene with a line
// `how: "screen"` is a new show.
import type { LinesData, Outside } from '../talk/lines.ts';
import { isSaid } from '../talk/lines.ts';
import data from '../../story/shows.json';

/** what is seen while a line is said: a film by its name, one of the painted stills, or nothing yet */
export type Picture = 'desk' | 'lift' | 'close' | 'card' | null;
export interface Line { /** `<quest>/<scene>.<line>`, as its voice is named */ id: string; who: string; text: string; han?: string; cue?: string; /** seconds from the start of the show, and how long */ at: number; lasts: number; picture: Picture; /** the film he says it in, and the second of the show at which that film began */ film?: { id: string; from: number } }
/** where a line lies in a film: src/screens/films/said.json */
export interface Timing { film: string; at: number; lasts: number }
export interface Answer { line: Line; /** how far it is taken up, m */ reach: number; /** how many are heard one by one */ voices: number }
export interface ShowOf { /** `<quest>/<scene>` */ id: string; says: readonly Line[]; /** when he has said goodnight, or null: then nobody answers */ goodnight: number | null; answer: Answer | null; secs: number }

/** whose show it is and who is seen beside him; a scene's own picture, where it is not his desk; and how many people an answer has, by who the story says it is */
const { host: HOST, with: WITH, pictures: PICTURES, answers: CROWDS } = data as unknown as { host: string; with: readonly string[]; pictures: Readonly<Record<string, Picture>>; answers: Readonly<Record<string, { reach: number; voices: number }>> };
const HAN = '晚安', GAP = 0.45;
/** seconds somebody needs who is in no hurry, when no voice has been made yet */
export const spoken = (text: string): number => +(0.55 + text.split(/\s+/).length * 0.31 + (text.match(/[.?!]/g)?.length ?? 1) * 0.18).toFixed(2);
const wishes = (l: Outside): boolean => /^goodnight|goodnight\.$/i.test(l.text) && l.who === HOST;

/** `timed`: where a line lies in its film, if it has one. Lines of one film then keep its own time, so that words and lips cannot part */
export function showsOf(all: Readonly<Record<string, LinesData>>, timed: (line: string) => Timing | undefined = () => undefined): ShowOf[] {
  const out: ShowOf[] = [];
  for (const { quest, scenes } of Object.values(all)) for (const s of scenes) {
    const said = s.lines.filter(isSaid), on = said.filter((l) => l.how === 'screen' || (l.how === 'scene' && wishes(l))); if (!on.length) continue;
    let t = 0.6; const id = `${quest}/${s.id}`, line = (l: Outside, at: number): Line => { const name = `${id}.${l.id}`; return { id: name, who: l.who, text: l.text, ...(l.han ? { han: l.han } : {}), ...(l.cue ? { cue: l.cue } : {}), at: +at.toFixed(2), lasts: timed(name)?.lasts ?? spoken(l.text), picture: l.who !== HOST && !WITH.includes(l.who) ? null : wishes(l) ? 'close' : PICTURES[id] ?? 'desk' }; };
    let was: Timing | undefined; const says = on.map((l) => { const k = timed(`${id}.${l.id}`), x = line(l, t); if (k) { if (was?.film === k.film && k.at > was.at) x.at = +(t - GAP - was.lasts + k.at - was.at).toFixed(2); x.film = { id: k.film, from: +(x.at - k.at).toFixed(2) }; } was = k; t = x.at + x.lasts + GAP; return x; }), last = says[on.map(wishes).lastIndexOf(true)], back = said.find((l) => l.han?.includes(HAN) && l.who !== HOST), goodnight = last ? +(last.at + last.lasts).toFixed(2) : null;
    out.push({ id, says, goodnight, answer: goodnight !== null && back ? { line: { ...line(back, goodnight + 0.4), picture: 'card' }, ...(CROWDS[back.who] ?? { reach: 30, voices: 12 }) } : null, secs: +(t + (back ? 6 : 1.5)).toFixed(2) });
  }
  return out.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
}
/** what is said at a second of a show, and what is seen */
export const lineAt = (s: ShowOf, t: number): Line | null => s.says.find((l) => t >= l.at && t < l.at + l.lasts + 0.25) ?? (s.answer && t >= s.answer.line.at && t < s.answer.line.at + 2.6 ? s.answer.line : null);
export function pictureAt(s: ShowOf, t: number): Picture { if (s.goodnight !== null && t > s.goodnight + 1.4) return 'card'; let p: Picture = s.says[0].picture; for (const l of s.says) if (t >= l.at - 0.2) p = l.picture; return p; }
/** the film that is on at a second of a show and how far into it, or null where a painted picture stands */
export function filmAt(s: ShowOf, t: number): { id: string; at: number } | null { if (s.goodnight !== null && t > s.goodnight + 1.4) return null; let f = s.says[0].film; for (const l of s.says) if (t >= l.at - 0.2) f = l.film; return f && t >= f.from ? { id: f.id, at: +(t - f.from).toFixed(3) } : null; }
