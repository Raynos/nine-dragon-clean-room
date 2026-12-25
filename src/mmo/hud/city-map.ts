// The whole city on one sheet: its four floors one over the other, each district by name with its levels, and a dotted line through his place on
// all of them, so that he sees what lies over him and under him. The floor he points at opens; the others are strips on a phone. What stands
// where is data: src/districts/<id>/chart.json, one for each district (tools/zone/charts.py works the outlines out). Who is open, where he is and
// where the story goes on is written on the board by src/zone/open/city-chart.ts.
import { bites, metAt } from '../../zone/reach';
import type { Vec } from '../../core/hook';
import type { City, Mark, Mmo } from '../state';
import type { Paper } from './chart';
import { calls, crown } from './crown';
import { h } from './dom';
import { threat } from './target';

type XZ = readonly [number, number];
/** a small drawing that stands on the floor: metres to the side and up */
interface Drawn { at: XZ; lines: readonly (readonly XZ[])[]; red?: readonly (readonly XZ[])[] }
export interface Sheet {
  number: number; name: string; levels: XZ; /** 0 is the highest */ floor: number; /** the places in it that quests and missions name */ places: readonly string[];
  /** the spots of its travel stops that trains go to */ train?: readonly string[]; /** where the post of its stop stands, if not at the usual place: m to his right and behind him, as he comes out (zone/open/stop-post.ts) */ post?: Readonly<Record<string, readonly number[]>>; /** as long as that quest is not done he gets only into a part of it */ part?: { word: string; until: string }; /** other levels, once that quest is done */ later?: { after: string; levels: XZ };
  drawn?: readonly Drawn[]; /** the railway: along x, on legs, with a train on it */ rail?: { z: number; up: number; from: number; to: number; legs: readonly number[]; train: XZ };
  /** its gangs keep these levels, however weak he is who comes (`fixed` in its zone.ts); all others are cut down to his own */ fixed?: true;
  /** its lowest and its highest floor over the start square */ up: XZ; outline: readonly (readonly XZ[])[];
}
const files = import.meta.glob<Sheet>('../../districts/*/chart.json', { eager: true, import: 'default' });
/** every district of the city, by its folder */
export const SHEETS: Readonly<Record<string, Sheet>> = Object.fromEntries(Object.entries(files).map(([path, s]) => [path.split('/').at(-2)!, s] as const).sort((a, b) => a[1].number - b[1].number));
/** the district a place of a quest lies in */
export const districtOf = (place: string): string | null => Object.entries(SHEETS).find(([id, s]) => id === place || s.places.includes(place))?.[0] ?? null;
/** the levels of its foes now; null: no district of the city */
export const levelsOf = (id: string, done: (quest: string) => boolean): XZ | null => { const s = SHEETS[id]; return s ? (s.later && done(s.later.after) ? s.later.levels : s.levels) : null; };
/** even its weakest are more than 3 levels above him, by what stands on the map */
export const farAbove = (levels: readonly number[] | null | undefined, his: number): boolean => !!levels && threat(levels[0]!, his) === 'deadly';
/** What he is told of such a district. `far`: its gangs keep their levels, so it is red, `above`: they would, but are held to a few above him as long as the story doesn't reach there (zone/reach.ts), red too, as a foe's own level is (target.ts, `threat`), and he may go there all the same.
 *  `bites`: they come down to one above his, `meets`: to his own (zone/reach.ts), so it is no warning. Null: nothing, also where only a way through is open and no gang stands */
export const foesOf = (id: string, done: (quest: string) => boolean, his: number, /** he stands in it: men are there too, though the map calls it a way through */ inside = false): Foes | null => { const s = SHEETS[id], levels = levelsOf(id, done); return !s || !levels || !(farAbove(levels, his) || (!s.fixed && bites(levels[0], his))) ? null : s.fixed ? (metAt(levels[0], his) < levels[0] ? 'above' : 'far') : s.part && !done(s.part.until) && !inside ? null : bites(levels[0], his) ? 'bites' : 'meets'; };
/** What he is told of the place he stands in: of a district, of a part of one (`in`), or of a place in a matched district that keeps its own levels (`fixed`).
 *  A part whose own levels are his has nothing to tell: over the stair up the New Tower, levels 3 to 5, stood what is true of its floors 16 to 18 */
export const foesIn = (a: { id: string; in?: string; fixed?: true; levels?: readonly number[] }, done: (quest: string) => boolean, his: number): Foes | null => (a.fixed ? (!farAbove(a.levels, his) ? null : metAt(a.levels![0]!, his) < a.levels![0]! ? 'above' : 'far') : a.levels && !farAbove(a.levels, his) && !bites(a.levels[0]!, his) ? null : foesOf(a.in ?? a.id, done, his, true));
/** The place whose title comes up as he walks in: its name, and whether it warns him. The parts of a district have one name, and 'Red Door' came large four times on the way from its
 *  stage to its stair, each time with other levels */
export const calledAs = (a: Parameters<typeof foesIn>[0] & { name: string }, done: (quest: string) => boolean, his: number): string => `${a.name}${warns(foesIn(a, done, his)) ? ', above him' : ''}`;
export type Foes = 'far' | 'above' | 'bites' | 'meets';
/** is that a warning? */ export const warns = (is: Foes | null | undefined): boolean => is === 'far' || is === 'above';
export const SAYS: Readonly<Record<Foes, string>> = { far: 'Far above your level', above: 'Above your level', bites: 'Gangs a level above you', meets: 'Gangs matched to your level' };
export const middle = (s: Sheet): { x: number; z: number } => { const ring = s.outline[0] ?? [[0, 0]], xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]); return { x: (Math.min(...xs) + Math.max(...xs)) / 2, z: (Math.min(...zs) + Math.max(...zs)) / 2 }; };
/** the floor of the map for whoever stands at that height, over the start square */
export const floorAt = (up: number): number => (up > 16 ? 0 : up > -14 ? 1 : up > -165 ? 2 : 3);

const FLOORS = [['Upper city', 'over the streets'], ['Street height', 'the start square'], ['Under city', 'below the streets'], ['The bottom', 'by the river']] as const;
/** half the city's side (m) */
const HALF = 250, FONT = 'system-ui, sans-serif';
const COLOURS = { open: '#6b4a22', edge: '#e9b95c', here: '#a0702c', hereEdge: '#ffe2a0', shut: '#1f1819', shutEdge: '#5d4c42', line: '#d8b67a', red: '#ff5a48', goal: '#ffcf5a', stop: '#63e6d2' };
type On = (x: number, z: number, up?: number) => [number, number];

/** what lies on the map as a rectangle, in the paper's own dots: its middle, its foot, half its width, its height */
export interface Box { x: number; foot: number; half: number; high: number }
/** a name there: the district it chooses, its lines and the size of the first */
export interface Name extends Box { id: string; name: string; size: number; free: boolean; /** a place of its own in the district: its dot */ dot?: [number, number] }
interface Floor { at: On; cy: number; from: number; to: number; /** its corners: far left, far right, near right, near left */ c: [number, number][] }
type Look = Pick<City, 'open' | 'him' | 'goal' | 'stops'> & { /** (they stand on it, and no name on them) */ bosses?: readonly Mark[]; tales?: readonly Tale[] };
/** A side story that is his to begin. `at`: where whoever has it to give stands, or beside the middle of the district if nobody knows yet: the main quest's own sign may stand there */
export interface Tale { name: string; district: string; at: { x: number; z: number } }
/** m */ const ASIDE = 16;
/** those the log has as new: the quest names its district by the word on the map, or its spot does (tests/mmo/tales.test.ts) */
export function talesOf(mmo: Pick<Mmo, 'quests' | 'city'>): Tale[] {
  return mmo.quests.flatMap(({ kind, state, name, area, at }) => {
    if (kind !== 'side' || state !== 'new') return []; const id = (at && mmo.city?.find?.(at)) ?? Object.keys(SHEETS).find((k) => SHEETS[k]!.name === area), s = id ? SHEETS[id] : undefined;
    return id && s ? [{ name, district: id, at: at ? { x: at.x, z: at.z } : { x: middle(s).x + ASIDE, z: middle(s).z } }] : [];
  });
}
/** is it a small one: a phone, where only one floor shows its names */
const isSmall = ({ w, dpr }: Paper): boolean => w / dpr < 620;
/** the four floors on this paper, each as high as its part */
export function floors(paper: Paper, parts: readonly number[]): { all: Floor[]; k: number; left: number } {
  const { w, h: high, dpr } = paper, small = isSmall(paper), left = small ? 4 * dpr : 150 * dpr, wide = w - left - (small ? 4 : 14) * dpr, lean = wide * (small ? 0.06 : 0.1), k = (wide - 2 * lean) / (2 * HALF), unit = high / parts.reduce((a, b) => a + b, 0); let y0 = 0;
  const all = parts.map((part): Floor => {
    const tall = unit * part, head = (small ? 17 : 6) * dpr, deep = Math.max(6 * dpr, tall - head - 12 * dpr), cx = left + wide / 2, cy = y0 + head + deep / 2, at: On = (x, z, up = 0) => [cx + x * k - (z / HALF) * lean, cy + (z * deep) / (2 * HALF) - up * k], from = y0; y0 += tall;
    return { at, cy, from, to: y0, c: [at(-HALF, -HALF), at(HALF, -HALF), at(HALF, HALF), at(-HALF, HALF)] };
  });
  return { all, k, left };
}
export const touch = (a: Box, b: Box, gap = 0): boolean => Math.abs(a.x - b.x) < a.half + b.half + gap && a.foot - a.high < b.foot + gap && b.foot - b.high < a.foot + gap;
/** how far a name may go from the place it means, in its own heights; the nearest first */
const SHIFTS = Array.from({ length: 33 }, (_, i) => (i - 16) / 8).flatMap((up) => Array.from({ length: 25 }, (_, i) => (i - 12) / 4).map((side) => [side, up] as const)).sort((a, b) => Math.hypot(a[0] * 1.3, a[1]) - Math.hypot(b[0] * 1.3, b[1]));
/** The names on the floors that show any. None touches another, nor him, the goal or a travel stop: what is open is set first, with the places in it, and a name that finds no room stays away (tests/mmo/city-map.test.ts: none does). */
export function names(paper: Paper, parts: readonly number[], floor: number, { open, him, goal, stops, bosses, tales }: Look, wide: (text: string, size: number, weight: number) => number): Name[] {
  const { dpr } = paper, small = isSmall(paper), { all, left } = floors(paper, parts), set: Name[] = [], taken: Box[] = [];
  const on = (district: string | null | undefined): Floor | undefined => all[SHEETS[district ?? '']?.floor ?? -1];
  for (const t of stops) { const f = on(t.district); if (f) { const [x, y] = f.at(t.at.x, t.at.z); taken.push({ x, foot: y + 8 * dpr, half: 8 * dpr, high: 16 * dpr }); } }
  if (him) { const [x, y] = all[him.floor]!.at(him.x, him.z); taken.push({ x, foot: y + 9 * dpr, half: 9 * dpr, high: 18 * dpr }); }
  for (const b of bosses ?? []) { const f = on(b.district); if (f) { const [x, y] = f.at(b.at.x, b.at.z); taken.push({ x, foot: y, half: 11 * dpr, high: 22 * dpr }); } }
  for (const t of tales ?? []) { const f = on(t.district); if (f) { const [x, y] = f.at(t.at.x, t.at.z); taken.push({ x, foot: y, half: 7 * dpr, high: 24 * dpr }); } }
  if (goal) { const f = on(goal.district); if (f) { const m = goal.at ?? middle(SHEETS[goal.district]!), [x, y] = f.at(m.x, m.z); taken.push({ x, foot: y - 5 * dpr, half: 9 * dpr, high: 18 * dpr }); } }
  all.forEach(({ at, c }, f) => {
    if (small && f !== floor) return; const here = Object.entries(SHEETS).filter(([, s]) => s.floor === f), before = set.length;
    // (a floor too full for its letters gets smaller ones, all of it)
    for (const size of small ? [12.5, 12] : f === floor ? [15, 13.5, 12] : [13.5, 12.75, 12]) { set.length = before; if (fills(size)) return; }
    function fills(size: number): boolean {
    let all = true;
    const put = (want: Omit<Name, 'x' | 'foot'>, x0: number, foot: number): void => {
      const { half, high } = want, min = left + half - (small ? 0 : 20 * dpr), max = paper.w - half - 3 * dpr;
      for (const [side, up] of SHIFTS) {
        const box = { x: Math.max(min, Math.min(max, x0 + side * 28 * dpr)), foot: foot + up * 28 * dpr, half, high }; if (box.foot - high < c[0]![1] - 14 * dpr || box.foot > c[2]![1] + 9 * dpr) continue;
        if (![...taken, ...set].some((b) => touch(box, b, 2 * dpr))) { set.push({ ...want, ...box }); return; }
      }
      all = false;
    };
    const his = (is: boolean): void => { for (const [id, s] of here) { if (open.includes(id) !== is) continue;
      const m = middle(s), [x, y] = at(m.x, m.z), high = size * 2.1 * dpr; put({ id, name: s.name, size, free: open.includes(id), half: Math.max(wide(s.name, size, 700), wide('Level 00-00', size * 0.86, 600)) / 2, high }, x, y + high / 2);
    } };
    his(true);
    his(false);
    return all;
    }
  });
  return set;
}

/** a boss, on the card of his district */
export const tellsBoss = (b: Pick<Mark, 'name' | 'level' | 'done' | 'pale'>): string => `Boss: ${b.name}, ${b.done ? 'beaten' : `level ${b.level}${b.pale ? ', still too strong for you' : ''}`}`;
export class CityMap {
  /** the card beside it, or under it on a phone */ readonly card = h('aside', 'mmo-city');
  private at = ''; private over = ''; private parts = [1, 1, 1, 1]; private readonly paths: { id: string; path: Path2D }[] = []; private strips: { floor: number; from: number; to: number }[] = []; private cardIs = ''; private hatch: CanvasPattern | null = null; private gold: CanvasPattern | null = null; private beat = 0;
  /** `leaving`: he sets off, and the map has to shut first: it holds the game, and the dark over a journey lifts only once the game goes on */
  constructor(private readonly mmo: Mmo, private readonly leaving: () => void = () => {}) {}
  private get city(): City { return this.mmo.city!; }
  private to: Vec | null = null;
  /** where the arrow of the main quest points in the end */ aims(to: Vec | null): void { this.to = to; }
  /** where the main quest goes on now. (Its diamond stood where the mission began: on Station Road, while Mrs Fong sat 8 m before him in the Night Market) */
  private get goal(): City['goal'] { const { city, to } = this, { goal } = city, id = goal && to && city.find?.(to); return id && SHEETS[id] ? { ...goal, district: id, at: { x: to!.x, z: to!.z } } : goal; }
  private get tales(): readonly Tale[] { return talesOf(this.mmo); }
  /** where he wants to go: the side story he follows, or else the main quest. (He had asked the way to The Wall, and the map opened on the square, and then named eleven stops in Riverside by the alphabet) */
  private get leads(): City['goal'] { const { mmo, city } = this, q = mmo.quests.find((x) => x.id === mmo.followed && x.kind === 'side' && !x.rests && x.at), id = q && city.find?.(q.at!); return q && id && SHEETS[id] ? { district: id, name: q.name, at: { x: q.at!.x, z: q.at!.z } } : this.goal; }
  /** those he knows of */ private get bosses(): readonly Mark[] { return this.mmo.pins.filter((m) => m.kind === 'boss' && m.district); }
  /** the floor that lies open: that of the one he has chosen. (Not of the one under the mouse: the floors moved away under it, and he clicked on a neighbour) */
  private get floor(): number { return SHEETS[this.at]?.floor ?? 1; }
  /** It opens at the district he is in, but at a travel stop where the main quest goes on, if a stop lies there: "open the map here", says the tracker */
  opens(): void { const { stops, him, go } = this.city, goal = this.leads?.district; this.at = (go && goal && stops.some((t) => t.here) && stops.some((t) => t.district === goal && !t.here) ? goal : him?.district) ?? goal ?? Object.keys(SHEETS)[0]!; this.over = ''; this.cardIs = ''; this.parts = [0, 1, 2, 3].map((i) => (i === this.floor ? 2 : 1)); this.fill(); }
  /** the district there, in the paper's own dots; a strip that is not open yet gives any district of its floor */
  private find(x: number, y: number): string | null { const said = this.said(x, y); if (said) return said; for (const { id, path } of [...this.paths].reverse()) if (this.g?.isPointInPath(path, x, y)) return id; return null; }
  /** a name he points at, else a travel stop with a finger's width round it: these go before the ground they lie on, which may be a neighbour's */
  private said(x: number, y: number): string | null {
    const own = this.names.find((n) => touch(n, { x, foot: y, half: 0, high: 0 }, this.finger / 5)); if (own) return own.id;
    const far = ({ p }: { p: [number, number] }): number => Math.hypot(p[0] - x, p[1] - y), near = this.dots.reduce<(typeof this.dots)[number] | null>((a, b) => (!a || far(b) < far(a) ? b : a), null); return near && far(near) < this.finger ? near.id : null;
  }
  private names: Name[] = []; private dots: { id: string; p: [number, number] }[] = []; private finger = 22;
  private g: CanvasRenderingContext2D | null = null;
  points(x: number, y: number): void { this.over = this.find(x, y) ?? ''; }
  leaves(): void { this.over = ''; }
  press(x: number, y: number): void {
    const said = this.said(x, y), strip = this.strips.find((s) => y >= s.from && y < s.to), hit = said ?? this.find(x, y), open = strip && strip.floor === this.floor; let id = hit;
    // (a strip is too low to hit one district of it: it opens first, at the one that matters most there)
    if (!said && strip && !open && (this.small || !hit)) { const on = Object.entries(SHEETS).filter(([, s]) => s.floor === strip.floor).map(([k]) => k), { him, open: free } = this.city, { goal } = this; id = on.find((k) => k === him?.district) ?? on.find((k) => k === goal?.district) ?? on.find((k) => free.includes(k)) ?? on[0]!; }
    if (id) { this.at = id; this.over = ''; this.fill(); }
  }
  /** up and down through the floors, left and right along one */
  step(dx: number, dy: number): void {
    const now = SHEETS[this.at]!, m = middle(now), all = Object.entries(SHEETS).map(([id, s]) => ({ id, s, ...middle(s) })), on = all.filter((q) => (dy ? q.s.floor === Math.max(0, Math.min(3, now.floor + dy)) : q.s.floor === now.floor && (q.x - m.x) * dx > 0));
    const next = on.sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z))[0]; if (next) { this.at = next.id; this.over = ''; this.fill(); }
  }
  /** only a part of it is open: which */
  private part(id: string): string | null { const p = SHEETS[id]!.part; return p && this.city.open.includes(id) && !this.city.done(p.until) ? p.word : null; }
  private levels(id: string): string { const [a, b] = levelsOf(id, this.city.done)!; return `${a}–${b}`; }
  private foes(id: string): Foes | null { return foesOf(id, this.city.done, this.mmo.level); }

  /** the card: what he has chosen, and where he can go from here */
  private fill(): void {
    const id = this.at, s = SHEETS[id]!, { open, him, stops, go, not } = this.city, { goal, leads } = this, /* (of a story he hasn't asked the way to nobody knows the spot) */ aim = [leads, goal].find((x) => x?.district === id && x.at) ?? null, far = ({ at }: (typeof stops)[number]): number => (aim?.at ? Math.hypot(at.x - aim.at.x, at.z - aim.at.z) : 0), free = open.includes(id), /* (the one nearest to where the quest goes on first) */ mine = stops.filter((t) => t.district === id).sort((a, b) => far(a) - far(b)), part = this.part(id), area = this.mmo.area, bosses = this.bosses.filter((m) => m.district === id), tales = this.tales.filter((t) => t.district === id).map((t) => t.name);
    const is = JSON.stringify([id, this.mmo.level, free, goal, aim, him?.district, mine, not, area?.found, bosses.map((b) => [b.name, b.level, b.done, b.pale]), tales]); if (is === this.cardIs) return; this.cardIs = is;
    this.card.replaceChildren(h('strong', '', s.name), h('span', '', `${FLOORS[s.floor]![0]}, `, h('b', warns(this.foes(id)) ? 'above' : '', `level ${this.levels(id)}`)), ...((is) => (is && warns(is) ? [h('p', 'above', SAYS[is])] : is && free ? [h('p', 'dim', SAYS[is])] : []))(this.foes(id)),
      ...(him?.district === id ? [h('p', 'him', 'You are here')] : []), ...(goal?.district === id ? [h('p', 'goal', `Main quest: ${goal.name}`)] : []), ...(free ? part ? [h('p', 'dim', part)] : [] : [h('p', 'dim', 'Still closed')]),
      ...(not && mine.some((t) => t.train && !t.here) ? [h('p', 'dim', 'By train from any stop')] : []),
      ...tales.map((t) => h('p', 'goal', `Side story: ${t}`)),
      ...bosses.map((b) => h('p', b.done || b.pale ? 'dim' : 'boss', tellsBoss(b))),
      ...(area?.id === id ? area.found.map((f) => h('p', 'dim', `${f.word} ${f.have}/${f.of}`)) : []),
      /* (as long as he can't go, one line says why: it stood on a button for each stop, the same words twice, and which stop was which nobody could tell) */ ...(go && not && mine.some((t) => !t.here) ? [h('p', 'dim', `Travel stops: ${mine.filter((t) => !t.here).map((t) => t.name).join(', ')}`), h('p', '', not)] : []),
      ...(go && !not && aim?.at && mine.filter((t) => !t.here).length > 1 ? [h('p', 'dim', `Nearest to ${aim.name} first`)] : []),
      ...(go && !not ? mine.filter((t) => !t.here).map((t) => { const b = h('button', '', `${t.train ? 'By train' : 'Travel'}: ${t.name}`); b.type = 'button'; b.addEventListener('click', (e) => { e.stopPropagation(); this.leaving(); go(t.id); }); return b; }) : []));
  }

  private small = false;
  draw(g: CanvasRenderingContext2D, { w, h: high, dpr }: Paper, dt: number): void {
    this.g = g; this.beat += dt; this.fill(); const small = (this.small = w / dpr < 620), chosen = this.over || this.at, floor = this.floor, { him, open, stops } = this.city, { goal } = this;
    const wants = [0, 1, 2, 3].map((i) => (i === floor ? (small ? 4.2 : 1.7) : 1)); this.parts = this.parts.map((p, i) => p + (wants[i]! - p) * Math.min(1, dt * 9));
    this.hatch ??= hatched(g, COLOURS.shut, '#342829'); this.gold ??= hatched(g, '#2a1d14', '#a0742e'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, high); g.lineJoin = 'round'; g.lineCap = 'round'; this.paths.length = 0; this.strips = [];
    const { all, k } = floors({ w, h: high, dpr }, this.parts), ons = all.map((f) => f.at);
    const text = (t: string, x: number, y: number, size: number, fill: string, weight = 600, align: CanvasTextAlign = 'center'): void => { g.font = `${weight} ${size * dpr}px ${FONT}`; g.textAlign = align; g.textBaseline = 'alphabetic'; g.lineWidth = 3.4 * dpr; g.strokeStyle = '#0b0809'; g.strokeText(t, x, y); g.fillStyle = fill; g.fillText(t, x, y); };
    for (let f = 0; f < 4; f++) {
      const { at, cy, c, from, to } = all[f]!, on = f === floor; this.strips.push({ floor: f, from, to });
      const sheet = new Path2D(); c.forEach(([x, y], i) => (i ? sheet.lineTo(x, y) : sheet.moveTo(x, y))); sheet.closePath();
      g.fillStyle = '#050404'; g.fillRect(c[3]![0], c[3]![1], c[2]![0] - c[3]![0], 6 * dpr); g.fillStyle = '#171112'; g.fill(sheet); g.lineWidth = (on ? 1.8 : 1.1) * dpr; g.strokeStyle = on ? '#e9b95c' : '#54401f'; g.stroke(sheet);
      const [name, how] = FLOORS[f]!; if (small) text(`${name}, ${how}`, c[0]![0] + 2 * dpr, c[0]![1] - 5 * dpr, 12, on ? '#ffd98a' : '#b5a486', 600, 'left'); else { text(name, 4 * dpr, cy - 3 * dpr, 16, on ? '#ffd98a' : '#d9c8a6', 700, 'left'); text(how, 4 * dpr, cy + 15 * dpr, 13, '#a39376', 500, 'left'); }
      const here = Object.entries(SHEETS).filter(([, s]) => s.floor === f);
      for (const [id, s] of here) {
        const path = new Path2D(); for (const ring of s.outline) { ring.forEach(([x, z], i) => { const p = at(x, z); if (i) path.lineTo(...p); else path.moveTo(...p); }); path.closePath(); } this.paths.push({ id, path });
        const free = open.includes(id), his = him?.district === id; g.fillStyle = his ? COLOURS.here : this.part(id) ? this.gold ?? COLOURS.shut : free ? COLOURS.open : this.hatch ?? COLOURS.shut; g.fill(path, 'evenodd'); g.lineWidth = (chosen === id ? 2.6 : 1.3) * dpr; g.strokeStyle = chosen === id ? '#fff1d6' : his ? COLOURS.hereEdge : free ? COLOURS.edge : COLOURS.shutEdge; g.stroke(path);
      }
      // (what stands on a floor is seen only when the floor is open enough)
      if (!small || on) for (const [, s] of here) this.stands(g, s, at, dpr, k);
    }
    if (him) { g.setLineDash([3 * dpr, 5 * dpr]); g.lineWidth = 1.5 * dpr; g.strokeStyle = '#ffffffa0'; g.beginPath(); ons.forEach((at, i) => { const p = at(him.x, him.z); if (i) g.lineTo(...p); else g.moveTo(...p); }); g.stroke(); g.setLineDash([]); ons.forEach((at, i) => { if (i === him.floor) return; const [x, y] = at(him.x, him.z); g.beginPath(); g.ellipse(x, y, 6 * dpr, 3 * dpr, 0, 0, 7); g.strokeStyle = '#ffffffc0'; g.stroke(); }); }
    this.names = names({ w, h: high, dpr }, this.parts, floor, { ...this.city, goal: this.goal, bosses: this.bosses, tales: this.tales }, (t, size, weight) => { g.font = `${weight} ${size * dpr}px ${FONT}`; return g.measureText(t).width; });
    for (const { id, name, x, foot, size, free, dot } of this.names) {
      if (dot) { disc(g, dot[0], dot[1], 3.2 * dpr, '#fff1d6', '#0b0809', 1.4 * dpr); text(name, x, foot - 1.5 * dpr, size, '#fff1d6'); continue; }
      text(name, x, foot - size * 1.05 * dpr, size, free ? '#fff1d6' : '#b9ab99', free ? 700 : 600); text(this.part(id) ?? (small ? this.levels(id) : `Level ${this.levels(id)}`), x, foot - 2 * dpr, Math.max(12, size * 0.86), warns(this.foes(id)) && !this.part(id) ? (free ? '#ff8a78' : '#cc7a6c') : free ? '#ffcf7a' : '#978978');
    }
    this.dots = stops.flatMap((t) => { const f = all[SHEETS[t.district]?.floor ?? -1]; return f && (!small || f === all[floor]) ? [{ id: t.district, p: f.at(t.at.x, t.at.z) }] : []; }); this.finger = 22 * dpr;
    for (const t of stops) { const s = SHEETS[t.district]; if (!s) continue; const [x, y] = ons[s.floor]!(t.at.x, t.at.z), r = (small && s.floor !== floor ? 4 : 7) * dpr; disc(g, x, y, r, '#0e2b2a', COLOURS.stop, 2 * dpr); disc(g, x, y, r * 0.34, COLOURS.stop); }
    for (const t of this.tales) { const s = SHEETS[t.district]!; if (small && s.floor !== floor) continue; const [x, y] = ons[s.floor]!(t.at.x, t.at.z); calls(g, x, y - 3 * dpr, dpr); }
    for (const b of this.bosses) { const s = SHEETS[b.district!]; if (!s || (small && s.floor !== floor)) continue; const [x, y] = ons[s.floor]!(b.at.x, b.at.z); crown(g, b, x, y - 11 * dpr, dpr); }
    if (goal && SHEETS[goal.district]) { const m = goal.at ?? middle(SHEETS[goal.district]!), [x, y0] = ons[SHEETS[goal.district]!.floor]!(m.x, m.z), r = (7.5 + Math.sin(this.beat * 4) * 0.8) * dpr, y = y0 - 14 * dpr; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); g.fillStyle = COLOURS.goal; g.fill(); g.lineWidth = 1.6 * dpr; g.strokeStyle = '#0b0809'; g.stroke(); }
    if (him) { const [x, y] = ons[him.floor]!(him.x, him.z), a = him.facing, r = 9 * dpr, sx = Math.sin(a), sy = Math.cos(a) * 0.75; g.beginPath(); g.moveTo(x + sx * r, y + sy * r); g.lineTo(x + -sx * r * 0.7 + sy * r * 0.8, y - sy * r * 0.7 - sx * r * 0.6); g.lineTo(x - sx * r * 0.25, y - sy * r * 0.25); g.lineTo(x - sx * r * 0.7 - sy * r * 0.8, y - sy * r * 0.7 + sx * r * 0.6); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.5 * dpr; g.strokeStyle = '#0b0809'; g.stroke(); }
  }
  /** its small drawings, and the railway */
  private stands(g: CanvasRenderingContext2D, s: Sheet, at: On, dpr: number, k: number): void {
    const lines = (all: readonly (readonly XZ[])[], [x0, z0]: XZ, colour: string): void => { const [x, y] = at(x0, z0); g.beginPath(); for (const l of all) l.forEach(([a, up], i) => (i ? g.lineTo(x + a * k, y - up * k) : g.moveTo(x + a * k, y - up * k))); g.lineWidth = 1.5 * dpr; g.strokeStyle = colour; g.stroke(); };
    for (const d of s.drawn ?? []) { lines(d.lines, d.at, COLOURS.line); if (d.red) lines(d.red, d.at, COLOURS.red); }
    if (!s.rail) return; const { z, up, from, to, legs, train } = s.rail, deck = 4;
    g.beginPath(); for (const x of legs) for (const q of [-3, 3]) { g.moveTo(...at(x + q, z)); g.lineTo(...at(x + q / 2, z, up)); } g.lineWidth = 1.2 * dpr; g.strokeStyle = '#8d7750'; g.stroke();
    g.beginPath(); for (const u of [up, up + deck]) { g.moveTo(...at(from, z, u)); g.lineTo(...at(to, z, u)); } for (let x = from; x < to; x += 9) { g.moveTo(...at(x, z, up)); g.lineTo(...at(x + 4.5, z, up + deck)); g.lineTo(...at(Math.min(to, x + 9), z, up)); } g.lineWidth = 1.1 * dpr; g.strokeStyle = COLOURS.line; g.stroke();
    const cars = Math.round((train[1] - train[0]) / 14); for (let i = 0; i < cars; i++) { const [x, y] = at(train[0] + i * 14, z, up + deck + 8); g.fillStyle = '#2a1d16'; g.fillRect(x, y, 13 * k, 8 * k); g.lineWidth = 1.2 * dpr; g.strokeStyle = COLOURS.edge; g.strokeRect(x, y, 13 * k, 8 * k); g.fillStyle = '#ffe2a0'; for (let q = 0; q < 3; q++) g.fillRect(x + (2 + q * 3.6) * k, y + 2.2 * k, 2.2 * k, 2.4 * k); }
  }
}
const disc = (g: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, edge?: string, wide = 0): void => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fill; g.fill(); if (edge) { g.lineWidth = wide; g.strokeStyle = edge; g.stroke(); } };
/** closed as yet, or open in part: dark, with fine lines across */
function hatched(g: CanvasRenderingContext2D, ground: string, line: string): CanvasPattern | null {
  const c = document.createElement('canvas'), n = 12; c.width = c.height = n; const p = c.getContext('2d')!; p.fillStyle = ground; p.fillRect(0, 0, n, n); p.strokeStyle = line; p.lineWidth = 2.4; p.beginPath(); for (const o of [-n, 0, n]) { p.moveTo(o - 2, n + 2); p.lineTo(o + n + 2, -2); } p.stroke(); return g.createPattern(c, 'repeat');
}
