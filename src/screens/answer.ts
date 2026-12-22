// At goodnight the streets answer (row K18). Everybody within hearing says it back, each in their own time and from their own
// window: first whoever sits by a screen, then, a breath later, the ones for whom his voice came late. It comes to the ear in the
// order in which sound does. Then the windows go dark, one after another, and the screens show the last picture.
//
// Cost: up to 28 short voices, each one buffer, one gain and one panner, once a night. The windows cost nothing: a number.
import * as THREE from 'three/webgpu';
import { attribute, float, floor, fract, hash, smoothstep, step, uniform } from 'three/tsl';
import { lateness } from './speakers';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
type P3 = readonly [number, number, number];
export interface Reply { at: P3; /** seconds after he has said it until it is heard where one stands */ late: number; /** 0 to 1 */ loud: number; /** which of the voices, and which of its takes */ voice: number; take: number; /** a little higher or lower, so that no two are one */ pitch: number }
/** the voices of the street in src/screens/voices, `<name>.<take>.m4a` */
export const VOICES = ['gran', 'man', 'mum', 'boy', 'grandad', 'girl', 'cook'] as const;
const dice = (seed: number): (() => number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let x = Math.imul(a ^ (a >>> 15), a | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
const far = (a: P3, b: P3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Who answers. `homes`: where people are, windows and stalls. `screens`: where he is heard from. `ear`: where one stands */
export function replies(homes: readonly P3[], screens: readonly P3[], ear: P3, o: { reach: number; voices: number; seed?: number }): Reply[] {
  const r = dice(o.seed ?? 9), near = homes.map((at) => ({ at, d: far(at, ear) })).filter((h) => h.d < o.reach).map((h) => ({ ...h, k: r() })).sort((a, b) => a.k - b.k);
  // (some from close by, or one hears only a murmur; the rest from anywhere)
  const close = near.filter((h) => h.d < 14).slice(0, Math.ceil(o.voices * 0.4)), rest = near.filter((h) => !close.includes(h)).slice(0, o.voices - close.length);
  return [...close, ...rest].map(({ at, d }, i) => {
    const heard = lateness(Math.min(...screens.map((s) => far(s, at)), 400)), slow = 0.32 + r() ** 1.7 * 1.25;
    return { at, late: +(heard + slow + lateness(d)).toFixed(3), loud: +(Math.min(1, 5 / Math.max(5, d)) * (0.65 + r() * 0.35)).toFixed(3), voice: (i + Math.floor(r() * 3)) % VOICES.length, take: r() < 0.5 ? 1 : 2, pitch: +(0.94 + r() * 0.12).toFixed(3) };
  }).sort((a, b) => a.late - b.late);
}

const files = import.meta.glob<string>('./voices/*.m4a', { eager: true, import: 'default', query: '?url' });
export class Street {
  private readonly takes = new Map<string, AudioBuffer>();
  constructor(private readonly ctx: AudioContext, private readonly out: AudioNode = ctx.destination) {}
  async load(): Promise<number> { await Promise.all(Object.entries(files).map(async ([name, url]) => { this.takes.set(name.replace('./voices/', '').replace('.m4a', ''), await this.ctx.decodeAudioData(await (await fetch(url)).arrayBuffer())); })); return this.takes.size; }
  /** all of them, beginning now; `right`: the ear's right hand */
  say(all: readonly Reply[], ear: P3, right: P3): void {
    const { ctx } = this, now = ctx.currentTime + 0.02;
    for (const q of all) {
      const b = this.takes.get(`${VOICES[q.voice]}.${q.take}`) ?? this.takes.get(`${VOICES[q.voice]}.1`); if (!b) continue; const d = Math.max(1, far(q.at, ear)), src = ctx.createBufferSource(), gain = ctx.createGain(), dull = ctx.createBiquadFilter(), side = ctx.createStereoPanner();
      src.buffer = b; src.playbackRate.value = q.pitch; dull.type = 'lowpass'; dull.frequency.value = Math.max(1100, 9000 / (1 + d / 18)); gain.gain.value = q.loud * 0.7; side.pan.value = Math.max(-0.9, Math.min(0.9, ((q.at[0] - ear[0]) * right[0] + (q.at[1] - ear[1]) * right[1] + (q.at[2] - ear[2]) * right[2]) / d));
      src.connect(dull).connect(gain).connect(side).connect(this.out); src.start(now + q.late);
    }
  }
}

/** Windows that go to bed: `night` from 0, nobody, to 1, all but the few who never sleep. Shops stay as they are. Give it the panes' material once. */
export function bedtime(panes: THREE.MeshStandardNodeMaterial): { night: { value: number } } {
  const night = uniform(0), pane: N = attribute('aPane', 'vec4'), seed: N = fract(pane.w.mul(97.31)), when: N = (hash as N)(seed.mul(7717).add(4)).mul(1.12).add(0.02), home: N = step(floor(pane.z.add(0.5)), 7.5);
  panes.emissiveNode = (panes.emissiveNode as N).mul(float(1).sub(smoothstep(when, when.add(0.012), night as N).mul(home)) as N); panes.needsUpdate = true; return { night: night as unknown as { value: number } };
}
