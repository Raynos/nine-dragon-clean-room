// A scene at any moment. Once the takes are chosen every cue has its time, and everything below is a plain function of that
// time: nothing is kept between two calls, so a scene can be stepped, jumped about in, skipped or filmed and is always the
// same. The player (player.ts) adds the clock, the hero and the safety.
import { SPEAKERS, guessLength, line, spoken, type Line, type LineId } from '../audio/voices/lines';
import type { TakeKey } from '../audio/voices/shelf';
import type { FacePose } from '../hero/anim/face';
import { type At, type EventCue, type LineCue, PARTS, type P3, type Part, type SceneData, type Shot, type Target, type Where } from './data';
import { frameShot, isTall, type Pose, type Subject, wrap } from './shot';

export interface Spoken { id: string; who: string; name: string; line: Line; key: TakeKey; t: number; end: number; subs?: LineCue['subs'] }
type Timed<C> = Omit<C, 't'> & { t: number };
type Item<K extends keyof SceneData> = NonNullable<SceneData[K]> extends readonly (infer C)[] ? C : never;
type KeyOf<K extends keyof SceneData> = NonNullable<SceneData[K]> extends Readonly<Record<string, readonly (infer C)[]>> ? C : never;

/** one walk, straight: off at `v0` m/s, up to `top`, and down to a stop */
interface Leg { t: number; end: number; a: P3; b: P3; len: number; v0: number; top: number; /** m/s² off the mark */ up: number }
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
  line: { key: TakeKey; t: number } | null;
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
}

const PACE = 1.35, TRACK = 2;
/** a walker is at their pace in this long (s), and brakes this hard (m/s²): the proof scene's own walk */
const OFF = 0.22, BRAKE = 6.5;
const RAD = Math.PI / 180;
export const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
/** after a line's name */
const AT = /^(\$)?(?:#(\d+))?([+-]\d*\.?\d+)?$/;
const wordsIn = (l: Line) => spoken(l.text).split(' ').length;

export interface Takes {
  /** which take of a line, from 1 */
  take(line: LineId): number;
  /** seconds; 0 when nobody has recorded it */
  length(line: LineId, take: number): number;
  /** when each word starts, if that is known by now */
  words?(key: TakeKey): readonly number[] | null;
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
  private readonly leans: Timed<Item<'leans'>>[];
  private readonly setting: Timed<Item<'sets'>>[];
  private readonly keyed: { [K in 'looks' | 'gestures' | 'faces']: Map<string, Timed<KeyOf<K>>[]> };

  constructor(readonly data: SceneData, private takes: Takes) {
    this.hero = Object.entries(data.cast).find(([, c]) => c.role === 'courier')?.[0] ?? 'hero';
    // the lines first, each when the one it hangs on is known
    const todo = [...(data.lines ?? [])];
    while (todo.length) {
      const i = todo.findIndex((l) => typeof l.at === 'number' || this.anchor(l.at));
      if (i < 0) this.bad(`line ${todo[0].cue ?? todo[0].id} hangs on ${JSON.stringify(todo[0].at)}, which never comes`);
      const [l] = todo.splice(i, 1), said = line(l.id), id = l.cue ?? l.id, take = l.take ?? takes.take(l.id), t = this.time(l.at);
      if (this.starts.has(id)) this.bad(`two lines are called ${id}: give one a cue`);
      if (!(l.who in data.cast)) this.bad(`${l.who} speaks and is not in the cast`);
      this.starts.set(id, { id, who: l.who, name: SPEAKERS[said.who].name, line: said, key: `${l.id}.${take}`, t, end: t + (takes.length(l.id, take) || guessLength(said)), subs: l.subs });
    }
    this.lines = [...this.starts.values()].sort((a, b) => a.t - b.t);
    const when = <C extends { t: At }>(list: readonly C[] | undefined): Timed<C>[] => (list ?? []).map((c) => ({ ...c, t: this.time(c.t) })).sort((a, b) => a.t - b.t);
    const each = <C extends { t: At }>(keys: Readonly<Record<string, readonly C[]>> | undefined) => {
      for (const who of Object.keys(keys ?? {})) if (!(who in data.cast)) this.bad(`${who} is not in the cast`);
      return new Map(Object.entries(keys ?? {}).map(([who, list]) => [who, when(list)]));
    };
    this.keyed = { looks: each(data.looks), gestures: each(data.gestures), faces: each(data.faces) };
    this.leans = when(data.leans); this.setting = when(data.sets); this.sounds = when(data.sounds); this.music = when(data.music);
    this.events = when(data.events).map((e) => ({ ...e, id: e.id ?? e.do }));
    if (new Set(this.events.map((e) => e.id)).size < this.events.length) this.bad('two events have one id');

    this.others = Object.keys(data.cast).filter((w) => w !== this.hero);
    const moves = each(data.moves), turns = each(data.turns);
    for (const [who, c] of Object.entries(data.cast)) this.ways.set(who, this.way(c, moves.get(who) ?? [], turns.get(who) ?? []));
    if (data.kind !== 'framed' && moves.has(this.hero)) this.bad('only a framed scene moves the hero');
    const aims = [...Object.values(data.turns ?? {}).flat().map((x) => x.to), ...Object.values(data.looks ?? {}).flat().flatMap((x) => [x.at, x.eyes]), ...(data.leans ?? []).map((x) => x.to), ...(data.sounds ?? []).map((x) => x.at), ...(data.shots ?? []).flatMap((s) => [...s.frame, ...(s.tall?.frame ?? [])])];
    for (const a of aims) if (typeof a === 'string') { const [who, part] = a.split(':'); if ((who !== 'hero' && !(who in data.cast)) || !(part in PARTS)) this.bad(`nothing is called ${a}`); }

    const last = Math.max(0, ...this.lines.map((l) => l.end), ...[...this.ways.values()].flatMap((w) => w.legs.map((l) => l.end)), ...this.events.map((e) => e.t));
    this.length = data.length === undefined ? last + 0.5 : this.time(data.length);
    const late = [...this.lines.map((l) => [l.id, l.end] as const), ...this.events.map((e) => [e.id, e.t] as const)].find(([, t]) => t > this.length + 1e-6);
    if (late) this.bad(`it ends at ${this.length.toFixed(2)} s, before ${late[0]} is over`);
    const shots = when(data.shots);
    if (data.kind === 'framed' ? !shots.length || shots[0].t > 0 : shots.length) this.bad(data.kind === 'framed' ? 'a framed scene needs a shot from its first moment' : `a scene of kind ${data.kind} leaves the camera to the player: use leans`);
    this.shots = shots.map((s, i) => ({ ...s, end: shots[i + 1]?.t ?? this.length }));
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

  private way(c: SceneData['cast'][string], moves: Timed<KeyOf<'moves'>>[], turns: Timed<KeyOf<'turns'>>[]): Way {
    const start = this.where(c.at), way: Way = { start, legs: [], facings: [{ t: -1e9, over: 0, to: c.facing ?? start.yaw ?? 0 }], height: c.height ?? 1.75 };
    moves.forEach((m) => {
      const now = onWay(way, m.t), b = this.where(m.to), len = Math.hypot(b.x - now.at.x, b.z - now.at.z);
      if (len < 0.01) return;
      const v = m.speed ?? PACE, up = v / OFF, v0 = Math.min(way.legs.length ? now.v : (c.speed ?? 0), v, Math.sqrt(2 * BRAKE * len));
      const top = Math.max(v0, Math.min(v, Math.sqrt((2 * len + (v0 * v0) / up) / (1 / up + 1 / BRAKE))));
      const there = len - (top * top - v0 * v0) / (2 * up) - (top * top) / (2 * BRAKE);
      way.legs.push({ t: m.t, end: m.t + (top - v0) / up + top / BRAKE + there / top, a: now.at, b, len, v0, top, up });
    });
    // facing: the way they walk; standing, what they were told to face last, or the mark's own way
    const walks = (t: number) => way.legs.find((l, i) => t >= l.t && t < Math.min(l.end, way.legs[i + 1]?.t ?? Infinity));
    way.legs.forEach((l, i) => {
      way.facings.push({ t: l.t, over: 0.4, to: Math.atan2(l.b.x - l.a.x, l.b.z - l.a.z) });
      if ((way.legs[i + 1]?.t ?? Infinity) <= l.end) return;
      const told = turns.filter((x) => x.t < l.end).at(-1)?.to, own = (l.b as { yaw?: number }).yaw;
      if (told || own !== undefined) way.facings.push({ t: l.end - 0.25, over: 0.6, to: told ?? own! });
    });
    for (const x of turns) if (x.to && !walks(x.t)) way.facings.push({ t: x.t, over: 0.6, to: x.to });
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
    if (!w) return { pos: live.hero.pos, v: 0 };
    const { at, v } = onWay(w, t), pos = this.world(at, live);
    // Aboard, world() already places the feet on the drawn car's slope. A
    // physics ray would hit the next simulation tick or a platform beside it.
    if (live.floor && !this.data.aboard) pos.y = live.floor(pos);
    return { pos, v };
  }
  /** does the scene itself say where this one is? (the hero, in a scene that leaves them to the player, it does not) */
  moves(who: string): boolean { return this.ways.has(who); }

  point(tg: Target, t: number, live: Live): P3 {
    if (typeof tg !== 'string') return this.world({ x: tg[0], y: tg[1], z: tg[2] }, live);
    const [name, part] = tg.split(':') as [string, Part], who = name === 'hero' ? this.hero : name, { pos } = this.stand(who, t, live);
    return { x: pos.x, y: pos.y + (PARTS[part].up * (this.ways.get(who)?.height ?? 1.75)) / 1.75, z: pos.z };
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
      else { const p = this.point(f.to, t, live); to = Math.atan2(p.x - pos.x, p.z - pos.z); }
      yaw = f.over ? yaw + wrap(to - yaw) * ease((t - f.t) / f.over) : to;
    }
    return wrap(yaw);
  }

  actor(who: string, t: number, live: Live): ActorPose {
    const now = <T extends { t: number }>(m: Map<string, T[]>) => m.get(who)?.filter((x) => x.t <= t).at(-1);
    const { pos, v } = this.stand(who, t, live), facing = this.facing(who, t, live);
    const look = now(this.keyed.looks), act = now(this.keyed.gestures), said = this.lines.filter((l) => l.who === who && l.t <= t && t < l.end).at(-1);
    const on = (tg: Target | null | undefined) => (tg ? this.point(tg, t, live) : null);
    // along the ground it walks on, up a stair too
    const on2 = v > 0 ? this.stand(who, t + 0.05, live).pos : pos;
    return {
      on: this.data.aboard ? { ...live.base, y: pos.y } : undefined,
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

function onWay(w: Way, t: number): { at: P3; v: number } {
  const l = w.legs.filter((x) => x.t <= t).at(-1);
  if (!l) return { at: w.start, v: 0 };
  const { s, v } = along(l, t), k = s / l.len;
  return { at: { x: l.a.x + (l.b.x - l.a.x) * k, y: l.a.y + (l.b.y - l.a.y) * k, z: l.a.z + (l.b.z - l.a.z) * k }, v };
}
/** metres gone, and the speed there */
function along(l: Leg, t: number): { s: number; v: number } {
  const u = t - l.t, left = l.end - t, up = (l.top - l.v0) / l.up;
  if (left <= 0) return { s: l.len, v: 0 };
  if (u < up) return { s: l.v0 * u + (l.up * u * u) / 2, v: l.v0 + l.up * u };
  if (left < l.top / BRAKE) return { s: l.len - (BRAKE * left * left) / 2, v: BRAKE * left };
  return { s: ((l.top + l.v0) / 2) * up + l.top * (u - up), v: l.top };
}
