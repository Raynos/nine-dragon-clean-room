// Plays scenes in the game. The scene itself is a plain function of time (score.ts); this keeps the clock, moves the hero,
// hands the camera over and back, and sees that nothing the world does meanwhile can leave the game in a bad state.
//
// The rules, each with its test in tests/scene/player.test.ts:
//  - time goes on only in tick(): paused, hidden or held up, sound and motion stop together.
//  - every event of a scene happens once ever. Watched or skipped, the game ends up the same.
//  - a foe, a death, a ride or a walk away ends a scene at once and gives everything back.
//  - the hero is moved by their own controller, or put on ground that was checked: never into a wall. A scene that `holds`
//    them puts them where it says, in the air too, and safe.ts (faults) checks the way before anyone plays it.
//  - a press is never needed: without it the scene goes on by itself, to the same end. Only what it `keeps` differs, and a
//    scene never ends without having kept one of the two.
import { NEAR as BEGINS, type SpringCamera } from '../actors/camera';
import type { Controls, Mover } from '../actors/mover';
import type { Speaking } from '../audio/speech';
import { Asking, type Hands, type Heard } from '../play/ask';
import { sampleMouth } from '../hero/anim/lipsync';
import type { Shelf } from '../audio/voices/shelf';
import { G_PLATFORM, G_WORLD, type Physics } from '../core/physics';
import { clamp, hashStr } from '../core/rng';
import { type Car, drawn, type Rides } from '../core/rides';
import { deckSlope } from './deck';
import { findOpenGround } from '../core/safe-ground';
import { M } from '../metrics';
import type { P3, SceneData, SceneKind, Shot } from './data';
import { mouthAt, mouthPose } from './mouth';
import { clearWay, footing, onGround, swings } from './safe';
import { script } from './script';
import { type ActorPose, ease, type Live, Score, type Spoken } from './score';
import { between, isTall, type Pose, wrap } from './shot';

/** what a scene does to the rest of the game */
/* (each story has its own list of sounds and moods, so what they are called is between the scene and whoever plays them) */
export interface Stage {
  do(event: string, value?: string | number | boolean): void;
  /** the place's numbers, by name */
  get(name: string): number; set(name: string, value: number): void;
  sound?(id: any, at?: P3): void;
  mood?(): any;
  music?(mood: any, intensity?: number): void;
  /** what he chose by a press, or by leaving it: '<quest>.<choice>' and the answer. Once ever */
  keep?(choice: string, answer: string): void;
}
export interface World { hero: Mover; cam: SpringCamera; phys: Physics; rides: Rides; stage: Stage; shelf?: Shelf | null; seed?: string;
  /** floors that move by themselves, by name: a section of a falling house */
  decks?: ReadonlyMap<string, Pick<Car, 'prev' | 'pose'>>;
  /** how the floor under a scene rocks on top of where it is (a cable car that somebody lands on): its rise per metre, along the world's x and z */
  rocks?(data: SceneData): { x: number; z: number };
}
/** what the world says each tick */
export interface Now { /** a foe is after the hero */ danger?: boolean; dead?: boolean; /** the player's buttons, for a scene that waits for one of them */ hands?: Hands }
export type Why = 'end' | 'skip' | 'danger' | 'dead' | 'ride' | 'left' | 'pushed';
/** null: it plays. Else why not. */
export type Refusal = 'seen' | 'busy' | 'not now' | null;

/** part of the save */
export interface SceneSave { seen: string[]; did: string[]; plays: Partial<Record<string, number>>; /** on when it was saved: play it again from its start, its events will not repeat */ on: string | null }
/** a line on screen: what subtitles.ts needs */
export interface Said { id: string; s: Spoken; t: number; words: readonly number[]; /** m from the hero */ far: number }
export interface SceneLens { eye: P3; look: { yaw: number; pitch: number }; roll: number; fov: number; heroShown: boolean; /** the picture begins so far before the lens (m), where the play camera cuts a wall away; NEAR if left out */ near?: number }

const RANK: Record<SceneKind, number> = { bark: 0, around: 1, talk: 2, framed: 3 };
const LEASH: Record<SceneKind, number> = { bark: 30, around: 14, talk: 5, framed: Infinity };
/** barks at once */
const BARKS = 3;
/** a line waits this long (s) for its clip, and then is said without it */
const PATIENCE = 1.5;
/** held this long (s), a scene is skipped */
export const SKIP_HOLD = 0.8;
/** the button that was answered stays lit so long (s) */
const SHOWN = 0.2;
const BACK = 0.35;
/** when a scene gives the hero back nothing hurts them for so long (s) */
export const GRACE = 1;
/** a scene that holds the hero takes them from where they are, if that is no further (m) from where it has them */
const NEAR = 6;
const NOBODY: Controls = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };

class Run {
  t = 0;
  waited = 0;
  readonly was = new Map<string, number>();
  mood: string | null = null;
  swing: { tall: boolean; by: number[] } | null = null;
  /** shots whose blend with the play camera would go through a wall: they cut */
  readonly through = new Map<number, boolean>();
  /** seconds the hero has been kept from their mark */
  lost = 0;
  /** seen again, from a list: it changes nothing, and they come back to where they were */
  again: { pos: P3; facing: number; yaw: number; pitch: number; /** they stood on this: it may have gone on meanwhile */ car: Car | null } | null = null;
  /** the presses that were answered, by their moment */
  readonly pressed: number[] = [];
  /** the button that is lit, or was a moment ago */
  asking: { p: Score['presses'][number]; a: Asking; heard: Heard[]; /** s since it was answered */ gone: number } | null = null;
  constructor(readonly score: Score) {}
  get data(): SceneData { return this.score.data; }
}

/** what he answered, as the save has it among the events that happened */
const keepId = (run: Run, p: Score['presses'][number]): string => `${run.data.id}/keeps:${p.keeps!.choice}`;

/** The floor a scene's actor stands on. `climbs`: how far up from the written height its stairs may take them; the highest floor within it counts. */
export function floorUnder(phys: Physics, p: P3, climbs = 0): number {
  for (let up = climbs + 1.2; up > 0.3; up -= 1.2) { const h = phys.cast(p.x, p.y + up, p.z, 0, -1, 0, up + 2, G_WORLD | G_PLATFORM); if (!h) return p.y; if (h.t > 0) return p.y + up - h.t; }
  return p.y;
}

export class ScenePlayer {
  main: Run | null = null;
  barks: Run[] = [];
  /** the game stands still: menu, map, hidden tab */
  paused = false;
  /** how black the screen is, 0 to 1: a cut that cannot be a blend */
  dip = 0;
  /** how high the subtitles reach on this screen, -1 to 1: faces stay over them (page.ts) */
  subsTop: number | undefined;
  /** why the last scene ended */
  last: { id: string; why: Why } | null = null;
  private seen = new Set<string>();
  private did = new Set<string>();
  private plays: Partial<Record<string, number>> = {};
  private now: Now = {};
  private still = false;
  private held = 0;
  private spent = false;
  private aspect = 16 / 9;
  private primed: SceneData[] = [];
  private fading: { set: string; from: number; to: number; t: number }[] = [];
  private exit: { from: Pose; t: number } | null = null;
  private lastPose: Pose | null = null;
  private calm = 0;
  /** how much of every shake they want (ui/settings.ts) */
  shakes = 1;

  constructor(private w: World) {}

  // ---------------------------------------------------------------- what the game asks
  /** the hero and the camera belong to the scene */
  get framed(): boolean { return this.main?.data.kind === 'framed'; }
  /** nothing may hurt the hero now */
  /** A return blend is still an authored camera until it reaches the player's eye. */
  get directing(): boolean { return this.framed || !!this.exit; }
  get shield(): boolean { return (this.framed && (!!this.main!.data.brave || !!this.main!.data.holds)) || this.calm > 0; }
  /** seconds into the main scene */
  get time(): number { return this.main?.t ?? 0; }
  /** what the hero's body is told: in a framed scene the player's thumbs say nothing */
  controls(pad: Controls): Controls { return this.framed && !this.given ? NOBODY : pad; }
  /** a framed scene whose hero is the player's again already */
  get given(): boolean { return this.framed && this.main!.t >= this.main!.score.liveAt; }
  /** which way the stick goes: as the picture on the screen looks, whoever has the lens */
  look<L extends { yaw: number; pitch: number }>(cam: L): { yaw: number; pitch: number } { return this.framed && this.given && this.lastPose ? this.lastPose : cam; }
  /** how fast the world goes, all of it: the page's clock makes this share of its ticks (as Fight.pace does), so a moving floor, a falling body and the scene stay together */
  get pace(): number { return this.main && this.running ? this.main.score.pace(this.main.t) : 1; }
  /** The button that is lit: how far the player is with it, how much of the time for it is over (`k`, 0 to 1), and what was heard:
   *  whoever draws it takes that out of the list. It stays a moment after it was answered (`a.done`), so that he sees it was his. */
  get asks(): { a: Asking; k: number; heard: Heard[] } | null {
    const x = this.main?.asking;
    return x ? { a: x.a, k: Math.min(1, (this.main!.t - x.p.t) / x.p.wait), heard: x.heard } : null;
  }
  /** may it be skipped now? Not while it waits for an answer that the game keeps */
  get skips(): boolean { const x = this.main?.asking; return !!this.main && (!!this.main.again || !x?.p.keeps || x.a.done); }
  /** the big name on the picture now */
  get title(): ReturnType<Score['title']> { return this.main?.score.title(this.main.t) ?? null; }
  /** how black the picture is, by the scene's own wish or a blink of the player's */
  get dark(): number { return Math.max(this.dip, this.main?.score.black(this.main.t) ?? 0); }
  /** it was seen, and may be seen again from a list */
  wasSeen(id: string): boolean { return this.seen.has(id); }
  /** does sound go on? */
  get running(): boolean { return !this.paused && !this.still; }

  /** scenes that may start soon: their clips are fetched, the others let go */
  prime(scenes: readonly SceneData[]): void { this.primed = [...scenes]; this.want(); }
  private want(): void {
    const keys = new Set<string>();
    for (const r of this.runs) for (const l of r.score.lines) if (l.end > r.t) keys.add(l.key);
    for (const d of this.primed) for (const l of d.lines ?? []) keys.add(`${l.id}.${l.take ?? this.take(l.id)}`);
    this.w.shelf?.want(keys);
  }
  private get runs(): Run[] { return this.main ? [this.main, ...this.barks] : this.barks; }
  /** takes go round, from one the seed picks */
  private take(l: string): number { return 1 + ((this.plays[l] ?? 0) + hashStr(`${this.w.seed ?? ''}${l}`)) % Math.max(1, script().takesOf(l)); }

  /** Plays a scene they have seen once more, from a list. Nothing happens by it, and it leaves them where they were. The place must be there. */
  rewatch(data: SceneData): Refusal {
    if (this.main || data.kind !== 'framed') return 'busy';
    const { hero, cam, rides } = this.w, ride = rides.carrying, car = ride && ride.aboard !== null ? ride.cars[ride.aboard] : null, c = car?.pose ?? { x: 0, y: 0, z: 0 };
    const was = { pos: { x: hero.pos.x - c.x, y: hero.pos.y - c.y, z: hero.pos.z - c.z }, facing: hero.facing, yaw: cam.yaw, pitch: cam.pitch, car }, no = this.play(data, true, true);
    if (no) return no;
    this.main!.again = was;
    this.dip = 1;
    return null;
  }

  /** `again`: though it was seen before */
  play(data: SceneData, again = false, anywhere = false): Refusal {
    const { hero, rides, stage } = this.w;
    if (!again && data.kind !== 'bark' && this.seen.has(data.id)) return 'seen';
    if (this.now.dead || this.paused) return 'not now';
    if (data.kind === 'bark') {
      if (this.framed || this.barks.length >= BARKS || this.barks.some((b) => b.data.id === data.id)) return 'busy';
      this.barks.push(this.start(data));
      this.want();
      return null;
    }
    if (this.now.danger && !data.brave) return 'not now';
    const ride = rides.carrying?.spec.id ?? null;
    if (data.deck ? !this.w.decks?.has(data.deck) : data.aboard ? ride !== data.aboard.ride && !(anywhere && data.holds) : data.kind === 'framed' && ride) return 'not now';
    // the hero must have their feet on the ground to be taken by the hand, unless it holds them
    if (data.kind === 'framed' && !data.holds && (!hero.grounded || hero.st !== 'move')) return 'not now';
    if (hero.st === 'dead') return 'not now';
    if (this.main && RANK[data.kind] <= RANK[this.main.data.kind]) return 'busy';
    if (this.main) this.stop('pushed');
    const run = this.start(data);
    this.main = run;
    this.exit = null;
    this.held = 0; this.spent = false;
    if (data.kind === 'framed') {
      this.barks = [];
      hero.fold();
      this.calm = 0;
      // (its first shot is a cut, or starts from the player's own camera)
      if (data.holds) this.pin(run);
      // too far to walk there unseen
      else if (run.score.moves(run.score.hero) && this.gap(run) > 4) { this.put(run, 0); this.dip = 1; }
    }
    if (stage.mood && run.score.music.length) run.mood = stage.mood();
    this.want();
    return null;
  }
  private start(data: SceneData): Run {
    const { base, floor, grade } = this.place(data), s = Math.sin(base.yaw), c = Math.cos(base.yaw);
    if (data.holds) data = this.fromHere(data, base, grade);
    const ground = (p: P3) => {
      const dx = p.x * c + p.z * s, dz = -p.x * s + p.z * c;
      const deck = base.y + (grade ? dx * grade.x + dz * grade.z : 0);
      return floor({ x: base.x + dx, y: deck + p.y, z: base.z + dz }) - deck;
    };
    const run = new Run(new Score(onGround(data, ground), { take: (l) => this.take(l), length: script().lengthOf, words: script().wordsOf }));
    for (const l of run.score.lines) { const id = l.key.slice(0, l.key.lastIndexOf('.')); this.plays[id] = (this.plays[id] ?? 0) + 1; }
    for (const s of data.sets ?? []) {
      // (one still on its way back from the scene before: where it is going, not where it is)
      const back = this.fading.find((f) => f.set === s.set);
      if (!run.was.has(s.set)) run.was.set(s.set, back ? back.to : this.w.stage.get(s.set));
    }
    this.fading = this.fading.filter((f) => !run.was.has(f.set));
    return run;
  }

  /** the mark `here` is where the hero is, if that is near enough */
  private fromHere(data: SceneData, base: Live['base'], grade: Live['grade']): SceneData {
    const mark = data.marks?.here, h = this.w.hero;
    if (!mark) return data;
    const dx = h.pos.x - base.x, dz = h.pos.z - base.z, s = Math.sin(base.yaw), c = Math.cos(base.yaw);
    const here = { x: dx * c - dz * s, y: h.pos.y - base.y - (grade ? dx * grade.x + dz * grade.z : 0), z: dx * s + dz * c, yaw: wrap(h.facing - base.yaw) };
    return Math.hypot(here.x - mark.x, here.y - mark.y, here.z - mark.z) > (data.holds!.near ?? NEAR) ? data : { ...data, marks: { ...data.marks, here } };
  }

  // ---------------------------------------------------------------- time
  /** One tick, before the hero's own. The hero is then ticked with controls(). */
  tick(now: Now = {}): void {
    this.now = now;
    this.still = false;
    if (this.paused) return;
    this.calm = Math.max(0, this.calm - M.tick);
    for (let i = this.fading.length - 1; i >= 0; i--) {
      const f = this.fading[i];
      f.t += M.tick;
      this.w.stage.set(f.set, f.from + (f.to - f.from) * ease(f.t));
      if (f.t >= 1) this.fading.splice(i, 1);
    }
    for (const b of this.barks) this.step(b);
    this.barks = this.barks.filter((b) => b.t < b.score.length && this.near(b) <= (b.data.leash ?? LEASH.bark) && !now.dead);
    const run = this.main;
    if (!run) return;
    const ride = this.w.rides.carrying?.spec.id ?? null;
    if (now.dead) return this.stop('dead');
    if (now.danger && !run.data.brave) return this.stop('danger');
    if (run.data.kind === 'framed' && ride && !run.data.holds && ride !== run.data.aboard?.ride) return this.stop('ride');
    if (run.data.kind !== 'framed' && this.near(run) > (run.data.leash ?? LEASH[run.data.kind])) return this.stop(ride ? 'ride' : 'left');
    if (!this.step(run)) { this.still = true; if (this.framed) this.w.hero.drive(0, 0); return; }
    if (run.data.kind === 'framed' && run.t < run.score.liveAt && run.score.moves(run.score.hero)) { if (run.data.holds) this.pin(run); else this.lead(run); }
    if (run.t >= run.score.length) this.stop('end');
  }
  /** false: it waits for a clip */
  private step(run: Run): boolean {
    const { shelf, stage } = this.w;
    this.ask(run);
    const next = run.t + M.tick, due = run.score.lines.find((l) => l.t >= run.t && l.t < next);
    if (shelf && due && !shelf.ready(due.key) && run.waited < PATIENCE) { run.waited += M.tick; return false; }
    const live = this.live(run);
    for (const s of run.score.sounds) if (s.t >= run.t && s.t < next) stage.sound?.(s.sound, s.at && run.score.point(s.at, s.t, live));
    for (const m of run.score.music) if (m.t >= run.t && m.t < next) stage.music?.(m.mood, m.intensity);
    run.t = next;
    this.happen(run, next);
    for (const [name, v] of run.score.sets(next, (n) => run.was.get(n)!)) stage.set(name, v);
    return true;
  }
  /** the button that is lit now, if one is, and what the player does with it */
  private ask(run: Run): void {
    const p = run.score.press(run.t), was = run.asking;
    if (was?.a.done && (was.gone += M.tick) > SHOWN) run.asking = null;
    if (was && !was.a.done && was.p !== p) { was.a.stop(); run.asking = null; if (was.p.keeps) this.keep(run, was.p, false); }
    if (!p) return;
    // (he has answered this one, before he died or the game was closed: he is not asked again)
    if (p.keeps && !run.again && this.did.has(keepId(run, p))) return this.cut(run, p);
    if (run.asking?.p !== p) run.asking = { p, a: new Asking(p).start(), heard: [], gone: 0 };
    const { a, heard } = run.asking, h = this.now.hands ? a.tick(this.now.hands) : null;
    if (h) heard.push(h);
    if (!a.done) return;
    run.pressed.push(p.t);
    if (p.keeps) this.keep(run, p, true);
    this.cut(run, p);
  }
  /** pressed: that is the cut. What would have happened meanwhile happens now */
  private cut(run: Run, p: Score['presses'][number]): void {
    for (const m of run.score.music) if (m.t >= run.t && m.t < p.end) this.w.stage.music?.(m.mood, m.intensity);
    run.t = p.end;
    this.happen(run, run.t);
  }
  private keep(run: Run, p: Score['presses'][number], pressed: boolean): void {
    const id = keepId(run, p);
    if (run.again || this.did.has(id)) return;
    this.did.add(id);
    this.w.stage.keep?.(p.keeps!.choice, pressed ? p.keeps!.pressed : p.keeps!.left);
  }
  /** every event up to `t` that never happened yet, in order */
  private happen(run: Run, t: number): void {
    if (run.again) return;
    for (const e of run.score.events) {
      const id = `${run.data.id}/${e.id}`;
      if (e.t > t || this.did.has(id)) continue;
      this.did.add(id);
      this.w.stage.do(e.do, e.with);
    }
  }

  /** Ends the main scene. Seen to its end or skipped, the game is left the same. */
  stop(why: Why): void {
    const run = this.main;
    if (!run) return;
    const { hero, cam, stage } = this.w, framed = this.framed, done = !run.again && (why === 'end' || why === 'skip' || (run.data.broken === 'seen' && why !== 'dead'));
    if (done) {
      for (const p of run.score.presses) if (p.keeps) this.keep(run, p, false); // (what he answered stands)
      this.happen(run, Infinity);
      this.seen.add(run.data.id);
    }
    if (run.again) { const { pos, car } = run.again, c = car?.pose ?? { x: 0, y: 0, z: 0 }; hero.teleport({ x: pos.x + c.x, y: pos.y + c.y, z: pos.z + c.z }, run.again.facing); cam.yaw = run.again.yaw; cam.pitch = run.again.pitch; }
    // (in one that has given them back already, a skip leaves them where the player has them)
    else if (framed && run.score.moves(run.score.hero) && run.t < run.score.liveAt && (why === 'skip' || (why === 'end' && run.data.holds && run.score.aloft(run.score.hero, run.score.length - 1e-4)))) this.release(run); // (seen to its end on the ground, they stand there already)
    if (framed && done) this.calm = GRACE;
    // the place's numbers: those that stay are there now, the rest go home
    const stay = done ? run.score.staying() : new Map<string, number>();
    for (const [set, was] of run.was) {
      if (stay.has(set)) stage.set(set, stay.get(set)!);
      else if (stage.get(set) !== was) this.fading.push({ set, from: stage.get(set), to: was, t: 0 });
    }
    if (run.mood) stage.music?.(run.mood);
    if (framed && this.lastPose) {
      // back to the player's own camera: already there, or a short swing, or behind a blink of black
      const play = this.playPose(), into = why === 'end' && run.score.shots.at(-1)?.follow?.into;
      if (run.again) this.dip = 1;
      else if (why === 'skip') { cam.yaw = wrap(hero.facing + Math.PI); cam.pitch = -0.1; this.dip = 1; }
      else if (!into) { if (Math.hypot(this.lastPose.eye.x - play.eye.x, this.lastPose.eye.y - play.eye.y, this.lastPose.eye.z - play.eye.z) < 9 && clearWay(this.w.phys, play.eye, this.lastPose.eye) > 0.99) this.exit = { from: this.lastPose, t: 0 }; else this.dip = 1; }
    }
    this.main = this.lastPose = null;
    this.held = 0;
    this.last = { id: run.data.id, why };
    this.want();
  }

  /** how this one is when the scene is over, seen or skipped: for whoever takes them over, such as a talk or a fight */
  ends(who: string): ActorPose | null {
    const run = this.main;
    if (!run || !(who in run.data.cast)) return null;
    return run.score.actor(who, run.score.length, this.live(run));
  }

  /** once a frame: is the skip button or key down? Returns how far the hold has come, 0 to 1. */
  hold(down: boolean, dt: number): number {
    const run = this.main;
    // (after a skip that stopped at a question he lets go first, or he would skip that too)
    if (!down) this.spent = false;
    this.held = down && run && !this.paused && !this.spent && this.skips ? this.held + dt : 0;
    if (this.held < SKIP_HOLD) return this.held / SKIP_HOLD;
    const p = run!.again ? undefined : run!.score.presses.find((q) => q.keeps && q.t >= run!.t && !this.did.has(keepId(run!, q)));
    if (!p) { this.stop('skip'); return 0; }
    this.held = 0; this.spent = true; this.dip = 1;
    this.seek(p.t);
    return 0;
  }

  /** To any moment of the scene that is on, for a test or a film. Events on the way happen; sounds do not. */
  seek(t: number): void {
    const run = this.main;
    if (!run) return;
    run.t = Math.max(0, Math.min(t, run.score.length - M.tick));
    run.asking = null;
    this.happen(run, run.t);
    for (const [name, v] of new Map([...run.was, ...run.score.sets(run.t, (n) => run.was.get(n)!)])) this.w.stage.set(name, v);
    if (this.framed && run.t < run.score.liveAt && run.score.moves(run.score.hero)) { if (run.data.holds) this.pin(run); else this.put(run, run.t); }
  }

  // ---------------------------------------------------------------- the hero
  /** the scene's floor in the world, now */
  private place(data: SceneData, k?: number): { base: Live['base']; grade?: Live['grade']; floor(p: P3): number } {
    const { rides, phys } = this.w, { origin, aboard, deck } = data, o = origin ?? { x: 0, y: 0, z: 0 };
    let base = { x: o.x, y: o.y, z: o.z, yaw: origin?.yaw ?? 0 };
    let grade: Live['grade'];
    if (aboard || deck) {
      const car = deck ? this.w.decks!.get(deck)! : rides.get(aboard!.ride).cars[aboard!.car], rock = this.w.rocks?.(data);
      grade = deckSlope(car, k);
      if (rock) grade = { x: grade.x + rock.x, z: grade.z + rock.z };
      const c = k === undefined ? car.pose : drawn(car as Car, k), s = Math.sin(c.yaw), cos = Math.cos(c.yaw);
      const dx = o.x * cos + o.z * s, dz = -o.x * s + o.z * cos;
      base = { x: c.x + dx, y: c.y + o.y + grade.x * dx + grade.z * dz, z: c.z + dz, yaw: base.yaw + c.yaw };
    }
    return { base, grade, floor: (p) => floorUnder(phys, p, data.climbs) };
  }
  private live(run: Run, k?: number): Live {
    const { hero } = this.w;
    return { ...this.place(run.data, k), aspect: this.aspect, hero: { pos: hero.pos, facing: hero.facing, vel: hero.vel }, subs: this.subsTop, swing: run.swing?.by, shakes: this.shakes };
  }
  /** m from the hero to whoever of the scene is nearest */
  private near(run: Run): number {
    const p = this.w.hero.pos, live = this.live(run);
    return run.score.others.length ? Math.min(...run.score.others.map((who) => { const a = run.score.actor(who, run.t, live).pos; return Math.hypot(a.x - p.x, a.y - p.y, a.z - p.z); })) : 0;
  }
  private gap(run: Run): number {
    const a = run.score.actor(run.score.hero, run.t, this.live(run)).pos, p = this.w.hero.pos;
    return Math.hypot(a.x - p.x, a.y - p.y, a.z - p.z);
  }
  /** walks the hero where the scene has them, by their own controller: it cannot take them through a wall */
  private lead(run: Run): void {
    const { hero } = this.w, live = this.live(run), a = run.score.actor(run.score.hero, run.t, live), dx = a.pos.x - hero.pos.x, dz = a.pos.z - hero.pos.z, d = Math.hypot(dx, dz);
    const k = d > 0 ? Math.min(d * 5, 2.6) / d : 0, vx = a.vel.x + dx * k, vz = a.vel.z + dz * k;
    hero.drive(vx, vz);
    // catching up, they look where they go
    const to = d > 0.5 ? Math.atan2(vx, vz) : a.facing;
    hero.facing += wrap(to - hero.facing) * (1 - Math.exp(-10 * M.tick));
    run.lost = d > 1 || Math.abs(a.pos.y - hero.pos.y) > 1 ? run.lost + M.tick : 0;
    if (run.lost > 2.5) { this.put(run, run.t); this.dip = 1; run.lost = 0; }
  }
  /** the hero is just where the scene has them, on the ground or off it */
  private pin(run: Run): void {
    const { hero } = this.w, live = this.live(run), a = run.score.actor(run.score.hero, run.t, live);
    hero.teleport(a.pos, a.facing);
    // (nothing pulls at them until the next tick puts them on)
    hero.grounded = true;
    hero.sprinting = false;
  }
  /** Lets go of them as the scene leaves them: on clear ground, or on their way through the air. */
  private release(run: Run): void {
    // (one that gives them back before its end leaves them where it had them last, not where a skip found them)
    const { hero } = this.w, { score } = run, t = Math.min(score.length, score.liveAt) - 1e-4, air = score.aloft(score.hero, t);
    if (!air) return this.put(run, t);
    const live = this.live(run), a = score.actor(score.hero, t, live), hook = air.hook ? score.point(air.hook, t, live) : null;
    hero.teleport(a.pos, a.facing);
    hero.grounded = false;
    if (hook && air.how !== 'drop') { hero.hookTo({ id: `scene:${run.data.id}`, ...hook, land: score.at([air.to.x, air.to.y, air.to.z], live) }); return; }
    Object.assign(hero.vel, a.vel);
  }
  /** Puts the hero where the scene has them at `t`, as fast as they go there, on ground that is clear. */
  private put(run: Run, t: number): void {
    const { hero, phys } = this.w, a = run.score.actor(run.score.hero, t, this.live(run)), { x, y, z } = a.pos;
    const at = run.data.aboard || run.data.deck ? { x, y: y + 0.02, z } : (footing(phys, a.pos) ?? findOpenGround(phys, x, y, z));
    if (!at) return; // (nowhere: they stay where they are, which is somewhere)
    hero.teleport(at, a.facing);
    hero.vel.x = a.vel.x; hero.vel.z = a.vel.z;
  }

  // ---------------------------------------------------------------- what is drawn and heard
  private playPose(): Pose { const c = this.w.cam; return { eye: { ...c.eye }, yaw: c.look.yaw, pitch: c.look.pitch, roll: c.roll, fov: c.fov }; }

  /** The lens for this frame, after the play camera's own update. `k`: how far between the last tick and the next. */
  lens(dt: number, aspect: number, k = 0): SceneLens {
    const { cam, phys, hero } = this.w;
    this.aspect = aspect;
    this.dip = Math.max(0, this.dip - dt / BACK);
    const play = this.playPose(), out = (p: Pose, heroShown: boolean, near = BEGINS): SceneLens => ({ eye: p.eye, look: { yaw: p.yaw, pitch: p.pitch }, roll: p.roll, fov: p.fov, heroShown, near });
    const run = this.main;
    if (!run || !this.framed) {
      if (this.exit) {
        this.exit.t += dt;
        const e = ease(this.exit.t / BACK);
        if (e < 1) return out(between(this.exit.from, play, e), true);
        this.exit = null;
      }
      if (run) return out(this.lean(run, play, dt), cam.heroShown, cam.near);
      return out(play, cam.heroShown, cam.near);
    }
    if (run.swing?.tall !== isTall(aspect)) { run.swing = null; run.swing = { tall: isTall(aspect), by: swings(phys, run.score, this.live(run)) }; run.through.clear(); }
    const t = this.drawn(run, k), live = this.live(run, k), shot = run.score.lens(t, live), i = run.score.shotAt(t);
    let w = shot.play;
    // out of sight, the play camera waits behind the hero, ready to take over
    if (w <= 0) { cam.yaw = wrap(hero.facing + Math.PI); cam.pitch = -0.1; }
    else if (w < 1) {
      if (!run.through.has(i)) run.through.set(i, clearWay(phys, cam.hub, shot.eye) < 0.97);
      if (run.through.get(i)) { const on = w > 0.5 ? 1 : 0; this.dip = Math.max(this.dip, 1 - Math.abs(w - 0.5) * 4); w = on; }
    }
    const pose = between(shot, play, w);
    if (w > 0 && w < 1) {
      // on the way over it stays in the clear: seen from over the hero's own head
      const free = clearWay(phys, cam.hub, pose.eye), h = cam.hub;
      if (free < 1) pose.eye = { x: h.x + (pose.eye.x - h.x) * free, y: h.y + (pose.eye.y - h.y) * free, z: h.z + (pose.eye.z - h.z) * free };
    }
    this.lastPose = pose;
    return out(pose, w < 1 || cam.heroShown);
  }
  /** the shot on now and the middle of what it frames, for whoever lights it; null while the player has the camera */
  staged(k = 0): { i: number; shot: Shot; centre: P3 } | null {
    const run = this.main;
    if (!run || !this.framed) return null;
    const t = this.drawn(run, k), i = run.score.shotAt(t);
    return { i, shot: run.score.shot(i, this.aspect) as unknown as Shot, centre: run.score.lens(t, this.live(run, k)).centre };
  }
  private lean(run: Run, play: Pose, dt: number): Pose {
    const l = run.score.lean(run.t, this.live(run)), { cam, hero } = this.w;
    if (!l) return play;
    // It only suggests: a hand on the camera has the last word, and it never turns the way someone runs.
    const calm = clamp((M.runSpeed - Math.hypot(hero.vel.x, hero.vel.z)) / (M.runSpeed - M.walkSpeed), 0, 1);
    if (cam.handsOff > 0.6 && calm > 0) {
      const dx = l.to.x - cam.shoulder.x, dy = l.to.y - cam.shoulder.y, dz = l.to.z - cam.shoulder.z, n = 1 - Math.exp(-2.5 * l.pull * calm * dt);
      cam.ease(wrap(Math.atan2(-dx, -dz) - cam.yaw) * n);
      cam.pitch += (Math.atan2(dy, Math.hypot(dx, dz)) - cam.pitch) * n;
    }
    return { ...play, fov: play.fov - l.zoom * calm };
  }
  private drawn(run: Run, k: number): number { return Math.min(run.score.length, this.running ? run.t + k * M.tick : run.t); }

  /** Everyone the scenes have on now, the hero too when the scene acts them: what HeroState needs. `late`: the sound's own way to the ear (s). */
  actors(k = 0, late = 0): Map<string, ActorPose & { talk: number }> {
    const out = new Map<string, ActorPose & { talk: number }>();
    for (const run of this.runs) {
      const t = this.drawn(run, k), live = this.live(run, k);
      for (const who of Object.keys(run.data.cast)) {
        const a = { ...run.score.actor(who, t, live), talk: 0 };
        if (a.line) {
          const clip = this.w.shelf?.get(a.line.key), at = a.line.t - late;
          // no baked track: what the sound itself tells. Not even a sound: the jaw goes to the beat of speech (hero/anim/face.ts)
          if (clip?.track) Object.assign(a.face, mouthAt(clip.track, at, mouthPose())); else if (clip?.heard) sampleMouth(clip.heard, at, a.face); else a.talk = 0.6;
        }
        out.set(run === this.main ? who : `${run.data.id}/${who}`, a);
      }
    }
    return out;
  }

  /** the lines on now, for the sound engine */
  speaking(): Speaking[] {
    return this.runs.flatMap((run) => {
      const live = this.live(run);
      return run.score.lines.filter((l) => l.t <= run.t && run.t < l.end).map((l) => ({ key: `${run.data.id}/${l.id}`, buf: this.w.shelf?.get(l.key)?.buf ?? null, t: run.t - l.t, at: run.score.point(`${l.who}:eyes`, run.t, live), main: l.line.kind === 'story', through: l.line.through, breaks: l.line.breaks }));
    });
  }
  /** the same, for the subtitles */
  said(): Said[] {
    const p = this.w.hero.pos;
    return this.runs.flatMap((run) => {
      const live = this.live(run);
      return run.score.lines.filter((l) => l.t <= run.t && run.t < l.end + 0.3).map((s) => { const a = run.score.point(`${s.who}:eyes`, run.t, live); return { id: `${run.data.id}/${s.id}`, s, t: run.t - s.t, words: script().wordsOf(s.key), far: Math.hypot(a.x - p.x, a.y - 1.5 - p.y, a.z - p.z) }; });
    });
  }

  // ---------------------------------------------------------------- the save
  save(): SceneSave { return { seen: [...this.seen], did: [...this.did], plays: { ...this.plays }, on: this.main?.data.id ?? null }; }
  load(s: Partial<SceneSave> | null | undefined): void {
    const text = (l: unknown) => (Array.isArray(l) ? l.filter((x): x is string => typeof x === 'string') : []);
    this.main = this.exit = this.lastPose = null;
    this.barks = []; this.fading = []; this.dip = this.calm = 0;
    this.seen = new Set(text(s?.seen)); this.did = new Set(text(s?.did));
    this.plays = {};
    for (const [k, v] of Object.entries(s?.plays ?? {})) if (script().has(k) && Number.isInteger(v) && v! >= 0) this.plays[k] = v;
    this.want();
  }
}
