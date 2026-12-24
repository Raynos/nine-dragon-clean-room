// The water on the terraces, as one hears it: made out of noise, as in the first garden (../cloud-gardens/sound.ts), only broader, for it falls four times as high as he is.
import { dice } from '../../look/stand/street';
import { FLOOR, R, WATER, at } from './plan';

type V = { readonly x: number; readonly y: number; readonly z: number };
/** the feet of its falls, and the pot's own */ const FEET: readonly V[] = [at(WATER, 28.2, FLOOR[0]), ...[1, 2, 3, 4].map((k) => at(WATER, R[k]!, FLOOR[k]!))].map(({ x, y, z }) => ({ x, y, z }));
/** 0 to 1, by how far off the nearest foot is */
export const loud = (p: V): number => Math.min(1, Math.max(...FEET.map((f) => 1.1 / (1 + (Math.hypot(p.x - f.x, p.y - f.y, p.z - f.z) / 5) ** 2))));
export interface Bed { tick(at: V, eye: V, yaw: number): void; stop(): void }
export function bed(ctx: BaseAudioContext, to: AudioNode): Bed {
  const r = dice(20_431), all = ctx.createGain(), pan = ctx.createStereoPanner(), secs = 4, n = Math.round(ctx.sampleRate * secs), noise = ctx.createBuffer(1, n, ctx.sampleRate), d = noise.getChannelData(0), seam = Math.round(ctx.sampleRate * .1), ends: AudioBufferSourceNode[] = []; all.gain.value = 0; pan.connect(all); all.connect(to);
  for (let i = 0; i < n; i++) d[i] = r() * 2 - 1; for (let i = 0; i < seam; i++) { const k = i / seam; d[n - seam + i] = d[n - seam + i]! * Math.sqrt(1 - k) + d[i]! * Math.sqrt(k); }
  for (const [f, q, v, rate] of [[620, .6, 1, .8], [1500, 1, .7, 1], [3400, 1.4, .35, 1.2]] as const) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; s.loopStart = .1; s.playbackRate.value = rate; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.value = v; s.connect(b); b.connect(g); g.connect(pan); s.start(0, r() * secs); ends.push(s); }
  return {
    tick(him, eye, yaw) { const t = ctx.currentTime, near = [...FEET].sort((a, b) => Math.hypot(a.x - him.x, a.y - him.y, a.z - him.z) - Math.hypot(b.x - him.x, b.y - him.y, b.z - him.z))[0]!, x = near.x - eye.x, z = near.z - eye.z; all.gain.setTargetAtTime(.055 * loud(him), t, .3); pan.pan.setTargetAtTime(Math.max(-.8, Math.min(.8, (x * Math.cos(yaw) - z * Math.sin(yaw)) / Math.max(4, Math.hypot(x, z)))), t, .2); },
    stop() { all.gain.setTargetAtTime(0, ctx.currentTime, .15); for (const s of ends) s.stop(ctx.currentTime + 1); setTimeout(() => { all.disconnect(); }, 1200); },
  };
}
