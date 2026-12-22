// A share of the city as data: districts/<id>/share.json. Everything in it is a name or a number that some system
// reads, and this file says what is still missing. A share says which steps it claims to have done, and a claim
// with a gap in it is refused, with reasons. The rules are part 3.3 of docs/research/v2-for-real/plan/zone.md.
// Tools run this file as it is, so it imports by full name and nothing a browser build has to put together.
import type { Quest } from './quest.ts';

/** the sittings of a district row: a card and grey, b camps, c the head, d stories and jobs, e rooms, f finds and
 *  people, g dressed streets */
export const STEPS = ['a', 'b', 'c', 'd', 'e', 'f', 'g'] as const;
export type StepId = (typeof STEPS)[number];
/** `word`: one to three words, held against the other districts. `more`: the sentence */
export interface Line { word: string; more: string }
export const CARD = {
  shape: 'its shape, in one word a child could draw', way: 'how you move through it', light: 'its colour of light and its landmark',
  trade: 'the trade people live by', fight: 'who runs it, how they fight, and what makes each trick possible',
  dark: 'what losing power does here', only: 'one thing to do that exists nowhere else', after: 'what looks different after you win',
} as const;
interface Foes { id: string; at: string; level: number; foes: Record<string, number> }
export interface Camp extends Foes { kind: string; /** what can be seen to be different */ after: string; /** what it takes out of the head's fight */ takes?: string }
export interface Share {
  id: string; name: string; levels: readonly [number, number];
  done: readonly StepId[];
  /** the start square: home, with no head and no camps of its own. One share in the city may say so */
  home?: boolean;
  near?: readonly string[];
  card?: Partial<Record<keyof typeof CARD, Line>>;
  camps?: readonly Camp[]; wanderers?: readonly Foes[]; elites?: readonly Foes[];
  head?: { id: string; name: string; level: number; at: string; entrance: string; /** the three parts of the fight */ parts: readonly string[]; teaches: string };
  /** by id, from story/quests/ */
  sides?: readonly string[]; jobs?: readonly string[];
  /** a theft, a chase: something that happens in the street */
  trouble?: { id: string; at: string };
  /** room sheets, by id */
  rooms?: readonly string[];
  people?: readonly { id: string; home: string; work: string; evening: string }[];
  /** `drop`: the furthest anyone can slip on it (m) */
  climb?: { id: string; at: string; view: string; prize: string; drop: number };
  ways?: { up: readonly { id: string }[]; down: readonly { id: string; /** the quick one: what catches him, in plain view */ saves?: readonly string[] }[] };
  finds?: readonly string[];
  /** walked streets that are dressed, of those there are */
  dressed?: { streets: readonly string[]; of: readonly string[] };
}
export interface Known { quests: readonly Quest[]; foes: Record<string, { family: string; levels: readonly (readonly [number, number])[] }>; camps: Record<string, { who: readonly string[] }>; /** the room sheets that pass their own check (src/plan/rooms). None: no named room counts */ rooms: readonly string[] }

/** the furthest a slip on a marked or hidden climb may take him: over 25 kills */
export const SLIP = 24;
const ROOMS = 40;

/** what each step still lacks, whether it is claimed or not */
export function missing(s: Share, k: Known): Record<StepId, string[]> {
  const out: Record<StepId, string[]> = { a: [], b: [], c: [], d: [], e: [], f: [], g: [] };
  const count = (step: StepId, what: string, list: readonly unknown[] | undefined, least: number, most = Infinity): void => {
    const n = list?.length ?? 0;
    if (n < least || n > most) out[step].push(`${what}: ${n}, and it needs ${least === most ? least : most === Infinity ? `${least} or more` : `${least} to ${most}`}`);
    if (list && new Set(list.map((x) => (typeof x === 'string' ? x : (x as { id?: string }).id))).size !== n) out[step].push(`${what}: two of them are the same`);
  };
  const [from, to] = s.levels, within = (l: number): boolean => l >= from && l <= to;

  for (const [key, what] of Object.entries(CARD)) { const l = s.card?.[key as keyof typeof CARD]; if (!l?.word || !l.more) out.a.push(`the card does not say ${what}`); else if (l.word.split(/\s+/).length > 3) out.a.push(`the card: "${l.word}" is more than three words`); }
  count('a', 'ways up', s.ways?.up, 2); count('a', 'ways down', s.ways?.down, 2);
  if (s.ways && !s.ways.down.some((w) => w.saves?.length)) out.a.push('no way down is quick, with what catches him in plain view');
  if (s.ways && !s.ways.down.some((w) => !w.saves)) out.a.push('no way down can be walked');

  // camps, and everybody else who fights
  if (s.home) { if (s.camps?.length || s.head) out.b.push('it is home: it has no camps and no head'); } else {
    count('b', 'camps', s.camps, 3, 4);
    const takes = (s.camps ?? []).filter((c) => c.takes).length;
    if (takes < 3) out.b.push(`camps that take something out of the head's fight: ${takes}, and it needs 3`);
  }
  for (const c of s.camps ?? []) { if (!k.camps[c.kind]) out.b.push(`camp "${c.id}": there is no kind "${c.kind}"`); if (!c.after) out.b.push(`camp "${c.id}": nothing is seen to be different afterwards`); }
  const kinds = new Set<string>();
  for (const g of [...(s.camps ?? []), ...(s.wanderers ?? []), ...(s.elites ?? [])]) {
    const names = Object.keys(g.foes ?? {});
    if (!within(g.level)) out.b.push(`"${g.id}" is level ${g.level}, and the share is ${from} to ${to}`);
    if (!g.at) out.b.push(`"${g.id}" stands nowhere`);
    if (!names.length) out.b.push(`"${g.id}" has nobody in it`);
    if (names.length > 4) out.b.push(`"${g.id}" has ${names.length} kinds of foe in one fight, and 4 is the most`);
    for (const f of names) { kinds.add(f); const foe = k.foes[f]; if (!foe) out.b.push(`"${g.id}": there is no foe "${f}"`); else if (!foe.levels.some(([lo, hi]) => g.level >= lo && g.level <= hi)) out.b.push(`"${g.id}": a ${f} is not met at level ${g.level}`); }
    const camp = k.camps[(g as Camp).kind];
    if (camp && !names.some((f) => camp.who.includes(k.foes[f]?.family))) out.b.push(`camp "${g.id}": a ${(g as Camp).kind} is held by ${camp.who.join(' or ')}`);
  }
  if (!s.home && (kinds.size < 5 || kinds.size > 6)) out.b.push(`kinds of foe: ${kinds.size}, and it needs 5 or 6`);

  if (!s.home) {
    const h = s.head;
    if (!h) out.c.push('it has no head'); else {
      if (!h.name || !h.at || !h.entrance) out.c.push('the head needs a name, a place and an entrance');
      if (h.parts?.length !== 3) out.c.push(`the head's fight has ${h.parts?.length ?? 0} parts, and it needs 3`);
      if (!h.teaches) out.c.push('the head teaches nothing');
      if (!within(h.level)) out.c.push(`the head is level ${h.level}, and the share is ${from} to ${to}`);
    }
  }

  count('d', 'side stories', s.sides, 1, 2); count('d', 'short jobs', s.jobs, 2, 3);
  if (!s.trouble?.id || !s.trouble.at) out.d.push('no trouble happens in its streets');
  const told = ([['side', s.sides], ['job', s.jobs]] as const).flatMap(([kind, ids]) => (ids ?? []).flatMap((id) => {
    const q = k.quests.find((x) => x.id === id);
    if (!q) out.d.push(`there is no quest "${id}"`); else if (q.kind !== kind) out.d.push(`"${id}" is a ${q.kind}, not a ${kind}`);
    return q ?? [];
  }));
  const quiet = told.filter((q) => !q.steps.some((x) => x.goal.do === 'beat')).length, least = Math.max(1, Math.round(told.length / 4));
  if (told.length && quiet < least) out.d.push(`stories and jobs with no fighting: ${quiet}, and one in four needs ${least}`);

  count('e', 'finished rooms', s.rooms, ROOMS);
  for (const r of s.rooms ?? []) if (!k.rooms.includes(r)) out.e.push(`room "${r}" has no sheet that passes`);

  count('f', 'named people with a day of their own', s.people, 3);
  for (const p of s.people ?? []) if (!p.home || !p.work || !p.evening) out.f.push(`"${p.id}" needs a home, a job and an evening place`);
  const c = s.climb;
  if (!c?.at || !c.view || !c.prize) out.f.push('no hidden climb with a view and a prize'); else if (!(c.drop <= SLIP)) out.f.push(`a slip on the climb falls ${c.drop} m, and ${SLIP} is the most`);
  count('f', 'small finds', s.finds, 5);

  const bare = s.dressed ? s.dressed.of.filter((x) => !s.dressed!.streets.includes(x)) : [];
  if (!s.dressed?.of.length) out.g.push('its walked streets are not listed'); else if (bare.length) out.g.push(`streets not dressed: ${bare.join(', ')}`);
  return out;
}

/** why this share cannot be what it says it is. An empty list: every step it claims is whole */
export function refused(s: Share, k: Known): string[] {
  const out: string[] = [], bad = (why: string): void => { out.push(`${s.id}: ${why}`); };
  if (!s.id || !s.name) bad('it needs an id and a name');
  if (!Array.isArray(s.levels) || !(s.levels[0] >= 1 && s.levels[1] <= 20 && s.levels[0] <= s.levels[1])) { bad('it needs levels, such as [1, 3]'); return out; }
  for (const d of s.done ?? []) if (!STEPS.includes(d)) bad(`there is no step "${d}"`);
  const gaps = missing(s, k);
  for (const step of STEPS) if (s.done?.includes(step)) for (const g of gaps[step]) bad(`step ${step} is not done. ${g}`);
  return out;
}
export const finished = (s: Share): boolean => STEPS.every((x) => s.done?.includes(x));

/** what is wrong between shares, that none of them can see alone */
export function clashes(all: readonly Share[]): string[] {
  const out: string[] = [], plain = (x: string | undefined): string => (x ?? '').toLowerCase().trim();
  const homes = all.filter((s) => s.home);
  if (homes.length > 1) out.push(`${homes.map((s) => s.id).join(' and ')}: only one share is home`);
  const owner = new Map<string, string>();
  const kindsOf = (s: Share): Set<string> => new Set([...(s.camps ?? []), ...(s.wanderers ?? []), ...(s.elites ?? [])].flatMap((g) => Object.keys(g.foes ?? {})));
  all.forEach((a, n) => {
    for (const id of [...(a.camps ?? []).map((c) => c.id), ...(a.sides ?? []), ...(a.jobs ?? []), ...(a.rooms ?? []), ...(a.finds ?? []), ...(a.head ? [a.head.id] : [])]) {
      if (owner.has(id) && owner.get(id) !== a.id) out.push(`"${id}" is in ${owner.get(id)} and in ${a.id}`);
      owner.set(id, a.id);
    }
    for (const b of all.slice(n + 1)) {
      const same = Object.keys(CARD).filter((key) => { const x = plain(a.card?.[key as keyof typeof CARD]?.word); return x && x === plain(b.card?.[key as keyof typeof CARD]?.word); });
      if (same.length > 2) out.push(`${a.id} and ${b.id} are too alike: the same ${same.join(', ')}. Two lines of the card is the most`);
      if (!a.near?.includes(b.id) && !b.near?.includes(a.id)) continue;
      const ka = kindsOf(a), kb = kindsOf(b), shared = [...ka].filter((x) => kb.has(x));
      if (shared.length * 2 > Math.min(ka.size, kb.size)) out.push(`${a.id} and ${b.id} are neighbours and share ${shared.length} kinds of foe: half is the most`);
    }
  });
  return out;
}
