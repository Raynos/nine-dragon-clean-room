// What one hears in the Foundry: the roar at the tap while it pours, iron that ticks as it cools, the drop hammer, and a smith's hammer in each forge, every
// one with a note of its own. All of it is made here, out of noise and a few tones, and quiet enough for a voice to lie over it.
import { dice } from '../../look/stand/street';
import { BLOW, clock, heat, pour, since } from './beat';
import { CHANNEL, DEEP, FLOOR, FURNACE, HAMMER, SHOPS, spot } from './where';

type V = { readonly x: number; readonly y: number; readonly z: number };
const place = (s: number, q: number, up: number): V => { const [x, y, z] = spot(s, q, up); return { x, y, z }; };
const MOUTH = place(FURNACE.s + 1.5, FURNACE.q + 1, 1), DROP = place(HAMMER.s, HAMMER.q, .9), COOLS = place((CHANNEL.from + CHANNEL.to) / 2, CHANNEL.q, .3);
/** the forges, and the note of each one's anvil (Hz): no two alike */
export const ANVILS = SHOPS.filter((o) => o.kind === 'forge').map((o, i) => { const a = o.turn * Math.PI / 180; return { at: { x: o.x + Math.sin(a) * (DEEP / 2 - 1), y: FLOOR + .9, z: o.z + Math.cos(a) * (DEEP / 2 - 1) } as V, note: [1040, 1230, 880, 1460, 960][i % 5]! * (i > 4 ? 1.07 : 1) }; });
const LOUD = { roar: .11, anvil: .035, drop: .16, tick: .02 } as const;
/** how much of a sound is left so far away (`half`: m at which it is half as loud) */
export const left = (at: V, ear: V, half: number): number => 1 / (1 + ((at.x - ear.x) ** 2 + (at.y - ear.y) ** 2 + (at.z - ear.z) ** 2) / half ** 2);

export interface Bed { tick(dt: number, eye: V, yaw: number): void; stop(): void }
export function bed(ctx: BaseAudioContext, to: AudioNode): Bed {
  const r = dice(11_065), secs = 3, n = Math.round(ctx.sampleRate * secs), noise = ctx.createBuffer(1, n, ctx.sampleRate), d = noise.getChannelData(0), seam = Math.round(ctx.sampleRate * .1); for (let i = 0; i < n; i++) d[i] = r() * 2 - 1;
  // (the first tenth of a second fades into what comes after the last: no click where it goes round)
  for (let i = 0; i < seam; i++) { const k = i / seam; d[n - seam + i] = d[n - seam + i]! * Math.sqrt(1 - k) + d[i]! * Math.sqrt(k); }
  const gain = (v: number, out: AudioNode): GainNode => { const g = ctx.createGain(); g.gain.value = v; g.connect(out); return g; }, all = gain(1, to), roar = gain(0, all), ends: AudioScheduledSourceNode[] = [];
  for (const [type, f, q, v, rate] of [['lowpass', 240, .6, 1.6, .5], ['bandpass', 620, .8, .5, .8], ['bandpass', 2400, .9, .12, 1.2]] as const) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(); s.buffer = noise; s.loop = true; s.loopStart = .1; s.playbackRate.value = rate; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b); b.connect(gain(v, roar)); s.start(0, r() * secs); ends.push(s); }
  const panned = (at: V, eye: V, yaw: number): StereoPannerNode => { const p = ctx.createStereoPanner(), x = at.x - eye.x, z = at.z - eye.z; p.pan.value = Math.max(-.8, Math.min(.8, (x * Math.cos(yaw) - z * Math.sin(yaw)) / Math.max(4, Math.hypot(x, z)))); p.connect(all); return p; };
  /** a blow: tones that die away, each with its share and its length, and a short knock of noise under them */
  const blow = (v: number, out: StereoPannerNode, tones: readonly (readonly [f: number, share: number, long: number])[], knock: readonly [f: number, share: number, long: number]): void => {
    const t = ctx.currentTime, longest = Math.max(knock[2], ...tones.map((q) => q[2])), falls = (g: GainNode, k: number, long: number): void => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * k, t + .003); g.gain.exponentialRampToValueAtTime(1e-4, t + long); };
    for (const [f, k, long] of tones) { const o = ctx.createOscillator(), g = gain(0, out); o.frequency.value = f; o.connect(g); falls(g, k, long); o.start(t); o.stop(t + long + .02); if (long === longest) o.onended = () => { out.disconnect(); }; }
    const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = gain(0, out); s.buffer = noise; b.type = 'lowpass'; b.frequency.value = knock[0]; s.connect(b); b.connect(g); falls(g, knock[1], knock[2]); s.start(t, r() * (secs - 1), knock[2] + .02); if (knock[2] === longest) s.onended = () => { out.disconnect(); };
  };
  const smiths = ANVILS.map((a, i) => ({ ...a, left: 3 + i, wait: .6 + i * 1.1 })); let was = clock() % BLOW.every, tick = 1;
  return {
    tick(dt, eye, yaw) {
      roar.gain.setTargetAtTime(since() < pour().runs ? LOUD.roar * left(MOUTH, eye, 9) : 0, ctx.currentTime, .5);
      const now = clock() % BLOW.every; if (now < was) { const v = LOUD.drop * left(DROP, eye, 9); if (v > .002) blow(v, panned(DROP, eye, yaw), [[58, 1.6, .5], [131, .5, .35], [412, .16, .6]], [700, 1.2, .14]); } was = now;
      for (const a of smiths) { a.wait -= dt; if (a.wait > 0) continue; const v = LOUD.anvil * left(a.at, eye, 7) * (.7 + .5 * r()); if (v > .001) blow(v, panned(a.at, eye, yaw), [[a.note, 1, .5], [a.note * 2.76, .5, .3], [a.note * 5.4, .2, .12]], [3200, .7, .03]); a.left--; if (a.left > 0) a.wait = .52 + r() * .06; else { a.left = 4 + Math.floor(r() * 6); a.wait = 3 + r() * 6; } }
      // it ticks as long as it is warm and no longer runs, slower and slower
      const h = heat((CHANNEL.to - CHANNEL.from) / 2); tick -= dt; if (tick < 0) { tick = .12 + r() * .5 / Math.max(.1, h); const v = LOUD.tick * left(COOLS, eye, 8); if (h > .05 && h < .97 && v > .001) blow(v, panned(COOLS, eye, yaw), [[2600 + r() * 2400, 1, .04]], [6000, .4, .012]); }
    },
    stop() { all.gain.setTargetAtTime(0, ctx.currentTime, .15); for (const s of ends) s.stop(ctx.currentTime + 1); setTimeout(() => { all.disconnect(); }, 1200); },
  };
}
