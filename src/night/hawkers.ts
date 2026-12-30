// The kitchens call out what they cook, and a fruit seller his last price: one at a time, the nearest most often, each from his own place. Invented voices
// (tools/sound/voices.py), two calls each, in src/sound/files/effects/hawker-<who>.<n>.m4a. They keep quiet while somebody speaks to him, and in a fight.
import type { Game } from '../../pages/one/types';
import { takes } from '../sound/book';
import { HERE } from '../sound/city';
import { clip } from '../sound/loops';
import { BEHIND, HEARTHS, off } from './loud';

/** who calls, and whence (the city's metres) */
export const WHO: readonly { readonly voice: string; readonly x: number; readonly z: number }[] = [
  ...HEARTHS.map(({ id, x, z, turn }) => ({ voice: `hawker-${id}`, ...off(x, z, turn, BEHIND) })), { voice: 'hawker-price', x: 11.7, z: 111 }, { voice: 'hawker-price', x: -24.6, z: 97 },
];
/** m: half as loud from here, and not at all from there; s between two calls */
const HALF = 11, FAR = 48, PAUSE = [4.5, 11] as const, LOUD = 1.1;

/** whose turn it is: of those he can hear, the nearer the likelier, and never the same one twice while there is another */
export function next(at: { x: number; z: number }, last: number, dice: number): number {
  const near = WHO.map((w, i) => ({ i, d: Math.hypot(w.x - at.x, w.z - at.z) })).filter(({ d }) => d < FAR), all = near.length > 1 ? near.filter(({ i }) => i !== last) : near; if (!all.length) return -1;
  const share = all.map(({ d }) => 1 / (1 + (d / HALF) ** 2)); let left = dice * share.reduce((a, b) => a + b, 0); for (const [k, s] of share.entries()) if ((left -= s) <= 0) return all[k]!.i; return all.at(-1)!.i;
}

interface Call {
  source: AudioBufferSourceNode;
  side: StereoPannerNode;
  dull: BiquadFilterNode;
  gain: GainNode;
  ctx: AudioContext;
  at: typeof WHO[number];
}

const REACH = 14, QUICK = .06;

export class Hawkers {
  private wait = 3;
  private last = -1;
  private readonly had = new Map<string, number>();
  private over = false;
  private pending: object | null = null;
  private now: Call | null = null;

  /** `high`: height of their voices in city metres. */
  constructor(private readonly game: Game, private readonly high: number, private readonly into: () => { ctx: AudioContext; to: AudioNode } | null | undefined) {}

  /** Once a picture. `still` means a mission has the hall. */
  draw(dt: number, still = false): void {
    if (this.over) return;
    if (still || HERE.low || this.game.fight.fighting) { this.hush(QUICK); this.wait = Math.max(this.wait, 2); return; }
    if (this.now) this.place(this.now, false);
    if ((this.wait -= dt) > 0) return;
    this.wait = PAUSE[0] + Math.random() * (PAUSE[1] - PAUSE[0]);
    const { pos } = this.game.hero;
    if (Math.abs(pos.y - this.high) > REACH) return;
    const i = next(pos, this.last, Math.random()), out = this.into();
    if (i < 0 || !out) return;
    const { voice } = WHO[i]!, urls = takes('effects', voice);
    if (!urls.length) return;
    const n = this.had.get(voice) ?? 0, url = urls[n % urls.length]!;
    const ticket = this.pending = {};
    void clip(out.ctx, url).then(buffer => {
      if (this.pending !== ticket) return;
      this.pending = null;
      if (HERE.low || this.game.fight.fighting || Math.abs(this.game.hero.pos.y - this.high) > REACH) return;
      this.had.set(voice, n + 1);
      this.last = i;
      this.calls(WHO[i]!, buffer, out);
    }).catch((e: unknown) => { console.warn(`${voice} is not heard:`, e); });
  }

  private calls(at: Call['at'], buffer: AudioBuffer, { ctx, to }: { ctx: AudioContext; to: AudioNode }): void {
    this.hush(QUICK);
    const source = ctx.createBufferSource(), dull = ctx.createBiquadFilter(), side = ctx.createStereoPanner(), gain = ctx.createGain();
    const now = this.now = { source, gain, ctx, side, dull, at };
    source.buffer = buffer;
    dull.type = 'lowpass';
    this.place(now, true);
    source.connect(dull).connect(side).connect(gain).connect(to);
    source.onended = () => { gain.disconnect(); if (this.now === now) this.now = null; };
    source.start();
  }

  /** A shout lasts for much of a dive through the galleries. As with
   * the band, the floors between us cost more than the same walk. */
  private place({ at, side, dull, gain, ctx }: Call, first: boolean): void {
    const { eye, look: { yaw } } = this.game.cam;
    const x = at.x - eye.x, z = at.z - eye.z, y = (this.high - eye.y) * 1.3;
    const d = Math.hypot(x, y, z);
    const pan = (x * Math.cos(yaw) - z * Math.sin(yaw)) / Math.max(4, d);
    const set = (p: AudioParam, value: number): void => {
      if (first) p.value = value;
      else p.setTargetAtTime(value, ctx.currentTime, QUICK);
    };
    set(side.pan, Math.max(-.8, Math.min(.8, pan)));
    set(gain.gain, LOUD / (1 + (d / HALF) ** 2));
    set(dull.frequency, 1800 + 9000 / (1 + (d / 18) ** 2));
  }

  /** Let the tail recede as the district goes to sleep. A conversation
   * or fight needs the foreground sooner. Both cancel pending calls. */
  hush(fade = .28): void {
    this.pending = null;
    const { now } = this;
    if (!now) return;
    this.now = null;
    now.gain.gain.setTargetAtTime(0, now.ctx.currentTime, fade);
    now.source.stop(now.ctx.currentTime + 5 * fade);
  }

  end(): void { this.over = true; this.hush(QUICK); }
}
