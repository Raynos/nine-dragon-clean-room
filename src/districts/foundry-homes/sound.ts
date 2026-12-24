// What one hears in the yard: the fire's breath in the three mouths, two hammers in time behind them, iron that hisses into the pit, and the whistle when the shift changes. All of it is made here.
import { dice } from '../../look/stand/street';
import { left } from '../foundry/sound';
import { crane } from './crane';
import { CRANE, FURNACE, PIT, Y } from './where';

type V = { readonly x: number; readonly y: number; readonly z: number };
const FIRE: V = { x: FURNACE.x + 1, y: FURNACE.y0 + 1.5, z: 132.3 }, SMITHS: readonly V[] = [{ x: -178.5, y: Y + 2, z: 128 }, { x: -178.5, y: Y + 2, z: 136 }], POURS: V = { x: PIT.x, y: Y + 1, z: PIT.z }, FILLS: V = { x: CRANE.x, y: CRANE.rim, z: CRANE.spout };
/** the whistle on the furnace's roof */ export const WHISTLE: V = { x: -180.2, y: FURNACE.y1 + 2.2, z: 134.4 };
/** s a bar of four lasts; when in it, which of the two smiths, how hard */ const BAR = 2.6, BEATS = [[0, 0, 1], [.65, 1, .7], [1.3, 0, .85], [1.95, 1, .7], [2.275, 1, .4]] as const, LOUD = { fire: .075, hiss: .06, hammer: .05, whistle: .075 } as const;
export interface Bed { /** `ladle`: the crane's clock; `whistles`: how often it has blown */ tick(dt: number, eye: V, yaw: number, ladle: number, whistles: number): void; stop(): void }
export function bed(ctx: BaseAudioContext, to: AudioNode): Bed {
  const r = dice(11_166), secs = 3, n = Math.round(ctx.sampleRate * secs), noise = ctx.createBuffer(1, n, ctx.sampleRate), d = noise.getChannelData(0), seam = Math.round(ctx.sampleRate * .1); for (let i = 0; i < n; i++) d[i] = r() * 2 - 1;
  for (let i = 0; i < seam; i++) { const k = i / seam; d[n - seam + i] = d[n - seam + i]! * Math.sqrt(1 - k) + d[i]! * Math.sqrt(k); }
  const gain = (v: number, out: AudioNode): GainNode => { const g = ctx.createGain(); g.gain.value = v; g.connect(out); return g; }, all = gain(1, to), fire = gain(0, all), hiss = gain(0, all), ends: AudioScheduledSourceNode[] = [];
  for (const [out, type, f, q, v, rate] of [[fire, 'lowpass', 210, .6, 1.6, .5], [fire, 'bandpass', 520, .8, .4, .7], [hiss, 'bandpass', 1900, .7, .7, 1], [hiss, 'highpass', 5200, .5, .25, 1.2]] as const) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(); s.buffer = noise; s.loop = true; s.loopStart = .1; s.playbackRate.value = rate; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b); b.connect(gain(v, out)); s.start(0, r() * secs); ends.push(s); }
  const panned = (at: V, eye: V, yaw: number): StereoPannerNode => { const p = ctx.createStereoPanner(), x = at.x - eye.x, z = at.z - eye.z; p.pan.value = Math.max(-.8, Math.min(.8, (x * Math.cos(yaw) - z * Math.sin(yaw)) / Math.max(4, Math.hypot(x, z)))); p.connect(all); return p; };
  const strikes = (v: number, note: number, out: AudioNode): void => {
    const t = ctx.currentTime; for (const [f, k, long] of [[note, 1, .42], [note * 2.76, .45, .25], [note * 5.4, .18, .1], [95, 1.2, .16]] as const) { const o = ctx.createOscillator(), g = gain(0, out); o.frequency.value = f; o.connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * k, t + .003); g.gain.exponentialRampToValueAtTime(1e-4, t + long); o.start(t); o.stop(t + long + .02); if (long === .42) o.onended = () => { out.disconnect(); }; }
  };
  /** steam through pipes that are not quite in tune: one long breath and a short one */
  const blows = (v: number, out: AudioNode): void => {
    const t = ctx.currentTime, g = gain(0, out), a = g.gain; a.setValueAtTime(0, t); for (const [from, long] of [[0, 1.9], [2.25, .7]] as const) { a.setTargetAtTime(v, t + from, .06); a.setTargetAtTime(0, t + from + long, .09); }
    for (const [f, k] of [[466, .5], [587, .42], [702, .34], [933, .1]] as const) { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(f * .9, t); o.frequency.setTargetAtTime(f, t, .1); o.frequency.setTargetAtTime(f * .93, t + 1.9, .15); o.frequency.setTargetAtTime(f, t + 2.25, .05); o.connect(gain(k, g)); o.start(t); o.stop(t + 3.6); }
    const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(); s.buffer = noise; s.loop = true; b.type = 'bandpass'; b.frequency.value = 2600; b.Q.value = .6; s.connect(b); b.connect(gain(.35, g)); s.start(t); s.stop(t + 3.6); s.onended = () => { out.disconnect(); };
  };
  let bar = 0, blown = -1;
  return {
    tick(dt, eye, yaw, ladle, whistles) {
      const t = ctx.currentTime, { fills, pours } = crane(ladle); fire.gain.setTargetAtTime(LOUD.fire * left(FIRE, eye, 9), t, .4); hiss.gain.setTargetAtTime(pours ? LOUD.hiss * left(POURS, eye, 7) : fills ? LOUD.hiss * .7 * left(FILLS, eye, 7) : 0, t, .15);
      const was = bar; bar = (bar + dt) % BAR; for (const [at, who, hard] of BEATS) if (bar < was ? at >= was || at < bar : at >= was && at < bar) { const v = LOUD.hammer * hard * left(SMITHS[who]!, eye, 8); if (v > .001) strikes(v, who ? 1180 : 890, panned(SMITHS[who]!, eye, yaw)); }
      if (blown < 0) blown = whistles; if (whistles !== blown) { blown = whistles; const v = LOUD.whistle * left(WHISTLE, eye, 38); if (v > .001) blows(v, panned(WHISTLE, eye, yaw)); }
    },
    stop() { all.gain.setTargetAtTime(0, ctx.currentTime, .15); for (const s of ends) s.stop(ctx.currentTime + 1); setTimeout(() => { all.disconnect(); }, 1200); },
  };
}
