// The three on the round stage are heard: a drum, a lute and two strings with a bow (src/sound/made.ts, 'market'), loud beside them and dull through walls and floors,
// two streets away still. The city's own music keeps still while they play; they step back for whoever speaks, and play on softly in a fight.
import type { Game } from '../../pages/one/types';
import { SureWorker } from '../core/sure-worker';
import { HERE } from '../sound/city';
import { made, RATE, type render } from '../sound/made';
import { PAGE } from '../sound/page';
import { streetTune } from '../sound/tunes';
import { Hawkers } from './hawkers';

type V = { readonly x: number; readonly y: number; readonly z: number };
/** m: as loud as it gets up to here; half as loud again so much further; and from here on nobody hears it */
const NEAR = 9, HALF = 24, FAR = 150;
/** how loud it is beside the stage, and what is left of it while somebody speaks and in a fight */
const LOUD = 0.64, SPEAKS = 0.3, FIGHTS = 0.4;
/** s: so long they play, and so long they drink their tea */
const PLAYS = 135, RESTS = 22;
/** what each of them adds */
const MIX: Readonly<Record<string, number>> = { drum: 0.8, lute: 0.75, bow: 1 };

/** how loud it is there (0 to 1), and how much of its high end comes through (Hz): walls and floors take that first */
export function heardAt(d: number): { left: number; to: number } { const off = Math.max(0, d - NEAR); return d > FAR ? { left: 0, to: 700 } : { left: (1 / (1 + (off / HALF) ** 2)) * Math.min(1, (FAR - d) / 25), to: 700 + 8300 / (1 + (off / 20) ** 2) }; }

/** the whole piece, reckoned beside the picture */
function piece(): Promise<Float32Array<ArrayBuffer>> {
  const { layers, secs } = made('market'), all = new Float32Array(Math.round(secs * RATE)), w = new SureWorker(() => new Worker(new URL('../sound/made-worker.ts', import.meta.url), { type: 'module' })); let left = layers.length;
  return new Promise((done, fails) => {
    w.onerror = (e) => { w.terminate(); fails(new Error(e.message)); };
    w.onmessage = ({ data: { id, x } }: MessageEvent<{ id: string; x: ReturnType<typeof render> }>) => { const k = MIX[id.split(' ')[1]!] ?? 1; for (let i = 0; i < x.length; i++) all[i]! += x[i]! * k; if (!--left) { w.terminate(); done(all); } };
    for (const l of layers) w.postMessage(['market', l]);
  });
}

export class Band {
  /** those who call out round them, as loud as the market and not as the music */ private readonly sell: Hawkers;
  private asked = false; private over = false; private on: { ctx: AudioContext; gain: GainNode; dull: BiquadFilterNode; side: StereoPannerNode; source: AudioBufferSourceNode } | null = null; private t = 0; private wait = 0;
  /** `at`: where they sit; `into`: another way to the loudspeakers than the page's own */
  constructor(private readonly game: Game, private readonly at: V, private readonly into: () => { ctx: AudioContext; to: AudioNode } | null | undefined = () => null) { this.sell = new Hawkers(game, at.y, () => PAGE.audio?.into('ambience')); }
  private out(): { ctx: AudioContext; to: AudioNode } | null | undefined { return this.into() ?? PAGE.audio?.into('music'); }
  private async comes(): Promise<void> {
    const x = await piece(), out = this.out(); if (this.over || !out) return; const { ctx, to } = out, buffer = ctx.createBuffer(1, x.length, RATE); buffer.copyToChannel(x, 0);
    const source = ctx.createBufferSource(), dull = ctx.createBiquadFilter(), side = ctx.createStereoPanner(), gain = ctx.createGain(); dull.type = 'lowpass'; dull.Q.value = 0.4; gain.gain.value = 0; source.buffer = buffer; source.loop = true; source.connect(dull).connect(side).connect(gain).connect(to); source.start(); this.on = { ctx, gain, dull, side, source };
  }
  /** once a picture. `still`: they don't play now (a mission has the hall) */
  draw(dt: number, still = false): void {
    this.sell.draw(dt, still);
    this.t += dt; if ((this.wait -= dt) > 0) return; this.wait = 0.12;
    const { cam, fight, hero: { pos } } = this.game, x = this.at.x - pos.x, z = this.at.z - pos.z, { left, to } = heardAt(Math.hypot(x, (this.at.y - pos.y) * 1.3, z)), rests = this.t % (PLAYS + RESTS) > PLAYS, much = still || rests ? 0 : left;
    if (!this.asked) { if (left > 0.03 && this.out()) { this.asked = true; void this.comes().catch((e: unknown) => { console.warn('the band of the market is not heard:', e); }); } return; }
    streetTune.band = this.on ? much : 0; if (!this.on) return; const { ctx, gain, dull, side } = this.on, now = ctx.currentTime, yaw = cam.look.yaw;
    gain.gain.setTargetAtTime(LOUD * much * (HERE.low ? SPEAKS : 1) * (fight.fighting ? FIGHTS : 1), now, rests ? 0.7 : 0.25); dull.frequency.setTargetAtTime(to, now, 0.3); side.pan.setTargetAtTime(Math.max(-0.7, Math.min(0.7, (x * Math.cos(yaw) - z * Math.sin(yaw)) / Math.max(12, Math.hypot(x, z)))), now, 0.15);
  }
  /** the district sleeps, and nobody calls `draw` */
  hush(): void { this.sell.hush(); streetTune.band = 0; const { on } = this; if (on) on.gain.gain.setTargetAtTime(0, on.ctx.currentTime, 0.8); }
  end(): void { this.over = true; this.sell.end(); streetTune.band = 0; const { on } = this; this.on = null; if (on) { on.gain.gain.setTargetAtTime(0, on.ctx.currentTime, 0.1); on.source.stop(on.ctx.currentTime + 0.6); setTimeout(() => on.gain.disconnect(), 900); } }
}
