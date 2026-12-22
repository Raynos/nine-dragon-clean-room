// Everything one hears in the first mission besides his own steps, blows and voices: which wind, hum and music belongs to which beat.
//
//   const one = new OneSound(his.audio);      // the page's one engine
//   one.beat('ten');                          // when a beat begins, and again after a retry
//   one.sound('clack', at);                   // something happened; a name that is not here goes on to the engine
//   one.update(dt, cam);                      // once a picture, after the lens
//
// Files are found by name: src/sound/files/loops/one-<layer>, effects/one-<name>. What has none yet is computed (made.ts), borrowed or silent.
import type { AudioEngine, SfxId } from '../audio/engine';
import { SFX_IDS } from '../audio/engine';
import { loopNames, openLoop, takes } from '../sound/book';
import { OWN_ONLY } from '../sound/own';
import { Sounds } from '../sound/play';
import type { M1Beat } from './m1';
import { MADE, RATE, type MadeId } from './made';

type V = { x: number; y: number; z: number };
export interface Ear { readonly eye: V; readonly look: { readonly yaw: number } }
type Engine = Pick<AudioEngine, 'play' | 'into'>;

/** what may go on at once. `machine`: a music model made it */
export const LAYERS = {
  wind: { bus: 'ambience' }, wet: { bus: 'ambience' }, inside: { bus: 'ambience' }, market: { bus: 'ambience' }, hush: { bus: 'ambience' }, after: { bus: 'ambience' }, hum: { bus: 'ambience' }, below: { bus: 'ambience' },
  drums: { bus: 'music' }, violin: { bus: 'music', machine: true }, note: { bus: 'music', machine: true },
} as const satisfies Record<string, { bus: 'ambience' | 'music'; machine?: true }>;
export type Layer = keyof typeof LAYERS;
export type Mix = Partial<Record<Layer, number>>;
const INSIDE: Mix = { wind: 0.16, inside: 0.6, below: 0.1 }, ROOF: Mix = { wind: 0.75, wet: 0.2, hum: 0.1, below: 0.1 }, MARKET: Mix = { hum: 0.4, market: 0.35, hush: 0.35, after: 0.45, below: 0.14 };
/** what each beat sounds like when it begins, and how long it takes to get there (s) */
export const BEATS: Readonly<Record<M1Beat, readonly [Mix, secs: number]>> = {
  c1: [INSIDE, 0.6], bucket: [INSIDE, 0.6], hatch: [INSIDE, 0.6], three: [ROOF, 0.8], five: [ROOF, 0.8], gap: [ROOF, 0.8], over: [ROOF, 0.8],
  ten: [{ ...ROOF, wind: 0.5, drums: 0.9 }, 0.05], ho: [{ ...ROOF, wind: 0.9 }, 1.2],
  // (the drums have stopped before she lands: wind, and one violin)
  c2: [{ ...ROOF, wind: 0.6, violin: 0.35 }, 3], 'both-hands': [{ ...ROOF, wind: 0.5, violin: 0.45 }, 1.5], fight: [{ ...ROOF, wind: 0.45, violin: 0.8 }, 1.5],
  c3: [{ ...ROOF, wind: 0.55 }, 0.02], wreck: [MARKET, 1.5], dark: [{ below: 0.3 }, 0.06], fong: [{ ...MARKET, after: 0.15, hush: 0.2 }, 0.8],
};
/** moments that change what goes on: these go to so much, the rest stays */
export const MOMENTS: Readonly<Record<string, readonly [Mix, secs: number]>> = {
  'drums-end': [{ drums: 0, wind: 0.9 }, 0.5], 'violin-holds': [{ violin: 0, note: 0.8, wind: 0.3 }, 0.35], 'violin-goes-on': [{ violin: 0.8, note: 0, wind: 0.45 }, 0.6],
  'wind-drops': [{ wind: 0, wet: 0, hum: 0, violin: 0, note: 0, below: 0 }, 0.5], silence: [{ wind: 0, wet: 0, hum: 0, violin: 0, note: 0, drums: 0, below: 0 }, 0.04], 'wind-back': [{ wind: 0.55, wet: 0.2, hum: 0.1 }, 0.3],
  'hum-stops': [{ hum: 0, market: 0, hush: 0, after: 0, below: 0.3 }, 0.06], 'hum-back': [{ hum: 0.4, market: 0.35, hush: 0.2, after: 0.15, below: 0.14 }, 0.5],
};
/** one-off sounds: how loud, what moment comes with it, and what stands in until it has a file of its own */
const ONCE: Readonly<Record<string, { gain?: number; with?: string; till?: SfxId }>> = {
  clack: { till: 'grapple_hit' }, 'line-tight': { till: 'grapple_release' }, 'car-stop': { till: 'monorail_pass' }, 'car-go': { till: 'lever' }, pylon: { till: 'cablecar' }, hatch: { till: 'door' }, bucket: { till: 'hit_metal' },
  duel_breath: {}, duel_touch: {}, duel_roll: {}, duel_point: {}, reel: { till: 'grapple_zip' }, 'sign-fall': { till: 'wall_fall' }, stall: { till: 'block_fall' }, boots: {},
  'lights-out': { with: 'hum-stops', till: 'blackout_down' }, bulb: { till: 'neon_buzz' }, 'lamps-on': { with: 'hum-back', till: 'blackout_up' }, grille: { till: 'wall_fall' },
};
export const NAMES: readonly string[] = [...Object.keys(ONCE), ...Object.keys(MOMENTS)];

export class OneSound {
  /** what should be heard now, whether or not there is sound yet */
  readonly want: Record<Layer, number>;
  /** begun once, and then only louder or softer: a silent loop costs next to nothing */ private readonly level = new Map<Layer, GainNode>(); private secs = 0.6; private once: Sounds | null = null; private eye: Ear | null = null;
  constructor(private readonly engine: Engine, /** nothing by the models whose terms are still open (sound/own.ts) */ private readonly own = OWN_ONLY) { this.want = Object.fromEntries(Object.keys(LAYERS).map((l) => [l, 0])) as Record<Layer, number>; }

  beat(id: M1Beat): void { const [mix, secs] = BEATS[id]; for (const l of Object.keys(this.want) as Layer[]) this.want[l] = this.allowed(l) ? mix[l] ?? 0 : 0; this.secs = secs; this.apply(); }
  sound(id: string, at?: V): void {
    const o = ONCE[id], moment = MOMENTS[o?.with ?? id];
    if (moment) { for (const [l, v] of Object.entries(moment[0]) as [Layer, number][]) if (this.allowed(l)) this.want[l] = v; this.secs = moment[1]; this.apply(); }
    if (o) {
      if (this.once && takes('effects', `one-${id}`).length) { const { gain, pan } = this.heard(at); void this.once.play(`one-${id}`, { gain: gain * (o.gain ?? 1), pan }); } else if (o.till) this.engine.play(o.till, at ? { pos: at } : undefined);
    } else if (!moment && (SFX_IDS as readonly string[]).includes(id)) this.engine.play(id as SfxId, at ? { pos: at } : undefined);
  }
  /** once a picture: the first one after his first tap opens it all */
  update(_dt: number, cam: Ear): void {
    this.eye = cam;
    if (!this.once) { const e = this.engine.into('sfx'); if (!e) return; this.once = new Sounds(e.ctx, e.to); void this.once.ready(...Object.keys(ONCE).map((n) => `one-${n}`)).catch(() => {}); this.apply(); }
  }
  /** all of it off, for a page that goes away */
  stop(): void { for (const l of Object.keys(this.want) as Layer[]) this.want[l] = 0; this.secs = 0.3; this.apply(); }

  private allowed(l: Layer): boolean { return !(this.own && 'machine' in LAYERS[l]); }
  private apply(): void {
    if (!this.once) return;
    for (const l of Object.keys(this.want) as Layer[]) {
      const { ctx, to } = this.engine.into(LAYERS[l].bus)!, v = this.want[l]; let level = this.level.get(l);
      if (!level) { if (!v) continue; this.level.set(l, (level = ctx.createGain())); level.gain.value = 0; level.connect(to); void this.begin(ctx, l, level).catch((e: unknown) => console.warn(`no sound: ${l}`, e)); }
      level.gain.cancelScheduledValues(ctx.currentTime); level.gain.setTargetAtTime(v, ctx.currentTime, this.secs / 3);
    }
  }
  private async begin(ctx: AudioContext, l: Layer, out: GainNode): Promise<void> {
    // (the drums of the model stay out too, when only our own are wanted)
    if (loopNames().includes(`one-${l}`) && !(this.own && l === 'drums')) { const file = await openLoop(ctx, `one-${l}`, out); file.start(Object.fromEntries(file.loop.layers.map((n) => [n, 1]))); return; }
    const make = MADE[l as MadeId]; if (!make) return;
    const x = make(), source = ctx.createBufferSource(); source.buffer = ctx.createBuffer(1, x.length, RATE); source.buffer.copyToChannel(x, 0); source.loop = true; source.connect(out); source.start();
  }
  private heard(at?: V): { gain: number; pan: number } {
    if (!at || !this.eye) return { gain: 1, pan: 0 };
    const { eye, look } = this.eye, x = at.x - eye.x, z = at.z - eye.z, far = Math.hypot(x, at.y - eye.y, z), side = x * Math.cos(look.yaw) - z * Math.sin(look.yaw);
    return { gain: 1 / (1 + Math.max(0, far - 5) / 12), pan: Math.max(-0.8, Math.min(0.8, side / Math.max(4, far))) };
  }
}
