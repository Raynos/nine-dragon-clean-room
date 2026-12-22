// A scene at any moment. Once the takes are chosen every cue has its time, and everything below is a plain function of that
// time: nothing is kept between two calls, so a scene can be stepped, jumped about in, skipped or filmed and is always the
// same. The player (player.ts) adds the clock, the hero and the safety.
import { guessLength, spoken, type Words } from '../audio/voices/line';
import { vnoise } from '../core/rng';
import type { FacePose } from '../hero/anim/face';
import { type Ask, askFaults, Asking } from '../play/ask';
import { type At, type EventCue, type Grip, type LineCue, PARTS, type P3, type Part, type SceneData, type Shot, type Target, type Where } from './data';
import { script } from './script';
import { frameShot, isTall, type Pose, type Subject, wrap } from './shot';
import { bodyPoint, type Hand, type Held, partPoint, reach, stands } from './stance';

export interface Spoken { id: string; who: string; name: string; line: Words; key: string; t: number; end: number; subs?: LineCue['subs'] }
type Timed<C> = Omit<C, 't'> & { t: number };
type Item<K extends keyof SceneData> = NonNullable<SceneData[K]> extends readonly (infer C)[] ? C : never;
type KeyOf<K extends keyof SceneData> = NonNullable<SceneData[K]> extends Readonly<Record<string, readonly (infer C)[]>> ? C : never;

/** off the ground: how, the speed upwards it begins with (m/s), and how hard it is pulled down (m/s²) */
interface Air { how: 'drop' | 'leap' | 'haul' | 'reel' | 'hang'; vy: number; g: number; hook?: Target }
/** one walk, straight: off at `v0` m/s, up to `top`, and down to a stop. Or one flight */
interface Leg { t: number; end: number; a: P3; b: P3; len: number; v0: number; top: number; /** m/s² off the mark */ up: number; air?: Air }
interface Facing { t: number; over: number; to: number | Target }
interface Way { start: P3; legs: Leg[]; facings: Facing[]; height: number }

/** what a body is told each frame: the same names as HeroState (hero/state.ts) */
export interface ActorPose {
  /** A moving floor carries the actor's foot plants between drawn frames. */
  on?: Live['base'];
  pos: P3; facing: number; vel: P3;
  seat?: number;
  down?: import('../hero/state').HeroState['down'];
  low?: boolean;
  contact?: import('../hero/state').Contact;
  lookAt: P3 | null; gaze: P3 | null;
  /** the gesture and the seconds since it began; the rig knows how long it lasts unless `for` says */
  action: { name: string; t: number; for?: number } | null;
  face: FacePose;
  line: { key: string; t: number } | null;
  /** how it holds itself, when the scene says */
  held?: Held;
  /** off the ground: how, for how long now (s), and what the line goes to */
  air?: { how: Air['how']; t: number; hook: P3 | null };
  /** came down so long ago (s), and how fast (m/s) */
  landed?: { t: number; v: number };
  /** a sword clip, and where in it (hero/anim/blows.ts) */
  strike?: { clip: string; u: number };
  /** the player has them again: the pose is only where they are */
  own?: true;
}
/** what a scene cannot know of itself */
export interface Live {
  aspect: number;
  /** the scene's floor in the world: the origin's, going along with a car */
  base: P3 & { yaw: number };
  /** Rise per world metre under an upright lens or actor on a moving deck. */
  grade?: { x: number; z: number };
  /** where the player's character is, when the scene does not move them */
  hero: { pos: P3; facing: number; vel: P3 };
  /** the ground's height under a point near it */
  floor?(p: P3): number;
  /** how high the subtitles reach on the screen, -1 to 1 */
  subs?: number;
  /** degrees each shot has been swung round, to see past a wall (safe.ts) */
  swing?: readonly number[];
  /** how much of every shake the player wants, 0 to 1 */
  shakes?: number;
}

const PACE = 1.35, TRACK = 2;
/** a walker is at their pace in this long (s), and brakes this hard (m/s²): the proof scene's own walk */
const OFF = 0.22, BRAKE = 6.5;
/** things fall as they do in the world, not as the hero does (m/s²) */
export const FALL = 9.8;
/** how a stance is reached */
const CURVE = { ease: (x: number) => ease(x), fall: (x: number) => clamp01(x) ** 2, snap: (x: number) => 1 - (1 - clamp01(x)) ** 3 } as const;
/** a slowing of time comes and goes in this long (s of the scene) */
const SLOWING = 0.08;
/** a button is lit this long (s) before anybody has seen it and moved a thumb */
const SEES = 0.8;
/** how long a press takes somebody who does it well (s) */
export function pressTakes(ask: Ask): number {
  const { how, secs, times } = new Asking(ask);
  return how === 'knock' ? times * 0.3 : how === 'squeeze' ? secs * (times - 1) : how === 'click' ? 0 : secs + (ask.alone ? 0.5 : 0);
}
const TURN = 0.6;
const RAD = Math.PI / 180;
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
/** after a line's name */
const AT = /^(\$)?(?:#(\d+))?([+-]\d*\.?\d+)?$/;
const wordsIn = (l: Words) => spoken(l.text).split(' ').length;

/* (a story may have a type for its own lines) */
export interface Takes {
  /** which take of a line, from 1 */
  take(line: any): number;
  /** seconds; 0 when nobody has recorded it */
  length(line: any, take: number): number;
  /** when each word starts, if that is known by now */
  words?(key: any): readonly number[] | null;
}

export class Score {
  readonly length: number;
  readonly lines: Spoken[];
  readonly events: (Timed<EventCue> & { id: string })[];
  readonly sounds: Timed<Item<'sounds'>>[];
  readonly music: Timed<Item<'music'>>[];
  readonly shots: (Timed<Shot> & { end: number })[];
  /** what this scene calls the player's character */
  readonly hero: string;
  /** everyone in it but them */
  readonly others: string[];
  private readonly starts = new Map<string, Spoken>();
  private readonly ways = new Map<string, Way>();
  readonly presses: (Timed<Item<'presses'>> & { end: number })[];
  /** from here on the hero is the player's; Infinity: never while it lasts */
  readonly liveAt: number;
  private readonly slows: Timed<Item<'slow'>>[];
  private readonly shaken: Timed<Item<'shakes'>>[];
  private readonly titled: Timed<Item<'titles'>>[];
  private readonly blacked: Timed<Item<'blacks'>>[];
  private readonly leans: Timed<Item<'leans'>>[];
  private readonly setting: Timed<Item<'sets'>>[];
  private readonly keyed: { [K in 'looks' | 'gestures' | 'faces' | 'stances' | 'blows']: Map<string, Timed<KeyOf<K>>[]> };

  constructor(readonly data: SceneData, private takes: Takes) {
    this.hero = Object.entries(data.cast).find(([, c]) => c.role === 'courier')?.[0] ?? 'hero';
    // the lines first, each when the one it hangs on is known
    const todo = [...(data.lines ?? [])];
    while (todo.length) {
      const i = todo.findIndex((l) => typeof l.at === 'number' || this.anchor(l.at));
      if (i < 0) this.bad(`line ${todo[0].cue ?? todo[0].id} hangs on ${JSON.stringify(todo[0].at)}, which never comes`);
      const [l] = todo.splice(i, 1), said: Words = l.say === undefined ? script().line(l.id) : { who: l.who, lang: l.sub ? 'cmn' : 'en', text: l.say, sub: l.sub, kind: 'story' }, id = l.cue ?? l.id, take = l.take ?? takes.take(l.id), t = this.time(l.at);
      if (this.starts.has(id)) this.bad(`two lines are called ${id}: give one a cue`);
      if (!(l.who in data.cast)) this.bad(`${l.who} speaks and is not in the cast`);
      this.starts.set(id, { id, who: l.who, name: script().name(said.who), line: said, key: `${l.id}.${take}`, t, end: t + (takes.length(l.id, take) || guessLength(said)), subs: l.subs });
    }
    this.lines = [...this.starts.values()].sort((a, b) => a.t - b.t);
    const when = <C extends { t: At }>(list: readonly C[] | undefined): Timed<C>[] => (list ?? []).map((c) => ({ ...c, t: this.time(c.t) })).sort((a, b) => a.t - b.t);
    const each = <C extends { t: At }>(keys: Readonly<Record<string, readonly C[]>> | undefined) => {
      for (const who of Object.keys(keys ?? {})) if (!(who in data.cast)) this.bad(`${who} is not in the cast`);
      return new Map(Object.entries(keys ?? {}).map(([who, list]) => [who, when(list)]));
    };
    this.keyed = { looks: each(data.looks), gestures: each(data.gestures), faces: each(data.faces), stances: each(data.stances), blows: each(data.blows) };
    this.leans = when(data.leans); this.setting = when(data.sets); this.sounds = when(data.sounds); this.music = when(data.music);
    this.slows = when(data.slow); this.shaken = when(data.shakes); this.titled = when(data.titles); this.blacked = when(data.blacks);
    this.presses = when(data.presses).map((p) => ({ ...p, end: p.t + p.wait }));
    this.liveAt = data.live === undefined ? Infinity : this.time(data.live);
    this.events = when(data.events).map((e) => ({ ...e, id: e.id ?? e.do }));
    if (new Set(this.events.map((e) => e.id)).size < this.events.length) this.bad('two events have one id');

    const cuts: [string, number][] = [];
    this.others = Object.keys(data.cast).filter((w) => w !== this.hero);
    const moves = each(data.moves), flights = each(data.flights), turns = each(data.turns);
    for (const [who, c] of Object.entries(data.cast)) this.ways.set(who, this.way(cuts, who, c, moves.get(who) ?? [], flights.get(who) ?? [], turns.get(who) ?? []));
    if (data.kind !== 'framed' && (moves.has(this.hero) || flights.has(this.hero))) this.bad('only a framed scene moves the hero');
    if (flights.has(this.hero) && !data.holds) this.bad('the hero leaves the ground in it, so it must hold him');
    const aims = [...Object.values(data.turns ?? {}).flat().map((x) => x.to), ...Object.values(data.looks ?? {}).flat().flatMap((x) => [x.at, x.eyes]), ...(data.leans ?? []).map((x) => x.to), ...(data.sounds ?? []).map((x) => x.at), ...(data.shots ?? []).flatMap((s) => [...s.frame, ...(s.tall?.frame ?? [])]), ...Object.values(data.flights ?? {}).flat().map((x) => x.hook), ...Object.values(data.stances ?? {}).flat().flatMap((x) => [x.right, x.left, x.footR, x.footL]).filter((x): x is Target => typeof x === 'string' || Array.isArray(x))];
    for (const a of aims) if (typeof a === 'string') { const [who, part] = a.split(':'); if ((who !== 'hero' && !(who in data.cast)) || !(part in PARTS)) this.bad(`nothing is called ${a}`); }

    const last = Math.max(0, ...this.lines.map((l) => l.end), ...[...this.ways.values()].flatMap((w) => w.legs.map((l) => l.end)), ...this.events.map((e) => e.t), ...this.titled.map((x) => x.t + x.for), ...this.blacked.map((x) => x.t + x.for), ...this.presses.map((x) => x.end));
    this.length = data.length === undefined ? last + 0.5 : this.time(data.length);
    const late = [...this.lines.map((l) => [l.id, l.end] as const), ...this.events.map((e) => [e.id, e.t] as const)].find(([, t]) => t > this.length + 1e-6);
    if (late) this.bad(`it ends at ${this.length.toFixed(2)} s, before ${late[0]} is over`);
    const shots = when(data.shots);
    if (data.kind === 'framed' ? !shots.length || shots[0].t > 0 : shots.length) this.bad(data.kind === 'framed' ? 'a framed scene needs a shot from its first moment' : `a scene of kind ${data.kind} leaves the camera to the player: use leans`);
    this.shots = shots.map((s, i) => ({ ...s, end: shots[i + 1]?.t ?? this.length }));
    if (data.kind !== 'framed' && (this.presses.length || data.live !== undefined || data.holds)) this.bad('only a framed scene waits for a press, holds the hero or gives him back');
    for (const [who, t] of cuts) if (!this.shots.some((s) => Math.abs(s.t - t) < 1e-3)) this.bad(`${who} is somewhere else at ${t.toFixed(2)} s, where there is no cut`);
    this.presses.forEach((p, i) => {
      const wrong = askFaults(Object.fromEntries(Object.entries(p).filter(([k]) => !['t', 'end', 'wait', 'keeps'].includes(k))));
      if (wrong.length) this.bad(`the press at ${p.t.toFixed(2)} s: ${wrong.join('; ')}`);
      if (p.wait < pressTakes(p) + SEES - 1e-6) this.bad(`the press at ${p.t.toFixed(2)} s takes ${pressTakes(p).toFixed(1)} s and is lit for ${p.wait} s: too short to see it and do it`);
      if (this.slows.some((s) => s.t < p.end - 1e-3 && s.t + s.for > p.t + 1e-3)) this.bad(`time goes slowly during the press at ${p.t.toFixed(2)} s`);
      if (p.keeps && (!/^[\w-]+\.[\w-]+$/.test(p.keeps.choice) || p.keeps.pressed === p.keeps.left)) this.bad(`the press at ${p.t.toFixed(2)} s keeps a choice, as "<quest>.<choice>" and two answers that differ`);
      if (p.keeps && this.presses.some((q) => q !== p && q.keeps?.choice === p.keeps!.choice)) this.bad(`two presses keep ${p.keeps.choice}`);
      if (this.presses[i + 1] && this.presses[i + 1].t < p.end) this.bad('two presses at once');
      if (p.end > this.liveAt) this.bad('he has his controls back before a press');
      // (nothing comes of it, so nothing is cut)
      if (p.refuses) { if (p.keeps) this.bad('a press that is refused chooses nothing'); return; }
      if (!this.shots.some((s) => Math.abs(s.t - p.end) < 1e-3)) this.bad(`the press at ${p.t.toFixed(2)} s ends at ${p.end.toFixed(2)} s, where there is no cut`);
      const over = this.lines.find((l) => l.t < p.end && l.end > p.t);
      if (over) this.bad(`the press at ${p.t.toFixed(2)} s would cut ${over.id} short`);
    });
    const slowed = this.lines.find((l) => this.slows.some((s) => l.t < s.t + s.for && l.end > s.t));
    if (slowed) this.bad(`${slowed.id} is spoken while time goes slowly`);
  }

  // ---------------------------------------------------------------- its clock
  /** how fast its time goes, 1 as ours */
  pace(t: number): number {
    let v = 1;
    for (const s of this.slows) { const k = Math.min(ease((t - s.t + SLOWING / 2) / SLOWING), ease((s.t + s.for + SLOWING / 2 - t) / SLOWING)); if (k > 0) v += (s.to - v) * k; }
    return v;
  }
  /** how long it is to somebody who watches (s), between two of its moments; every press waited out */
  lasts(from = 0, to = this.length): number {
    const n = Math.max(1, Math.ceil((to - from) * 120)), d = (to - from) / n;
    let sum = 0;
    for (let i = 0; i < n; i++) sum += d / this.pace(from + (i + 0.5) * d);
    return sum;
  }
  /** when something hits: a blow that lands, or a shock through the lens */
  get hits(): number[] { return [...this.shaken.map((x) => x.t), ...[...this.keyed.blows.values()].flat().map((b) => b.t + (b.parts?.[0] ?? 0))]; }
  /** when the first thing happens in it: a step, a leap, a blow, a word or a change; null: nothing does */
  get first(): number | null {
    const t = [...[...this.ways.values()].flatMap((w) => w.legs.map((l) => l.t)), ...[...this.keyed.blows.values(), ...this.keyed.stances.values()].flat().map((b) => b.t), ...this.lines.map((l) => l.t), ...this.events.map((e) => e.t), ...this.setting.map((x) => x.t)];
    return t.length ? Math.max(0, Math.min(...t)) : null;
  }
  /** the press it waits for now */
  press(t: number): Score['presses'][number] | null { return this.presses.find((p) => t >= p.t && t < p.end) ?? null; }
  title(t: number): (Timed<Item<'titles'>> & { k: number }) | null {
    const x = this.titled.filter((y) => y.t <= t && t < y.t + y.for).at(-1);
    return x ? { ...x, k: Math.min(1, (t - x.t) / 0.12, (x.t + x.for - t) / 0.3) } : null;
  }
  /** how black the picture is, 0 to 1 */
  black(t: number): number {
    return Math.max(0, ...this.blacked.filter((b) => b.t <= t && t < b.t + b.for).map((b) => Math.min(1, b.in ? (t - b.t) / b.in : 1, b.out ? (b.t + b.for - t) / b.out : 1)));
  }

  private bad(what: string): never { throw new Error(`scene ${this.data.id}: ${what}`); }

  /** the line a moment hangs on, and the rest of it (names have dashes and dots: the longest that fits) */
  private anchor(at: string): { l: Spoken; m: RegExpExecArray } | null {
    for (const id of [...this.starts.keys()].sort((a, b) => b.length - a.length)) { const m = at.startsWith(id) ? AT.exec(at.slice(id.length)) : null; if (m) return { l: this.starts.get(id)!, m }; }
    return null;
  }
  private time(at: At): number {
    if (typeof at === 'number') return at;
    const { l, m } = this.anchor(at) ?? this.bad(`no moment ${JSON.stringify(at)}`);
    const plus = m[3] ? Number(m[3]) : 0;
    if (!m[2]) return (m[1] ? l.end : l.t) + plus;
    const i = Number(m[2]) - 1;
    // (before its track is loaded, as if every word were as long)
    return l.t + (this.takes.words?.(l.key)?.[i] ?? ((l.end - l.t) * i) / wordsIn(l.line)) + plus;
  }

  private where(w: Where): P3 & { yaw?: number } {
    if (typeof w === 'string') return this.data.marks?.[w] ?? this.bad(`no mark called ${w}`);
    return w.length === 2 ? { x: w[0], y: 0, z: w[1] } : { x: w[0], y: w[1], z: w[2] };
  }

  private way(cuts: [string, number][], who: string, c: SceneData['cast'][string], moves: Timed<KeyOf<'moves'>>[], flights: Timed<KeyOf<'flights'>>[], turns: Timed<KeyOf<'turns'>>[]): Way {
    const start = this.where(c.at), way: Way = { start, legs: [], facings: [{ t: -1e9, over: 0, to: c.facing ?? start.yaw ?? 0 }], height: c.height ?? 1.75 };
    const walk = (m: Timed<KeyOf<'moves'>>) => {
      const now = onWay(way, m.t), b = this.where(m.to), len = Math.hypot(b.x - now.at.x, b.z - now.at.z);
      if (len < 0.01) return;
      const v = m.speed ?? PACE, up = v / OFF, v0 = Math.min(way.legs.length ? (way.legs.at(-1)!.air ? 0 : now.v) : (c.speed ?? 0), v, Math.sqrt(2 * BRAKE * len));
      const top = Math.max(v0, Math.min(v, Math.sqrt((2 * len + (v0 * v0) / up) / (1 / up + 1 / BRAKE))));
      const there = len - (top * top - v0 * v0) / (2 * up) - (top * top) / (2 * BRAKE);
      way.legs.push({ t: m.t, end: m.t + (top - v0) / up + top / BRAKE + there / top, a: now.at, b, len, v0, top, up });
    };
    const fly = (f: Timed<KeyOf<'flights'>>) => {
      const a = onWay(way, f.t).at, b = this.where(f.to), len = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), down = a.y - b.y;
      if (f.how === 'cut') { way.legs.push({ t: f.t, end: f.t, a: b, b, len: 0, v0: 0, top: 0, up: 0 }); const yaw = (b as { yaw?: number }).yaw; if (yaw !== undefined) way.facings.push({ t: f.t, over: 0, to: yaw }); cuts.push([who, f.t]); return; }
      if (f.how === 'drop' ? down <= 0.02 : !f.for) this.bad(f.how === 'drop' ? `${who} drops to a place that is not under them at ${f.t.toFixed(2)} s` : `${who} is in the air at ${f.t.toFixed(2)} s for no known time`);
      const over = f.how === 'drop' ? Math.sqrt((2 * down) / FALL) : f.for!;
      way.legs.push({ t: f.t, end: f.t + over, a, b, len, v0: 0, top: 0, up: 0, air: { how: f.how as Air['how'], vy: f.how === 'leap' ? (b.y - a.y) / over + (FALL * over) / 2 : 0, g: f.how === 'drop' || f.how === 'leap' ? FALL : 0, hook: f.hook } });
    };
    const all = [...moves.map((m) => ({ t: m.t, go: () => walk(m) })), ...flights.map((f) => ({ t: f.t, go: () => fly(f) }))].sort((a, b) => a.t - b.t);
    for (const x of all) {
      const last = way.legs.at(-1);
      if (last?.air && x.t < last.end - 1e-6) this.bad(`${who} is still in the air at ${x.t.toFixed(2)} s, until ${last.end.toFixed(2)} s`);
      x.go();
    }
    // facing: the way they walk; standing, what they were told to face last, or the mark's own way
    const walks = (t: number) => way.legs.find((l, i) => t >= l.t && t < Math.min(l.end, way.legs[i + 1]?.t ?? Infinity));
    way.legs.forEach((l, i) => {
      if (l.air || l.end === l.t) return;
      way.facings.push({ t: l.t, over: 0.4, to: Math.atan2(l.b.x - l.a.x, l.b.z - l.a.z) });
      if ((way.legs[i + 1]?.t ?? Infinity) <= l.end) return;
      const told = turns.filter((x) => x.t < l.end).at(-1)?.to, own = (l.b as { yaw?: number }).yaw;
      if (told || own !== undefined) way.facings.push({ t: l.end - 0.25, over: 0.6, to: told ?? own! });
    });
    for (const x of turns) if (x.to && (!walks(x.t) || walks(x.t)!.air)) way.facings.push({ t: x.t, over: x.over ?? TURN, to: x.to });
    way.facings.sort((a, b) => a.t - b.t);
    return way;
  }

  // ---------------------------------------------------------------- the actors
  private world(p: P3, live: Live): P3 {
    const { base } = live, s = Math.sin(base.yaw), c = Math.cos(base.yaw);
    const dx = p.x * c + p.z * s, dz = -p.x * s + p.z * c;
    const rise = live.grade ? dx * live.grade.x + dz * live.grade.z : 0;
    return { x: base.x + dx, y: base.y + p.y + rise, z: base.z + dz };
  }
  private stand(who: string, t: number, live: Live): { pos: P3; v: number } {
    const w = this.ways.get(who);
    if (!w || (who === this.hero && t >= this.liveAt)) return { pos: live.hero.pos, v: 0 };
    const { at, v, air } = onWay(w, t), pos = this.world(at, live);
    if (air) return { pos, v };
    // Aboard, world() already places the feet on the drawn car's slope. A
    // physics ray would hit the next simulation tick or a platform beside it.
    if (live.floor && !this.data.aboard && !this.data.deck) pos.y = live.floor(pos);
    return { pos, v };
  }
  /** is this one off the ground? */
  aloft(who: string, t: number): { how: Air['how']; t: number; hook?: Target; to: P3 } | null {
    const l = this.ways.get(who)?.legs.filter((x) => x.t <= t).at(-1);
    return l?.air && t < l.end ? { how: l.air.how, t: t - l.t, hook: l.air.hook, to: l.b } : null;
  }
  /** the flights of this one: from, to, and when */
  flown(who: string): { t: number; end: number }[] { return (this.ways.get(who)?.legs ?? []).filter((l) => l.air).map(({ t, end }) => ({ t, end })); }
  /** a place of the scene, in the world */
  at(p: Where, live: Live): P3 { return this.world(this.where(p), live); }
  /** does the scene itself say where this one is? (the hero, in a scene that leaves them to the player, it does not) */
  moves(who: string): boolean { return this.ways.has(who); }

  point(tg: Target, t: number, live: Live): P3 {
    if (typeof tg !== 'string') return this.world({ x: tg[0], y: tg[1], z: tg[2] }, live);
    const [name, part] = tg.split(':') as [string, Part], who = name === 'hero' ? this.hero : name, { pos } = this.stand(who, t, live), tall = this.ways.get(who)?.height ?? 1.75;
    if (!this.keyed.stances.has(who) && PARTS[part].fwd === undefined) return { x: pos.x, y: pos.y + (PARTS[part].up * tall) / 1.75, z: pos.z };
    const hand = part === 'handL' || part === 'handR';
    return partPoint(pos, this.facing(who, t, live), tall, this.held(who, t, live, hand), part);
  }
  /** How this one holds itself. `hands`: with its hands where they are put (each is asked where it is, so only when wanted) */
  held(who: string, t: number, live: Live, hands = true): Held {
    const out = stands(), list = who === this.hero && t >= this.liveAt ? [] : (this.keyed.stances.get(who) ?? []);
    let feet: P3 | null = null, yaw = 0;
    const tall = this.ways.get(who)?.height ?? 1.75, by = live.base.yaw;
    const to = (now: Hand | null, g: Grip | null, k: number): Hand | null => {
      if (g === null) return now && now.k * (1 - k) > 1e-4 ? { at: now.at, k: now.k * (1 - k) } : null;
      feet ??= this.stand(who, t, live).pos; yaw ||= this.facing(who, t, live);
      const own = typeof g === 'object' && 'by' in g, at = own ? bodyPoint(feet, yaw, tall, out, { left: g.by[0], up: g.by[1], fwd: g.by[2] }) : this.point(g, t, live);
      if (!now) return { at, k, out: own };
      return { at: { x: now.at.x + (at.x - now.at.x) * k, y: now.at.y + (at.y - now.at.y) * k, z: now.at.z + (at.z - now.at.z) * k }, k: now.k + (1 - now.k) * k, out: own };
    };
    const at = (x: (typeof list)[number]) => CURVE[x.how ?? 'ease'](x.over === 0 ? 1 : (t - x.t) / (x.over ?? 0.4));
    // the body first: the hands hang on it
    for (const x of list) {
      if (x.t > t) break;
      const k = at(x);
      if (x.lean) { const a = x.lean[1] * RAD + by; out.lean.x += (x.lean[0] * Math.sin(a) - out.lean.x) * k; out.lean.z += (x.lean[0] * Math.cos(a) - out.lean.z) * k; }
      for (const n of ['crouch', 'bend', 'twist', 'fistR', 'fistL'] as const) if (x[n] !== undefined) out[n] += (x[n]! - out[n]) * k;
    }
    if (hands) for (const x of list) {
      if (x.t > t) break;
      const k = at(x);
      if (x.right !== undefined) out.right = to(out.right, x.right, k);
      if (x.left !== undefined) out.left = to(out.left, x.left, k);
      if (x.footR !== undefined) out.footR = to(out.footR, x.footR, k);
      if (x.footL !== undefined) out.footL = to(out.footL, x.footL, k);
    }
    return out;
  }
  /** by how much (m) this one's hands fall short of what they are put on */
  short(who: string, t: number, live: Live): number {
    // (on a line that hauls him the hand is only held out along it)
    if (this.aloft(who, t)?.how === 'haul') return 0;
    const h = this.held(who, t, live), { pos } = this.stand(who, t, live), yaw = this.facing(who, t, live), tall = this.ways.get(who)?.height ?? 1.75;
    return Math.max(0, ...(['right', 'left'] as const).map((s) => (h[s] && !h[s]!.out && h[s]!.k > 0.95 ? reach(pos, yaw, tall, h, s, h[s]!.at).short : 0)));
  }
  facing(who: string, t: number, live: Live): number {
    const w = this.ways.get(who);
    if (!w) return live.hero.facing;
    const { pos } = this.stand(who, t, live);
    let yaw = 0;
    for (const f of w.facings) {
      if (f.t > t) break;
      let to: number;
      if (typeof f.to === 'number') to = f.to + live.base.yaw;
      // (to where they stand, whatever part of them was named: two who face each other must not each wait for the other)
      else { const name = typeof f.to === 'string' ? f.to.split(':')[0] : '', p = typeof f.to === 'string' ? this.stand(name === 'hero' ? this.hero : name, t, live).pos : this.point(f.to, t, live); to = Math.atan2(p.x - pos.x, p.z - pos.z); }
      yaw = f.over ? yaw + wrap(to - yaw) * ease((t - f.t) / f.over) : to;
    }
    return wrap(yaw);
  }

  actor(who: string, t: number, live: Live): ActorPose {
    if (who === this.hero && t >= this.liveAt) return { pos: live.hero.pos, facing: live.hero.facing, vel: live.hero.vel, lookAt: null, gaze: null, action: null, face: {}, line: null, own: true };
    const now = <T extends { t: number }>(m: Map<string, T[]>) => m.get(who)?.filter((x) => x.t <= t).at(-1);
    const { pos, v } = this.stand(who, t, live), facing = this.facing(who, t, live);
    const look = now(this.keyed.looks), act = now(this.keyed.gestures), said = this.lines.filter((l) => l.who === who && l.t <= t && t < l.end).at(-1);
    const on = (tg: Target | null | undefined) => (tg ? this.point(tg, t, live) : null);
    // along the ground it walks on, up a stair too
    const on2 = v > 0 ? this.stand(who, t + 0.05, live).pos : pos;
    const air = this.aloft(who, t), down = this.ways.get(who)?.legs.filter((l) => l.air && l.end <= t && l.end > t - 3).at(-1), cut = now(this.keyed.blows);
    let u = -1;
    if (cut) { const [wind, strike, rest] = cut.parts ?? [0.15, 0.07, 0.28], n = t - cut.t; u = n < wind ? n / wind : n < wind + strike ? 1 + (n - wind) / strike : 2 + (n - wind - strike) / rest; }
    return {
      ...(this.keyed.stances.has(who) ? { held: this.held(who, t, live) } : {}),
      ...(air ? { air: { how: air.how, t: air.t, hook: air.hook ? this.point(air.hook, t, live) : null } } : {}),
      ...(down ? { landed: { t: t - down.end, v: Math.abs(down.air!.vy - down.air!.g * (down.end - down.t)) } } : {}),
      ...(cut && u >= 0 && u < 3 ? { strike: { clip: cut.clip, u } } : {}),
      on: this.data.aboard || this.data.deck ? { ...live.base, y: pos.y } : undefined,
      pos, facing, vel: { x: (on2.x - pos.x) / 0.05, y: (on2.y - pos.y) / 0.05, z: (on2.z - pos.z) / 0.05 },
      lookAt: on(look?.at), gaze: on(look?.eyes === undefined ? look?.at : look.eyes),
      action: act && (act.for === undefined || t < act.t + act.for) ? { name: act.name, t: t - act.t, for: act.for } : null,
      face: { ...now(this.keyed.faces)?.pose }, line: said ? { key: said.key, t: t - said.t } : null,
    };
  }

  // ---------------------------------------------------------------- the lens
  shotAt(t: number): number { let i = 0; while (i + 1 < this.shots.length && this.shots[i + 1].t <= t) i++; return i; }
  /** the shot as this screen has it */
  shot(i: number, aspect: number): Timed<Shot> & { end: number } { const s = this.shots[i]; return isTall(aspect) && s.tall ? { ...s, ...s.tall } : s; }

  /** what must be in frame `t` seconds in, for shot `i` */
  subjects(i: number, t: number, live: Live): Subject[] {
    return this.shot(i, live.aspect).frame.map((tg) => {
      const part = typeof tg === 'string' ? (tg.split(':')[1] as Part) : null;
      return { at: this.point(tg, t, live), r: part ? PARTS[part].r : 0.1, face: part === 'eyes' || part === 'head' || part === 'top' };
    });
  }
  /** The lens, how much of the player's own camera is in it (0 to 1), and the middle of what it frames. */
  lens(t: number, live: Live): Pose & { play: number; centre: P3 } {
    const i = this.shotAt(t), s = this.shot(i, live.aspect), u = Math.max(0, t - s.t), part = Math.min(1, u / Math.max(0.1, s.end - s.t)), k = ease(part);
    // what a lens that closes on a walker at this rate would see: where they were a moment ago
    const rate = s.track ?? TRACK, seen = rate > 0 ? t - (1 - Math.exp(-rate * u)) / rate : s.t;
    const at = (p: readonly [number, number, number]) => this.world({ x: p[0], y: p[1], z: p[2] }, live), a = s.from && at(s.from), b = s.to && at(s.to);
    const { pose, centre } = frameShot(this.subjects(i, seen, live), {
      az: live.base.yaw + (s.az + (live.swing?.[i] ?? 0) + (s.orbit ?? 0) * part) * RAD, el: s.el * RAD, fov: s.fov, fill: s.fill ?? 0.6, push: 1 + ((s.push ?? 1) - 1) * k, lead: s.lead ?? [0, 0],
      from: a && b ? { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k } : a,
    }, live.aspect, live.subs);
    // held by a person: it breathes
    const h = 0.0035;
    pose.pitch += h * (Math.sin(t * 1.3) + 0.5 * Math.sin(t * 2.9 + 1)); pose.yaw += h * (Math.sin(t * 1.1 + 2) + 0.5 * Math.sin(t * 2.3));
    pose.roll += ((s.roll ?? 0) + ((s.rollTo ?? s.roll ?? 0) - (s.roll ?? 0)) * k) * RAD;
    for (const [n, x] of this.shaken.entries()) {
      const left = 1 - (t - x.t) / x.for, a = left > 0 && left <= 1 ? x.power * left * left * (live.shakes ?? 1) : 0;
      if (!a) continue;
      const j = (o: number) => (vnoise(t * 26 + o, n * 3.7 + o) * 2 - 1) * a;
      pose.yaw += j(3) * 0.03; pose.pitch += j(17) * 0.035; pose.roll += j(29) * 0.03;
      pose.eye = { x: pose.eye.x + j(41) * 0.05, y: pose.eye.y + j(53) * 0.07, z: pose.eye.z + j(67) * 0.05 };
    }
    const { from, into } = s.follow ?? {}, over = ([x, y]: readonly [number, number]) => ease((u - x) / Math.max(1e-3, y - x));
    return { ...pose, centre, play: from ? 1 - over(from) : into ? over(into) : 0 };
  }

  /** how the player's own camera leans now */
  lean(t: number, live: Live): { to: P3; pull: number; zoom: number } | null {
    const l = this.leans.filter((x) => x.t <= t && t < x.t + x.for).at(-1);
    if (!l) return null;
    const k = ease((t - l.t) / 0.8) * ease((l.t + l.for - t) / 0.8);
    return { to: this.point(l.to, t, live), pull: (l.pull ?? 0.5) * k, zoom: (l.zoom ?? 0) * k };
  }
  /** the place's numbers now; `was`: what each is when no scene touches it */
  sets(t: number, was: (name: string) => number): Map<string, number> {
    const out = new Map<string, number>();
    for (const c of this.setting) if (c.t <= t) { const v = out.get(c.set) ?? was(c.set); out.set(c.set, v + (c.to - v) * ease((t - c.t) / Math.max(1e-3, c.over ?? 1))); }
    return out;
  }
  /** what is left so when the scene is over */
  staying(): Map<string, number> { return new Map(this.setting.filter((s) => s.stay).map((s) => [s.set, s.to])); }
}

function onWay(w: Way, t: number): { at: P3; v: number; air?: Air } {
  const l = w.legs.filter((x) => x.t <= t).at(-1);
  if (!l) return { at: w.start, v: 0 };
  if (l.air) {
    const n = Math.min(t, l.end) - l.t, k = n / (l.end - l.t), { how, vy, g } = l.air;
    if (t >= l.end) return { at: l.b, v: 0 };
    // (a line hauls harder and harder; what falls has the level speed it set out with)
    const j = how === 'haul' ? k * (0.45 + 0.55 * k) : how === 'reel' ? 1 - (1 - k) ** 2.6 : k;
    return { at: { x: l.a.x + (l.b.x - l.a.x) * j, y: g ? l.a.y + vy * n - (g * n * n) / 2 : l.a.y + (l.b.y - l.a.y) * j, z: l.a.z + (l.b.z - l.a.z) * j }, v: 1, air: l.air };
  }
  const { s, v } = along(l, t), k = l.len ? s / l.len : 1;
  return { at: { x: l.a.x + (l.b.x - l.a.x) * k, y: l.a.y + (l.b.y - l.a.y) * k, z: l.a.z + (l.b.z - l.a.z) * k }, v };
}
/** metres gone, and the speed there */
function along(l: Leg, t: number): { s: number; v: number } {
  const u = t - l.t, left = l.end - t, up = (l.top - l.v0) / l.up;
  if (left <= 0 || !l.len) return { s: l.len, v: 0 };
  if (u < up) return { s: l.v0 * u + (l.up * u * u) / 2, v: l.v0 + l.up * u };
  if (left < l.top / BRAKE) return { s: l.len - (BRAKE * left * left) / 2, v: BRAKE * left };
  return { s: ((l.top + l.v0) / 2) * up + l.top * (u - up), v: l.top };
}
