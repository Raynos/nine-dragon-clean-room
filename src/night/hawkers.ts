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

export class Hawkers {
  private wait = 3; private last = -1; private readonly had = new Map<string, number>(); private over = false; private now: { source: AudioBufferSourceNode; gain: GainNode; ctx: AudioContext } | null = null;
  /** `high`: how high their floor lies; `into`: the way to the loudspeakers, as soon as the page may be heard */
  constructor(private readonly game: Game, private readonly high: number, private readonly into: () => { ctx: AudioContext; to: AudioNode } | null | undefined) {}
  /** once a picture. `still`: nobody sells anything now (a mission has the hall) */
  draw(dt: number, still = false): void {
    if (still || HERE.low || this.game.fight.fighting) { this.hush(); this.wait = Math.max(this.wait, 2); return; }
    if ((this.wait -= dt) > 0) return; this.wait = PAUSE[0] + Math.random() * (PAUSE[1] - PAUSE[0]);
    const { hero: { pos } } = this.game; if (Math.abs(pos.y - this.high) > 14) return; const i = next(pos, this.last, Math.random()), out = this.into(); if (i < 0 || !out) return;
    const { voice } = WHO[i]!, urls = takes('effects', voice); if (!urls.length) return; const n = this.had.get(voice) ?? 0, url = urls[n % urls.length]!; this.had.set(voice, n + 1); this.last = i;
    void clip(out.ctx, url).then((x) => this.calls(i, x, out)).catch((e: unknown) => { console.warn(`${voice} is not heard:`, e); });
  }
  private calls(i: number, buffer: AudioBuffer, { ctx, to }: { ctx: AudioContext; to: AudioNode }): void {
    if (this.over || HERE.low || this.game.fight.fighting) return; const w = WHO[i]!, { eye, look: { yaw } } = this.game.cam, x = w.x - eye.x, z = w.z - eye.z, d = Math.hypot(x, z); this.hush();
    const source = ctx.createBufferSource(), dull = ctx.createBiquadFilter(), side = ctx.createStereoPanner(), gain = ctx.createGain(); source.buffer = buffer; dull.type = 'lowpass'; dull.frequency.value = 1800 + 9000 / (1 + (d / 18) ** 2);
    side.pan.value = Math.max(-0.8, Math.min(0.8, (x * Math.cos(yaw) - z * Math.sin(yaw)) / Math.max(4, d))); gain.gain.value = LOUD / (1 + (d / HALF) ** 2); source.connect(dull).connect(side).connect(gain).connect(to); source.start();
    const now = { source, gain, ctx }; this.now = now; source.onended = () => { gain.disconnect(); if (this.now === now) this.now = null; };
  }
  /** at once, but without a click */
  hush(): void { const { now } = this; this.now = null; if (!now) return; now.gain.gain.setTargetAtTime(0, now.ctx.currentTime, 0.06); now.source.stop(now.ctx.currentTime + 0.3); }
  end(): void { this.over = true; this.hush(); }
}
