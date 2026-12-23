// What one hears in the first garden: the city's hum from below, which dies away as he steps on to the grass, the water in its channel, and shears. All of it is made here,
// out of noise and a few tones, and it is as quiet as a bed may be: a voice lies far over it.
import { dice } from '../../look/stand/street';
import { LAWNS, RILL, TOP, Y, type Rect } from './where';

type V = { readonly x: number; readonly y: number; readonly z: number };
const away = (r: Rect, x: number, z: number): number => Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.z0 - z, 0, z - r.z1));
/** the last lawn, seen from above: its middle and half its width; the footbridge leads to it from the south (last.ts) */
const LAST = { x: 235.1, z: -45, half: 17.5 } as const;
/** How much of the city's hum is heard where he stands: none on the grass, a little on the stones between, all of it on the red bridge. On the footbridge it dies away with
 *  every step, and round the still pool there is none. Elsewhere above or below the garden, all */
export function hum(p: V): number { if (Math.abs(p.y - TOP) < 3) return Math.min(1, Math.max(0, Math.hypot(p.x - LAST.x, p.z - LAST.z) - LAST.half) / 45); if (Math.abs(p.y - Y) > 3) return 1; const d = Math.min(...LAWNS.map((l) => away(l, p.x, p.z))); return d === 0 ? 0 : Math.min(1, .3 + d * .14); }
/** the water, by how far off the channel is: loudest at its spout */
export function water(p: V): number { const d = Math.hypot(Math.max(RILL.x0 - p.x, 0, p.x - RILL.x1), p.y - Y, p.z - RILL.z), spout = Math.hypot(p.x - RILL.x1 - .35, p.y - Y, p.z - RILL.z); return Math.min(1, .45 / (1 + (d / 3) ** 2) + .75 / (1 + (spout / 3) ** 2)); }
/** the two who cut: at the hedge and at the smallest pine (people.ts). Each cuts a few times, then looks at it */
export const SHEARS: readonly V[] = [{ x: 225.4, y: Y + 1, z: -136.6 }, { x: 219.2, y: Y + 1.6, z: -138.3 }];
const LOUD = { hum: .05, water: .03, shears: .05 } as const, FADES = .45;

export interface Bed { tick(dt: number, at: V, eye: V, yaw: number, /** the spout runs */ runs?: boolean): void; stop(): void }
export function bed(ctx: BaseAudioContext, to: AudioNode): Bed {
  const r = dice(20_412), all = ctx.createGain(), secs = 4, n = Math.round(ctx.sampleRate * secs), noise = ctx.createBuffer(1, n, ctx.sampleRate), d = noise.getChannelData(0), ends: AudioScheduledSourceNode[] = []; all.connect(to);
  for (let i = 0; i < n; i++) d[i] = r() * 2 - 1;
  // (the first tenth of a second fades into what comes after the last: no click where it goes round)
  const seam = Math.round(ctx.sampleRate * .1); for (let i = 0; i < seam; i++) { const k = i / seam; d[n - seam + i] = d[n - seam + i]! * Math.sqrt(1 - k) + d[i]! * Math.sqrt(k); }
  const gain = (v: number, out: AudioNode): GainNode => { const g = ctx.createGain(); g.gain.value = v; g.connect(out); return g; };
  const hiss = (type: BiquadFilterType, f: number, q: number, v: number, out: AudioNode, rate = 1): void => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(); s.buffer = noise; s.loop = true; s.loopStart = .1; s.playbackRate.value = rate; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b); b.connect(gain(v, out)); s.start(0, r() * secs); ends.push(s); };
  const tone = (f: number, v: number, out: AudioNode): void => { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.connect(gain(v, out)); o.start(); ends.push(o); };
  const city = gain(0, all), rill = gain(0, all), pan = ctx.createStereoPanner(); pan.connect(rill);
  hiss('lowpass', 190, .5, 2.2, city, .5); hiss('bandpass', 430, .7, .35, city, .7); tone(100, .22, city); tone(150.6, .1, city); tone(49.8, .3, city);
  hiss('bandpass', 1450, 1.6, .8, pan); hiss('bandpass', 2900, 2.4, .5, pan, 1.3); hiss('bandpass', 720, 3, .6, pan, .8);
  const side = (at: V, eye: V, yaw: number): number => { const x = at.x - eye.x, z = at.z - eye.z; return Math.max(-.8, Math.min(.8, (x * Math.cos(yaw) - z * Math.sin(yaw)) / Math.max(4, Math.hypot(x, z)))); };
  /** two blades: a scrape as they close, and a small clack */
  const snip = (at: V, eye: V, yaw: number): void => {
    const far = Math.hypot(at.x - eye.x, at.y - eye.y, at.z - eye.z), v = LOUD.shears / (1 + (far / 5) ** 2); if (v < .001) return; const t = ctx.currentTime, p = ctx.createStereoPanner(); p.pan.value = side(at, eye, yaw); p.connect(all);
    for (const [at0, long, f, k] of [[0, .09, 4200, .5], [.085, .035, 2600, 1]] as const) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = gain(0, p); s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f * (.92 + .16 * r()); b.Q.value = 3; s.connect(b); b.connect(g); g.gain.setValueAtTime(0, t + at0); g.gain.linearRampToValueAtTime(v * k * 3, t + at0 + .006); g.gain.exponentialRampToValueAtTime(1e-4, t + at0 + long); s.start(t + at0, r() * (secs - 1), long + .02); if (k === 1) s.onended = () => { p.disconnect(); }; }
  };
  const cuts = SHEARS.map((at, i) => ({ at, left: 4 + i * 2, wait: 1 + i * 1.7 }));
  return {
    tick(dt, at, eye, yaw, runs = true) {
      const t = ctx.currentTime; city.gain.setTargetAtTime(LOUD.hum * hum(at), t, FADES); rill.gain.setTargetAtTime(runs ? LOUD.water * water(at) : 0, t, .3); pan.pan.setTargetAtTime(side({ x: Math.max(RILL.x0, Math.min(RILL.x1, eye.x)), y: Y, z: RILL.z }, eye, yaw), t, .2);
      for (const c of cuts) { c.wait -= dt; if (c.wait > 0) continue; snip(c.at, eye, yaw); c.left--; if (c.left > 0) c.wait = .42 + r() * .3; else { c.left = 3 + Math.floor(r() * 5); c.wait = 3 + r() * 5; } }
    },
    stop() { all.gain.setTargetAtTime(0, ctx.currentTime, .15); for (const s of ends) s.stop(ctx.currentTime + 1); setTimeout(() => { all.disconnect(); }, 1200); },
  };
}
