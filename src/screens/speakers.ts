// His voice, out of every screen at once (row R7): near ones at the lips, far ones late by the way the sound has to come (343 m
// a second), duller and with the walls in it. The four loudest are heard; one voice goes in and is only delayed, never decoded
// again. Cost: 4 delays, 4 filters and one echo in the sound thread, and nothing on the graphics chip.
import * as THREE from 'three/webgpu';
import { frameOf, type Screen } from './screens';

export const SOUND = 343;
const HEARD = 4, LEAST = 0.4;
/** how loud a screen is from `far` metres, 0 to 1: a wall carries over a gorge, a shop's set to the next door */
export const loudness = (wide: number, far: number): number => { const own = 0.7 + wide * 1.1; return Math.min(1, own / Math.max(own, far)) ** 1.25 * Math.min(1, 0.55 + wide * 0.05); };
export const lateness = (far: number): number => far / SOUND;

/** the screens that are heard from a place, the loudest first; `level` is how much each is on */
export function heardFrom(list: readonly Screen[], eye: THREE.Vector3, level: (i: number) => number = () => 1): { screen: number; far: number; loud: number; at: [number, number, number] }[] {
  return list.map((s, screen) => { const p = new THREE.Vector3().setFromMatrixPosition(frameOf(s)), far = p.distanceTo(eye); return { screen, far, loud: s.wide < LEAST ? 0 : loudness(s.wide, far) * level(screen), at: p.toArray() }; }).filter((q) => q.loud > 0.012).sort((a, b) => b.loud - a.loud).slice(0, HEARD);
}

interface Strip { screen: number; delay: DelayNode; dull: BiquadFilterNode; gain: GainNode; side: StereoPannerNode; echo: GainNode; /** silent until then, while it changes screens */ until: number }

export class Speakers {
  readonly in: GainNode; readonly out: GainNode; private readonly strips: Strip[] = []; private readonly at: THREE.Vector3[]; private readonly way = new THREE.Vector3(); private readonly right = new THREE.Vector3();
  constructor(private readonly ctx: AudioContext, private readonly list: readonly Screen[], private readonly level: (i: number) => number, out: AudioNode = ctx.destination) {
    this.in = ctx.createGain(); this.out = ctx.createGain(); this.out.connect(out); this.at = list.map((s) => new THREE.Vector3().setFromMatrixPosition(frameOf(s)));
    // the gorge's own echo: noise that dies away in 1.7 s
    const long = ctx.createBuffer(2, ctx.sampleRate * 1.7, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = long.getChannelData(c); let last = 0; for (let i = 0; i < d.length; i++) { const t = i / d.length; last += ((Math.random() * 2 - 1) - last) * 0.35; d[i] = last * (1 - t) ** 3.2 * (i < ctx.sampleRate * 0.03 ? 0 : 1); } }
    const hall = ctx.createConvolver(); hall.buffer = long; hall.connect(this.out);
    for (let i = 0; i < HEARD; i++) { const delay = ctx.createDelay(1.2), dull = ctx.createBiquadFilter(), gain = ctx.createGain(), side = ctx.createStereoPanner(), echo = ctx.createGain(); dull.type = 'lowpass'; gain.gain.value = 0; echo.gain.value = 0; this.in.connect(delay); delay.connect(dull).connect(gain).connect(side).connect(this.out); gain.connect(echo).connect(hall); this.strips.push({ screen: -1, delay, dull, gain, side, echo, until: 0 }); }
  }
  /** what is heard now, the loudest first: for tests, and for whoever writes captions */
  heard(eye: THREE.Vector3): ReturnType<typeof heardFrom> { return heardFrom(this.list, eye, this.level); }
  /** a few times a second is enough */
  follow(camera: THREE.Camera): void {
    const { ctx } = this, t = ctx.currentTime, eye = this.way.setFromMatrixPosition(camera.matrixWorld).clone(), all = this.heard(eye); this.right.setFromMatrixColumn(camera.matrixWorld, 0);
    for (const s of this.strips) if (s.screen >= 0 && !all.some((q) => q.screen === s.screen)) { s.gain.gain.setTargetAtTime(0, t, 0.06); s.screen = -1; s.until = t + 0.3; }
    for (const q of all) {
      let s = this.strips.find((k) => k.screen === q.screen); const late = Math.min(1.19, lateness(q.far));
      if (!s) { s = this.strips.find((k) => k.screen < 0 && k.until <= t); if (!s) continue; s.screen = q.screen; s.delay.delayTime.cancelScheduledValues(t); s.delay.delayTime.setValueAtTime(late, t); }
      this.way.copy(this.at[q.screen]).sub(eye); const x = this.way.dot(this.right) / Math.max(1, q.far);
      s.delay.delayTime.setTargetAtTime(late, t, 0.15); s.dull.frequency.setTargetAtTime(Math.max(900, 9000 / (1 + q.far / 14)), t, 0.1); s.gain.gain.setTargetAtTime(q.loud, t, 0.08); s.side.pan.setTargetAtTime(Math.max(-0.85, Math.min(0.85, x)), t, 0.08); s.echo.gain.setTargetAtTime(Math.min(0.5, q.far / 90), t, 0.1);
    }
  }
}
