// Every number of a plan, asked on the way in: is it there, is it a number, and is it one that such a thing can have? A size of
// zero or less, a rope 8 cm less than nothing thick or a bay of 0 m turns every later sum into nonsense, or never ends. Whatever is
// not in these tables is refused too, so a new field cannot come in without its range.
// The ranges are wide. They only say what is no such thing at all; whether it stands is for compile.ts.
import { ARCH, EARTH, MATS, SPARE } from '../fall/materials';
import type { Rule } from './compile';
import type { Layers, Plan } from './plan';

type Range = [least: number, most: number, whole?: 'whole'];
/** a place on the map, along x or z; and a height */
const AT: Range = [-20000, 20000], UP: Range = [-1000, 1000];
/** the words a field may be */
const WORDS: Record<string, string[]> = { 'shelves.held': ['strut', 'rope'], 'walls.holds': ['water'] };
/** fields that are text or lists of text */
const TEXT = new Set(['id', 'on', 'mat', 'meets', 'why', 'story', 'street', 'from', 'to', 'under', 'in', 'stops', 'held', 'holds']);
const RING: Record<string, Range> = { 'ring.mid': AT, 'ring.in': [0, 1000], 'ring.out': [1, 1000], 'ring.around': [6, 720, 'whole'], 'ring.climb': [0, 200] };
const PIER: Record<string, Range> = { 'piers.every': [.25, 1000], 'piers.at': [-10, 5000], 'piers.wide': [.1, 60], 'piers.across': [.1, 100], 'piers.legs.thick': [.05, 30], 'piers.legs.every': [.5, 1000] };
const RANGES: Record<string, Record<string, Range>> = {
  buildings: { foot: AT, ...RING, turn: [-360, 360], storeys: [1, 200, 'whole'], bay: [1, 200], storey: [.01, 20], spare: [1, 10], sunk: [0, 60], 'voids.bays': [0, 2000, 'whole'], 'voids.from': [0, 200, 'whole'], 'voids.to': [0, 200, 'whole'] },
  streets: { line: AT, 'line.y': UP, wide: [.5, 120] },
  spans: { line: AT, wide: [.5, 120], deep: [.02, 20], ...PIER, 'haunch.rise': [.3, 12], 'haunch.wide': [.3, 120] },
  arches: { feet: AT, 'feet.y': UP, 'feet.at': AT, clear: [0, 400], wide: [.3, 120], deep: [.1, 40], solid: [.01, 1] },
  rakers: { wide: [.05, 20], 'legs.foot': AT, 'legs.head': [-10, 5000] },
  halls: { foot: AT, 'round.mid': AT, 'round.r': [1, 500], floor: UP, high: [.5, 300], bay: [1, 200], 'piers.wide': [.1, 60], 'piers.every': [1, 20, 'whole'], 'ribs.wide': [.1, 60], 'ribs.deep': [.1, 40], mouths: AT },
  shelves: { line: AT, y: UP, out: [.3, 60], in: [.3, 40], bay: [1, 200], off: [.3, 100], thick: [.01, 10] },
  walls: { line: AT, thick: [.15, 300], bolts: [.5, 60], high: [1, 400] },
  masts: { at: AT, high: [.5, 300], wide: [.05, 20], legs: [.3, 80], sunk: [0, 60], head: [0, 10000], side: [0, 5000] },
  cables: { from: AT, 'from.y': UP, to: AT, 'to.y': UP, ropes: [1, 400, 'whole'], thick: [.003, 1], sag: [.01, 1000], load: [0, 5000] },
  hung: { at: AT, drop: [.1, 300], size: [.02, 100], weight: [.001, 2000], ropes: [1, 100, 'whole'] },
  pods: { at: AT, turn: [-360, 360], wide: [.5, 60], deep: [.5, 60], high: [.5, 12] },
  lifts: { bay: [0, 2000, 'whole'] },
};
/** lists of points: the third number of each is a height */
const POINTS = new Set(['line', 'from', 'to', 'feet']);

/** numbers in their ranges, names used once, stuff that exists. Anything else could slip past a comparison */
export function sane(plan: Plan, bad: (what: string, rule: Rule, why: string) => void): boolean {
  let ok = true; const say = (what: string, rule: Rule, why: string): void => { ok = false; bad(what, rule, why); }, ids = new Set<string>(), all = plan as unknown as Record<string, unknown>;
  const has = (o: object, k: unknown): boolean => typeof k === 'string' && Object.hasOwn(o, k);
  for (const [kind, list] of Object.entries(all)) {
    if (kind === 'ground' || kind === 'earth' || list === undefined) continue; const table = has(RANGES, kind) ? RANGES[kind] : undefined;
    if (!table || !Array.isArray(list)) { say(kind, 'name', 'is nothing a plan is made of'); continue; }
    for (const t of list as { id: string; mat?: string }[]) {
      const id = typeof t.id === 'string' ? t.id : '?';
      const walk = (v: unknown, at: string, key: string, deep: number): void => { // `at`: the field without the places in its lists
        const top = at.split('.')[0], r = table[key] ?? table[at];
        if (typeof v === 'number') {
          if (!Number.isFinite(v)) return say(id, 'number', `${at} is ${v}`); if (!r) return say(id, 'number', `${at} is ${v}, and no ${kind} have such a number`);
          if (v < r[0] || v > r[1] || r[2] && v !== Math.floor(v)) say(id, 'size', `${at} is ${v}: ${r[2] ? 'a whole number ' : ''}from ${r[0]} to ${r[1]} makes sense`);
        } else if (Array.isArray(v)) { v.forEach((q, i) => walk(q, at, POINTS.has(top) && i === 2 && typeof q === 'number' ? `${at}.y` : at, deep + 1)); } else if (v && typeof v === 'object') { if (deep > 6) return say(id, 'name', `${at} goes on for ever`); for (const [k, q] of Object.entries(v)) walk(q, at ? `${at}.${k}` : k, at ? `${at}.${k}` : k, deep + 1); } else if (v !== undefined) {
          const name = at.split('.').pop()!; if (typeof v !== 'string' || !TEXT.has(name)) say(id, 'number', `${at} is '${String(v)}', and that is no number`); else if (WORDS[`${kind}.${at}`] && !WORDS[`${kind}.${at}`].includes(v)) say(id, 'name', `${at} is '${v}': it is one of ${WORDS[`${kind}.${at}`].join(', ')}`);
          if (name === 'mat' && !has(MATS, v)) say(id, 'size', `${v} is nothing a ${kind.slice(0, -1)} is made of`);
        }
      };
      walk(t, '', '', 0); if (id === '?' || !id || /[@:/|+]/.test(id)) say(id, 'name', `the ${kind} need plain names`);
      const name = kind === 'streets' ? `street ${id}` : id; if (ids.has(name)) say(id, 'name', 'there are two of that name'); ids.add(name);
    }
  }
  if (!ok) return false; // (from here on every number is one)
  const need = (what: string, o: object, ...keys: string[]): void => { for (const k of keys) if ((o as Record<string, unknown>)[k] === undefined) say(what, 'size', `does not say its ${k}`); };
  for (const b of plan.buildings) {
    need(b.id, b, 'on', 'mat'); if (b.mat && !MATS[b.mat].bay) say(b.id, 'size', `${b.mat} is nothing a building is made of`); if (b.foot && b.foot.length !== 4) say(b.id, 'size', 'its foot needs four numbers');
    for (const v of b.voids ?? []) if (v.bays.length !== 4 || v.bays[2] <= v.bays[0] || v.bays[3] <= v.bays[1] || v.to <= v.from) say(b.id, 'size', `its hole for ${v.why} is the wrong way round`);
    if ((b.spare ?? SPARE) < SPARE && !b.story?.trim()) say(b.id, 'size', `is built with ${b.spare} times to spare, where ${SPARE} is the least. Only a building that comes apart in the story may be so weak, and then its plan says so: story: '<what happens to it>'`);
  }
  for (const s of plan.streets) { need(s.id, s, 'line', 'wide', 'on'); if (s.line && s.line.length < 2) say(s.id, 'size', 'needs two points'); }
  for (const s of plan.spans) { need(s.id, s, 'from', 'to', 'line', 'wide', 'mat'); for (const p of [s.piers ?? []].flat()) { need(s.id, p, 'on'); if (p.every === undefined && !p.at) say(s.id, 'post', 'does not say where its piers are'); if ((p.at?.length ?? 0) > 400) say(s.id, 'size', 'has more than 400 piers'); } }
  for (const a of plan.arches ?? []) { need(a.id, a, 'feet', 'wide', 'deep', 'mat'); if (!has(ARCH, a.mat) || a.feet?.length !== 2 || !plan.spans.some((s) => s.id === a.under)) say(a.id, 'arch', `needs two feet, a material that arches, and a span over it: '${a.under}'`); }
  for (const r of plan.rakers ?? []) { need(r.id, r, 'on', 'wide', 'mat', 'legs'); if (!r.legs?.length || !plan.spans.some((s) => s.id === r.under)) say(r.id, 'lean', `needs legs, and a span over them: '${r.under}'`); }
  for (const h of plan.halls ?? []) need(h.id, h, 'floor', 'high'); for (const s of plan.shelves ?? []) need(s.id, s, 'line', 'out', 'mat', 'held', 'off', 'thick');
  for (const w of plan.walls ?? []) { need(w.id, w, 'line', 'thick', 'mat'); if (w.holds && w.high === undefined) say(w.id, 'size', 'a dam says how high it is'); } for (const m of plan.masts ?? []) need(m.id, m, 'at', 'on', 'high', 'wide', 'mat');
  for (const c of plan.cables ?? []) need(c.id, c, 'from', 'to', 'ropes', 'thick'); for (const h of plan.hung ?? []) need(h.id, h, 'under', 'at', 'drop', 'size', 'weight', 'ropes'); for (const p of plan.pods ?? []) need(p.id, p, 'under', 'at', 'wide', 'deep', 'high', 'mat');
  return ok;
}

/** the ground and what it is made of, asked with the same care: a height that is no number is refused once, and read as 0 */
export function firm(plan: Plan, bad: (what: string, rule: Rule, why: string) => void): Plan {
  const said = new Set<string>(), once = (why: string): void => { if (!said.has(why)) { said.add(why); bad('the ground', 'number', why); } };
  return { ...plan, ground: (x, z) => { const y = plan.ground(x, z); if (Number.isFinite(y)) return y; once('has a place without a height'); return 0; },
    ...(plan.earth ? { earth: (x: number, z: number): Layers => { const l = plan.earth!(x, z); if (Array.isArray(l) && l.length && l.every((e) => Object.hasOwn(EARTH, e.is) && e.deep >= 0)) return l; once('is made of something that is not there, or less than nothing deep'); return [{ is: 'fill', deep: Infinity }]; } } : {}) };
}
