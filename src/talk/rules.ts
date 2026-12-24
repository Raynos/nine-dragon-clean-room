// What a talk must keep to before it goes in: its length, a caption for every voice, and a skip that changes nothing.
// The numbers are from docs/research/v2-for-real/story-v2/study-text-talk.md. tools/talks.mjs runs this on every commit
// and tests/talk/rules.test.ts on every build. No DOM: it plays each talk through talk.ts itself.
import { ASIDES, isOf } from './asides.ts';
import { isChoice, isLine, isPress, type Choice, type Kind, type Line, type People, type Spoken as Manner, type Step, type TalkData } from './data.ts';
import { HOW, isSaid, isSign, type LinesData } from './lines.ts';
import { NOTHING, SKIP, Talk, type Said } from './talk.ts';
import { parts, type Known } from '../zone/when.ts';

export const LINE = { words: 16, letters: 90 } as const;
export const REPLY = { words: 7, least: 2, most: 3 } as const;
/** the line shown after a skip */
export const AFTER_SKIP = 15;
export const IN_A_ROW = 3;
/** the longest staged silence (s) */
export const HUSH = 3;
const HEARS = ['ear', 'near', 'around', 'city'];
/** lines that come by themselves while he plays, in one scene, before it is a burden: a long ride holds eight */
export const ON_THE_MOVE = 8;
/** the most lines and words on any one way through, and how many choices */
export const CAPS: Readonly<Record<Kind, { lines: number; words: number; choices: number }>> = {
  main: { lines: 10, words: 100, choices: 1 }, turn: { lines: 14, words: 140, choices: 1 }, side: { lines: 8, words: 80, choices: 1 },
  crew: { lines: 8, words: 80, choices: 1 }, boss: { lines: 4, words: 40, choices: 0 }, shop: { lines: 2, words: 20, choices: 1 },
};
/** what is spoken: "well-made" is two words, "it's" and "8:40" are one each. No dash, slash or point joins words into one */
export const words = (text: string): number => text.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+|(?<=\p{N})[:.,]\p{N}+)*/gu)?.length ?? 0;

export interface Found { /** the build fails */ wrong: string[]; /** for a writer to look at */ notes: string[] }
interface End { said: Said[]; chosen: string; over: boolean }

/** what a clip says, as it was spoken: story/voices/said.json */
export type Spoken = Readonly<Record<string, string>>;

export function check(talks: readonly TalkData[], people: People, clips: readonly string[] = [], spoken: Spoken = {}, lines: readonly LinesData[] = [], steps: readonly string[] = []): Found {
  const wrong: string[] = [], notes: string[] = [], captions = new Map<string, string>(), ids = new Set<string>();
  for (const talk of talks) {
    const bad = (why: string): void => { wrong.push(`${talk.id}: ${why}`); };
    if (ids.has(talk.id)) bad('there are two talks with this name.');
    ids.add(talk.id);
    if (!/^[a-z0-9-]+\/[a-z0-9-]+$/.test(talk.id ?? '')) bad('its name is <quest>/<talk>, in small letters.');
    if (!CAPS[talk.kind]) { bad(`its kind is one of ${Object.keys(CAPS).join(', ')}.`); continue; }
    if (talk.skip === undefined || words(talk.skip) > AFTER_SKIP) bad(`needs a line for after a skip, of ${AFTER_SKIP} words at most, or "" if the last goal stays on the screen.`);
    const before = wrong.length;
    shape(talk, people, bad, captions);
    // (a talk with a broken shape cannot be played)
    if (wrong.length === before) play(talk, bad, (why) => notes.push(`${talk.id}: ${why}`));
  }
  for (const l of lines) untapped(l, people, ids, captions, wrong, notes);
  // (what a line is kept for has to be there, and not before it)
  const all = new Set([...captions.keys(), ...ids, ...steps]), nth = (name: string): number => Number(/^m(\d+)\//.exec(name)?.[1] ?? 99);
  for (const d of lines) for (const s of d.scenes) for (const l of s.lines) if (isSaid(l)) for (const to of l.later ?? []) {
    const name = `${d.quest}/${s.id}.${l.id}`;
    if (!all.has(to)) wrong.push(`${name}: it is kept for ${to}, and there is no such line, talk or step.`);
    else if (to === name || nth(to) < nth(name)) wrong.push(`${name}: it is kept for ${to}, which does not come later.`);
  }
  for (const clip of clips) {
    // (what is said in passing has its words in the code, and its name is made of them)
    if (ASIDES.includes(clip.split('/')[0]!)) { if (spoken[clip] === undefined) wrong.push(`${clip}: its said.json does not say what this voice says.`); else if (!isOf(clip, spoken[clip])) wrong.push(`${clip}: this is not the name of "${spoken[clip]}".`); }
    else if (!captions.has(clip)) wrong.push(`${clip}: this voice has no caption. No line or reply in story/talks or story/lines has that name.`);
    else if (spoken[clip] === undefined) wrong.push(`${clip}: story/voices/said.json does not say what this voice says.`);
    else if (spoken[clip] !== captions.get(clip)) notes.push(`${clip}: the line has changed since it was spoken, so the game leaves this voice out.`);
  }
  return { wrong, notes };
}

function shape(talk: TalkData, people: People, bad: (why: string) => void, captions: Map<string, string>): void {
  const line = (l: Line): void => {
    if (!l.id || !/^[a-z0-9-]+$/.test(l.id)) bad(`"${l.text}" needs an id in small letters.`);
    if (!people[l.who]) bad(`${l.id}: nobody in story/people.json is called "${l.who}".`);
    const n = words(l.text);
    if (!n) bad(`${l.id}: says nothing.`);
    if (n > LINE.words) bad(`${l.id}: ${n} words. The limit is ${LINE.words}.`);
    if (l.text.length > LINE.letters) bad(`${l.id}: ${l.text.length} letters. The limit is ${LINE.letters}.`);
    manner(l.id, l, bad);
    named(l.id, l.text);
  };
  const named = (id: string, text: string): void => {
    const voice = `${talk.id}.${id}`;
    if (captions.has(voice)) bad(`${id}: two lines have this name.`);
    captions.set(voice, text);
  };
  const choice = (c: Choice): void => {
    if (!/^[a-z0-9-]+$/.test(c.choice)) bad(`the choice "${c.choice}" needs a name in small letters.`);
    if (c.replies.length < REPLY.least || c.replies.length > REPLY.most) bad(`${c.choice}: ${c.replies.length} replies. There are ${REPLY.least} or ${REPLY.most}.`);
    if (c.changes !== undefined && !(c.changes >= SKIP && c.changes <= 3)) bad(`${c.choice}: is held for ${c.changes} s. It is held for ${SKIP} to 3 s.`);
    if (new Set(c.replies.map((r) => r.id)).size < c.replies.length) bad(`${c.choice}: two replies have the same id.`);
    for (const r of c.replies) {
      const n = words(r.text);
      if (!n || n > REPLY.words) bad(`${c.choice}.${r.id}: ${n} words. A reply has 1 to ${REPLY.words}.`);
      manner(`${c.choice}.${r.id}`, r, bad);
      if (r.silent) { if (r.deed) bad(`${c.choice}.${r.id}: is silent and a deed at once.`); }
      else if (r.deed) { if (!c.changes) bad(`${c.choice}.${r.id}: a deed is not only said, so the choice has to be held.`); }
      else named(`${c.choice}.${r.id}`, r.text);
      walk(r.then ?? []);
    }
  };
  const walk = (steps: readonly Step[]): void => {
    for (const s of steps) {
      if (s.if) parts(s.if, bad);
      if (isLine(s)) line(s); else if (isChoice(s)) choice(s);
      else if (isPress(s)) { if (!/^[a-z0-9-]+$/.test(s.press) || !words(s.text) || words(s.text) > REPLY.words) bad(`the press "${s.press}" needs a name in small letters, and 1 to ${REPLY.words} words.`); }
      else if (!('note' in s)) bad(`this step is no line, choice or note: ${JSON.stringify(s).slice(0, 80)}`);
    }
  };
  walk(talk.steps);
}

/** how it is said */
function manner(id: string, s: Manner, bad: (why: string) => void): void {
  if (s.quiet !== undefined && !(s.quiet > 0 && s.quiet <= HUSH)) bad(`${id}: a silence of ${s.quiet} s. The limit is ${HUSH}.`);
  if (s.hears && !HEARS.includes(s.hears)) bad(`${id}: "${s.hears}" is nobody who can hear it. There are ${HEARS.join(', ')}.`);
  if (s.han !== undefined && !/[\u3400-\u9fff]/.test(s.han)) bad(`${id}: "han" holds the Chinese, and this is "${s.han}".`);
}

/** what is said outside the box. It is never needed, so it may not be long either */
function untapped(data: LinesData, people: People, talks: ReadonlySet<string>, captions: Map<string, string>, wrong: string[], notes: string[]): void {
  const scenes = new Set<string>();
  for (const scene of data.scenes) {
    const name = `${data.quest}/${scene.id}`, bad = (why: string): void => { wrong.push(`${name}: ${why}`); };
    if (!/^[a-z0-9-]+$/.test(scene.id)) bad('its name is in small letters.');
    if (scenes.has(scene.id) || talks.has(name)) bad(`there is ${talks.has(name) ? 'a talk' : 'another scene'} with this name.`);
    scenes.add(scene.id);
    let moving = 0;
    for (const l of scene.lines) {
      if (l.if) parts(l.if, bad);
      if (!isSaid(l) && !isSign(l)) { if (!('note' in l)) bad(`this is no line, sign or note: ${JSON.stringify(l).slice(0, 80)}`); continue; }
      if (!/^[a-z0-9-]+$/.test(l.id ?? '')) bad(`"${l.text}" needs an id in small letters.`);
      const voice = `${name}.${l.id}`;
      if (captions.has(voice)) bad(`${l.id}: two lines have this name.`);
      if (!words(l.text)) bad(`${l.id}: says nothing.`);
      if (isSign(l)) { captions.set(voice, l.text); continue; }
      if (!people[l.who]) bad(`${l.id}: nobody in story/people.json is called "${l.who}".`);
      if (!HOW.includes(l.how)) bad(`${l.id}: "${l.how}" is no way to be heard. There are ${HOW.join(', ')}.`);
      if (words(l.text) > LINE.words) bad(`${l.id}: ${words(l.text)} words. The limit is ${LINE.words}.`);
      if (l.text.length > LINE.letters) bad(`${l.id}: ${l.text.length} letters. The limit is ${LINE.letters}.`);
      manner(l.id, l, bad);
      captions.set(voice, l.text);
      if (l.how === 'moving' && !l.cue) moving++;
    }
    if (moving > ON_THE_MOVE) notes.push(`${name}: ${moving} lines while he plays. Eight is a long ride.`);
  }
}

/** every story this talk can happen in: each thing its lines ask about, one way and the other */
function stories(talk: TalkData): Known[] {
  const asks = new Map<string, readonly unknown[]>(), chose = new Map<string, Set<string>>();
  const look = (steps: readonly Step[]): void => {
    for (const s of steps) {
      if (s.if) for (const p of parts(s.if, () => {})) {
        if ('chose' in p) { const key = `${p.chose[0]}/${p.chose[1]}`; chose.set(key, (chose.get(key) ?? new Set()).add(p.chose[2])); }
        else if ('level' in p) asks.set(`level ${p.level}`, [p.level]);
        else asks.set(JSON.stringify(p), [true]);
      }
      if (isChoice(s)) for (const r of s.replies) look(r.then ?? []);
    }
  };
  look(talk.steps);
  const levels = [...asks].filter(([k]) => k.startsWith('level ')).map(([, [n]]) => n as number), plain = [...asks.keys()].filter((k) => !k.startsWith('level '));
  let all: { yes: Set<string>; chose: Map<string, string>; level: number }[] = [1, ...levels].map((level) => ({ yes: new Set(), chose: new Map(), level }));
  for (const key of plain) all = all.flatMap((a) => [a, { ...a, yes: new Set([...a.yes, key]) }]);
  for (const [key, options] of chose) all = all.flatMap((a) => [a, ...[...options].map((o) => ({ ...a, chose: new Map([...a.chose, [key, o]]) }))]);
  return all.slice(0, 512).map((a) => ({
    ...NOTHING, level: () => a.level, chose: (q, c) => a.chose.get(`${q}/${c}`) ?? null,
    done: (done) => a.yes.has(JSON.stringify({ done })), on: (on) => a.yes.has(JSON.stringify({ on })), past: (q, s) => a.yes.has(JSON.stringify({ past: [q, s] })),
    late: (late) => a.yes.has(JSON.stringify({ late })), flag: (flag) => a.yes.has(JSON.stringify({ flag })),
  }));
}

/** Plays it once. `picks`: which reply at each choice that is met. `skipAt`: the tap at which he skips, and he skips again after each choice that has to be held */
function once(talk: TalkData, known: Known, picks: readonly string[], skipAt: number): End & { met: Choice[] } {
  let now = 0, over = false;
  const met: Choice[] = [], t = new Talk(talk, known, 0, { over: () => { over = true; } });
  for (let tap = 0; tap < 400 && !over; tap++) {
    now += 5;
    t.tick(now);
    if (tap === skipAt) t.skip();
    if (over) break;
    const c = t.choice;
    if (!c) { t.press(now); t.release(); continue; }
    if (!met.includes(c)) met.push(c);
    const want = picks.find((p) => p.startsWith(`${c.choice}=`))?.split('=')[1], i = Math.max(0, c.replies.findIndex((r) => r.id === want));
    t.pick(i, now);
    // (a hold is counted frame by frame)
    for (let held = 0; c.changes && t.choice === c && held < 60; held++) t.tick(now += 0.09);
    t.release();
  }
  return { said: t.said, chosen: JSON.stringify(Object.entries(t.chosen).sort()), over, met };
}

function play(talk: TalkData, bad: (why: string) => void, note: (why: string) => void): void {
  const cap = CAPS[talk.kind], said = new Set<string>();
  const once_ = (why: string, tell: (why: string) => void): void => { if (!said.has(why)) { said.add(why); tell(why); } };
  for (const known of stories(talk)) {
    // every way through, found by answering each choice that turns up in every way
    const ways: string[][] = [[]];
    for (let w = 0; w < ways.length && w < 256; w++) {
      const picks = ways[w], full = once(talk, known, picks, -1), next = full.met.find((c) => !picks.some((p) => p.startsWith(`${c.choice}=`)));
      // (one button to press is no choice)
      const asked = full.met.filter((c) => c.replies.length > 1);
      if (next) { ways.push(...next.replies.map((r) => [...picks, `${next.choice}=${r.id}`])); continue; }
      if (!full.over) { once_('it never ends.', bad); continue; }
      const lines = full.said.filter((s) => !s.reply), n = full.said.reduce((sum, s) => sum + words(s.text), 0);
      if (lines.length > cap.lines) once_(`${lines.length} lines on one way through. The limit for "${talk.kind}" is ${cap.lines}.`, bad);
      if (n > cap.words) once_(`${n} words on one way through. The limit for "${talk.kind}" is ${cap.words}.`, bad);
      if (asked.length > cap.choices) once_(`${asked.length} choices on one way through. The limit for "${talk.kind}" is ${cap.choices}.`, bad);
      if (!lines.length) once_('in some stories nobody says anything.', note);
      let row = 0, who = '';
      for (const s of full.said) { row = s.who === who ? row + 1 : 1; who = s.who; if (row > IN_A_ROW) once_(`${who} says more than ${IN_A_ROW} lines in a row, at "${s.text}"`, note); }
      // skipped at any tap, it must leave the same behind as when it is tapped through with the same answers
      for (let at = 0; at <= full.said.length + 1; at++) {
        const cut = once(talk, known, picks, at);
        if (!cut.over) once_(`skipped at tap ${at + 1}, it never ends.`, bad);
        else if (cut.chosen !== full.chosen) once_(`skipped, it leaves ${cut.chosen} and not ${full.chosen}. A choice that is kept cannot hang on a reply that a skip passes over.`, bad);
      }
    }
  }
}
