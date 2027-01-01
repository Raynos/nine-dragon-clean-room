// Everything one hears in the first mission besides his own steps, blows and voices: which wind, hum and music belongs to which beat.
//
//   const one = new OneSound(his.audio);      // the page's one engine
//   one.at('m4', 'coat', 'door');             // when a beat begins, and again after a retry: mission, beat, place
//   one.sound('clack', at);                   // something happened; a name that is not here goes on to the engine
//   one.update(dt, cam);                      // once a picture, after the lens
//
// Files are found by name: src/sound/files/loops/one-<layer>, effects/one-<name>. What has none yet is computed (made.ts), borrowed or silent.
import type { AudioEngine, SfxId } from '../audio/engine';
import { SFX_IDS } from '../audio/engine';
import { loopNames, openLoop, takes } from '../sound/book';
import { call } from '../sound/calls';
import { CATCH } from './rescue-sound';
import { CityMusic, type Street } from '../sound/city';
import { PAGE } from '../sound/page';
import { SPARE } from '../sound/loops';
import { Sounds } from '../sound/play';
import { onSettings } from '../ui/settings';

import { BEDS, LIFT } from './beds';
import { CityBed, SPEAKS, stepsBack } from './city-bed';
import { MADE, RATE, type MadeId } from './made';
import { MadeAhead } from './made-ahead';

type V = { x: number; y: number; z: number };
export interface Ear { readonly eye: V; readonly look: { readonly yaw: number } }
type Engine = Pick<AudioEngine, 'play' | 'into'> & Partial<Pick<AudioEngine, 'setVolumes' | 'work'>>;
/** what the sliders are parts of: the engine's own mix, which the beds are reckoned with. (The voices ask their slider themselves: talk/voice.ts) */
const FULL = { master: 0.9, music: 0.55, sfx: 0.9, ambience: 0.6 } as const;

/** What may go on at once. The drums, the violin, the wind and the hums are computed (made.ts, tools/sound/violin.py). `file`: a loop of another name, until it has its own */
export const LAYERS = {
  wind: { bus: 'ambience' }, wet: { bus: 'ambience' }, inside: { bus: 'ambience' }, market: { bus: 'ambience' }, hush: { bus: 'ambience' }, after: { bus: 'ambience' }, hum: { bus: 'ambience' }, below: { bus: 'ambience' },
  // (missions 2 to 6: beds.ts)
  town: { bus: 'ambience', file: 'street-night' }, rain: { bus: 'ambience' }, roof: { bus: 'ambience' }, drips: { bus: 'ambience' }, house: { bus: 'ambience' }, behind: { bus: 'ambience' }, switches: { bus: 'ambience' }, dust: { bus: 'ambience' }, pumps: { bus: 'ambience' }, /** no loop: one goes by now and then, heard through the ground */ train: { bus: 'ambience' },
  drums: { bus: 'music' }, violin: { bus: 'music' }, note: { bus: 'music' },
} as const satisfies Record<string, { bus: 'ambience' | 'music'; file?: string }>;
/** from one train to the next (s), the first one sooner; and what of it comes through the ground (Hz) */ const TRAINS = { every: [45, 80], first: 14, through: 240 } as const;
/** s: a loop that has been silent for so long is let go on a phone, with all that was unpacked of it. Wanted again, it comes anew, from its beginning */ export const LETS_GO = 30;
export type Layer = keyof typeof LAYERS;
export type Mix = Partial<Record<Layer, number>>;
const INSIDE: Mix = { wind: 0.08, inside: 0.29, below: 0.05 }, ROOF: Mix = { wind: 0.15, wet: 0.14, hum: 0.04, below: 0.04 }, /** nobody says a word at first; `TALK` seconds later they do again (startle.ts) */ TALK = 18, MARKET: Mix = { hum: 0.4, market: 0.03, hush: 0.9, after: 0.8, below: 0.14 };
/** Everybody talking again. A spoken line comes out at -21 LUFS; a bed people talk over is meant to lie 12 under that, all its layers together (the roof's wind and wet once came to -18.6, louder than they), drums and violin nearer */ const TALKS = 0.9;
/** the beats of mission 1, as its story in the city has them */
type M1Beat = 'bucket' | 'hatch' | 'three' | 'five' | 'gap' | 'over' | 'ten' | 'ho' | 'c2' | 'both-hands' | 'fight' | 'c3' | 'wreck' | 'dark' | 'fong';
/** what each beat sounds like when it begins, and how long it takes to get there (s) */
export const BEATS: Readonly<Record<M1Beat, readonly [Mix, secs: number]>> = {
  bucket: [INSIDE, 0.6], hatch: [INSIDE, 0.6], three: [ROOF, 0.8], five: [ROOF, 0.8], gap: [ROOF, 0.8], over: [ROOF, 0.8],
  ten: [{ ...ROOF, wind: 0.1, drums: 0.35 }, 0.05], ho: [{ ...ROOF, wind: 0.17 }, 1.2],
  // (the drums have stopped before she lands: wind, and one violin)
  c2: [{ ...ROOF, wind: 0.12, violin: 0.1 }, 3], 'both-hands': [{ ...ROOF, wind: 0.1, violin: 0.13 }, 1.5], fight: [{ ...ROOF, wind: 0.09, violin: 0.32 }, 1.5],
  c3: [{ ...ROOF, wind: 0.13 }, 0.02], wreck: [MARKET, 0.3], dark: [{ below: 0.24 }, 0.06], fong: [{ below: 0.24 }, 0.8],
};
/** moments that change what goes on: these go to so much, the rest stays */
export const MOMENTS: Readonly<Record<string, readonly [Mix, secs: number]>> = {
  'c3-hush': [{ wind: .037, wet: .022, hum: .014 }, .21],
  'c3-return': [{ wind: .041, wet: .054, hum: .027 }, .12],
  'drums-end': [{ drums: 0, wind: 0.17 }, 0.5], 'violin-holds': [{ violin: 0, note: 0.32, wind: 0.06 }, 0.35], 'violin-goes-on': [{ violin: 0.32, note: 0, wind: 0.09 }, 0.6],
  'wind-drops': [{ wind: 0, wet: 0, hum: 0, violin: 0, note: 0, below: 0 }, 0.5], silence: [{ wind: 0, wet: 0, hum: 0, violin: 0, note: 0, drums: 0, below: 0 }, 0.04], 'wind-back': [{ wind: 0.13, wet: 0.14, hum: 0.04 }, 0.3],
  'hum-stops': [{ hum: 0, market: 0, hush: 0, after: 0, below: 0.5 }, 0.06], 'hum-back': [{ hum: 0.4, market: 0.03, hush: 0.6, after: 0.4, below: 0.14 }, 0.5],
};
/** one-off sounds: how loud, what moment comes with it, and what stands in until it has a file of its own */
const ONCE: Readonly<Record<string, { gain?: number; with?: string; till?: SfxId; /** cut to a film: always at the same pitch and level, and it fades when the next beat begins, so that it ends with a scene he skips */ film?: true; take?: string; offset?: number }>> = {
  clack: { till: 'grapple_hit' }, 'line-tight': { till: 'line_catch' }, 'car-stop': { till: 'monorail_pass' }, 'car-go': { till: 'lever' }, plank: { till: 'hit_metal' }, pylon: { till: 'cablecar' }, hatch: { till: 'door' }, bucket: { till: 'hit_metal' },
  duel_breath: {}, duel_touch: {}, duel_roll: {}, duel_point: {}, 'sign-fall': { gain: 0.6, till: 'wall_fall' }, stall: { till: 'block_fall' }, boots: {},
  // The line stops paying out at the bite. The hanging sign has two
  // seconds of creaking before the first rivet goes in its street take.
  reel: { till: 'grapple_zip', gain: .24, film: true },
  'c3-break': { till: 'wall_fall', gain: .26, film: true, take: 'sign-fall', offset: 2 },
  'lights-out': { with: 'hum-stops', till: 'blackout_down' }, bulb: { till: 'neon_buzz' }, 'lamps-on': { with: 'hum-back', till: 'blackout_up' }, grille: { till: 'wall_fall' },
  // (mission 4: three knocks from inside, and eighty-eight people clap, for a long time)
  clapping: { gain: 0.6 },
  // (mission 19: the house laughs at a joke; and once more, up to the cut 2.35 s later, where it stops dead. Two names, for the takes of one are drawn by lot)
  laughing: { gain: 0.7, film: true }, 'laughing-cut': { gain: 0.8, film: true },
  // (mission 6: the Red Door's second fall, 13 s in one piece)
  'house-falls': { gain: 0.8, till: 'block_fall', film: true },
};
const IN_CAR = { 'cage-wings': .046, 'cage-chirp': .035, 'pail-wire': .12, 'pail-blades': .086 } as const;
export const NAMES: readonly string[] = [...Object.keys(ONCE), ...Object.keys(MOMENTS), ...Object.keys(IN_CAR)];

/** On a drop the soles and the spring of the panel sound first.
 *  The hook snaps shut as the weight settles, before the next pair lands. */
const LATCH = { volume: .6, delay: .085, pitch: .91 };

export class OneSound {
  private pylon = false;
  /** what should be heard now, whether or not there is sound yet */
  readonly want: Record<Layer, number>;
  /** begun once, and then only louder or softer: a silent loop costs a computer next to nothing */ private readonly level = new Map<Layer, GainNode>(); /** those out of a file: how each ends, and how long it has been silent (s) */ private readonly loops = new Map<Layer, { ends(): void; still: number }>(); private secs = 0.6; private once: Sounds | null = null; private eye: Ear | null = null; /** what is cut to a film and still sounds */ private film: { fade: GainNode; source: AudioBufferSourceNode }[] = []; private scene = 0;
  /** until they talk again (s) */ private quiet = Infinity;
  /** computed before he hears them (`near`): the drums take half a second */ private readonly ahead = new MadeAhead((Object.keys(MADE) as MadeId[]).filter((l) => !loopNames().includes(`one-${l}`)));
  private place: Mix = {}; private low = false; private next: number = TRAINS.first; private trains: Sounds | null = null;
  private city: CityMusic | null = null; private readonly bed = new CityBed();
  constructor(private readonly engine: Engine) { PAGE.audio = engine; onSettings((s) => engine.setVolumes?.({ master: FULL.master * s.master, music: FULL.music * s.music, sfx: FULL.sfx * s.sfx, ambience: FULL.ambience * s.ambience })); this.want = Object.fromEntries(Object.keys(LAYERS).map((l) => [l, 0])) as Record<Layer, number>; }

  /** that mission is on its way: what has to be computed for it is begun */ near(mission: string): void { if (mission === 'm1') this.ahead.begins(); }
  beat(id: M1Beat): void {
    this.cut(); this.bed.out(); this.pylon = id === 'ten';
    const [mix, secs] = BEATS[id];
    for (const l of Object.keys(this.want) as Layer[]) this.want[l] = mix[l] ?? 0;
    this.quiet = id === 'wreck' ? TALK : Infinity; this.secs = secs; this.apply();
  }
  /** when a beat of any mission begins: what that beat sounds like, or else its place */
  at(mission: string, beat: string, place: string): void {
    if (mission === 'm1') { this.beat(beat as M1Beat); return; }
    this.pylon = false;
    this.cut(); this.bed.out(); const bed = BEDS[mission]?.[beat] ?? BEDS[mission]?.[place]; if (!bed) console.warn(`no bed of sound for ${mission}.${beat} (${place}): src/one/beds.ts`); const [mix, secs] = bed ?? [{}, 1]; this.place = mix; this.low = false; this.next = TRAINS.first; for (const l of Object.keys(this.want) as Layer[]) this.want[l] = (mix[l] ?? 0) / LIFT; this.quiet = Infinity; this.secs = secs; this.apply();
  }
  sound(id: string, at?: V): void {
    if (id === 'c3-cable' || id === 'c3-return') this.cut();
    const roof = Object.hasOwn(CATCH, id) ? CATCH[id] : null;
    if (roof || Object.hasOwn(IN_CAR, id)) {
      const key = id as keyof typeof IN_CAR, near = roof || key === 'pail-wire' || key === 'pail-blades';
      const bus = this.engine.into(near ? 'sfx' : 'ambience');
      if (!bus) return;
      const { gain, pan } = this.heard(at, near ? .95 : 4), { ctx, to } = bus;
      const side = ctx.createStereoPanner();
      side.pan.value = pan; side.connect(to);
      const now = ctx.currentTime;
      let end = now;
      if (roof) {
        for (const [amount, sound, after = 0] of roof) end = Math.max(end, call(ctx, side, sound, now + after, gain * amount));
      } else end = call(ctx, side, key, now, gain * IN_CAR[key]);
      setTimeout(() => side.disconnect(), (end - ctx.currentTime + .1) * 1000);
      return;
    }
    const o = ONCE[id], moment = MOMENTS[o?.with ?? id];
    if (moment) { for (const [l, v] of Object.entries(moment[0]) as [Layer, number][]) this.want[l] = v; if (o?.with) this.quiet = o.with === 'hum-back' ? TALK : Infinity; this.secs = moment[1]; this.apply(); }
    if (o) {
      const hook = this.pylon && id === 'clack' ? LATCH : undefined;
      const name = `one-${o.take ?? id}`;
      if (this.once && takes('effects', name).length) {
        const { gain, pan } = this.heard(at), how = { gain: gain * (o.gain ?? 1) * (hook?.volume ?? 1), pan };
        if (o.film) void this.along(name, { ...how, offset: o.offset });
        else void this.once.play(name, hook ? { ...how, wait: hook.delay, pitch: hook.pitch } : how);
      } else if (o.till) this.engine.play(o.till, hook ? { ...hook, pos: at && { ...at } } : at ? { pos: at } : undefined);
    } else if (!moment && (SFX_IDS as readonly string[]).includes(id)) this.engine.play(id as SfxId, at ? { pos: at } : undefined);
  }
  /** once a picture: the first one after his first tap opens it all */
  update(dt: number, cam: Ear, /** where he goes about freely in the city; null: a mission, a room */ street: Street | null = null): void {
    if (street) this.city ??= new CityMusic(this.engine); this.city?.update(street, dt);
    this.passes(dt); if (street?.apart && stepsBack(street) !== this.low) { this.low = !this.low; for (const l of Object.keys(this.want) as Layer[]) this.want[l] = (this.place[l] ?? 0) / LIFT * (this.low ? SPEAKS : 1); this.secs = this.low ? 0.3 : 1.8; this.apply(); }
    const bed = street && !street.apart && this.bed.hear(street); if (bed) { for (const l of Object.keys(this.want) as Layer[]) this.want[l] = bed[0][l] ?? 0; this.quiet = Infinity; this.secs = bed[1]; this.apply(); }
    if (SPARE.phone) this.rests(dt);
    this.eye = cam; this.quiet -= dt; if (this.quiet <= 0) { this.quiet = Infinity; this.want.market = TALKS; this.secs = 14; this.apply(); }
    if (!this.once) { const e = this.engine.into('sfx'); if (!e) return; this.once = new Sounds(e.ctx, e.to); void this.once.ready(...Object.keys(ONCE).map((n) => `one-${n}`)).catch(() => {}); this.apply(); }
  }
  /** a phone lets go of what has fallen silent */
  private rests(dt: number): void { for (const [l, x] of this.loops) { x.still = this.want[l] ? 0 : x.still + dt; if (x.still < LETS_GO) continue; x.ends(); this.loops.delete(l); this.level.get(l)?.disconnect(); this.level.delete(l); } }
  /** a train of the city goes by over him, not in a fight or a talk */
  private passes(dt: number): void { if (!this.want.train || this.low || (this.next -= dt) > 0) return; const [a, b] = TRAINS.every; this.next = a + Math.random() * (b - a); void this.trains?.play('train-pass', { pan: Math.random() - 0.5, pitch: 0.9 }); }
  /** all of it off, for a page that goes away */
  stop(): void { this.cut(); for (const l of Object.keys(this.want) as Layer[]) this.want[l] = 0; this.secs = 0.3; this.apply(); this.city?.update(null, 0); }

  private async along(name: string, how: { gain: number; pan: number; offset?: number }): Promise<void> {
    const { ctx, to } = this.engine.into('sfx')!, fade = ctx.createGain(), scene = this.scene; fade.connect(to);
    const source = await new Sounds(ctx, fade).play(name, { ...how, wander: 0 }); if (!source) return;
    if (scene !== this.scene) { source.stop(); return; } this.film.push({ fade, source });
  }
  private cut(): void { this.scene++; for (const { fade, source } of this.film) { const t = fade.context.currentTime; fade.gain.setTargetAtTime(0, t, 0.08); source.stop(t + 0.5); } this.film = []; }
  private apply(): void {
    if (!this.once) return;
    for (const l of Object.keys(this.want) as Layer[]) {
      const { ctx, to } = this.engine.into(LAYERS[l].bus)!, v = this.want[l]; let level = this.level.get(l);
      if (!level) { if (!v) continue; this.level.set(l, (level = ctx.createGain())); level.gain.value = 0; level.connect(to); void this.begin(ctx, l, level).catch((e: unknown) => console.warn(`no sound: ${l}`, e)); }
      level.gain.cancelScheduledValues(ctx.currentTime); level.gain.setTargetAtTime(v, ctx.currentTime, this.secs / 3);
    }
  }
  private async begin(ctx: AudioContext, l: Layer, out: GainNode): Promise<void> {
    if (l === 'train') { let to: AudioNode = out; for (let i = 0; i < 2; i++) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = TRAINS.through; f.connect(to); to = f; } this.trains = new Sounds(ctx, to); await this.trains.ready('train-pass'); return; }
    const { file: other } = LAYERS[l] as { file?: string }, name = loopNames().includes(`one-${l}`) ? `one-${l}` : other;
    if (name) { const file = await openLoop(ctx, name, out); file.start(Object.fromEntries(file.loop.layers.map((n) => [n, 1]))); this.loops.set(l, { ends: () => { file.stop(0); file.out.disconnect(); }, still: 0 }); return; }
    if (!(l in MADE)) return;
    const x = await this.ahead.take(l as MadeId), source = ctx.createBufferSource(); source.buffer = ctx.createBuffer(1, x.length, RATE); source.buffer.copyToChannel(x, 0); source.loop = true; source.connect(out); source.start();
  }
  private heard(at?: V, width = 4): { gain: number; pan: number } {
    if (!at || !this.eye) return { gain: 1, pan: 0 };
    const { eye, look } = this.eye, x = at.x - eye.x, z = at.z - eye.z, far = Math.hypot(x, at.y - eye.y, z), side = x * Math.cos(look.yaw) - z * Math.sin(look.yaw);
    return { gain: 1 / (1 + Math.max(0, far - 5) / 12), pan: Math.max(-0.8, Math.min(0.8, side / Math.max(width, far))) };
  }
}
