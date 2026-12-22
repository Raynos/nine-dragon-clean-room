// Plain made sounds for scenes in grey, so that a mark can be heard as well as seen. Noise and a few tones, nothing recorded:
// the real ones come with the sound row. The page plays them live, and a film renders the same ones offline.
type Out = AudioNode;
let hiss: AudioBuffer | null = null, of: BaseAudioContext | null = null;
function noise(c: BaseAudioContext): AudioBuffer {
  if (hiss && of?.sampleRate === c.sampleRate) return hiss;
  hiss = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); of = c;
  const d = hiss.getChannelData(0);
  let s = 1234567;
  for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 2147483647) * 2 - 1; }
  return hiss;
}
/** noise through a band that goes from `f0` to `f1` */
function rush(c: BaseAudioContext, out: Out, t: number, dur: number, f0: number, f1: number, gain: number, q = 1, rise = 0.01): void {
  const n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  n.buffer = noise(c); n.loop = true; f.type = 'bandpass'; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + rise); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  n.connect(f).connect(g).connect(out); n.start(t, (t * 7) % 1.7); n.stop(t + dur + 0.02);
}
function tone(c: BaseAudioContext, out: Out, t: number, dur: number, f0: number, f1: number, gain: number, type: OscillatorType = 'sine'): void {
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02);
}
const MADE: Record<string, (c: BaseAudioContext, o: Out, t: number) => void> = {
  slip: (c, o, t) => { rush(c, o, t, 0.4, 2600, 700, 0.5, 1.5); rush(c, o, t + 0.1, 0.3, 900, 300, 0.4); },
  // everything goes quiet: a breath in, and a low note that sinks
  hush: (c, o, t) => { rush(c, o, t, 1.1, 300, 1500, 0.16, 0.8, 0.7); tone(c, o, t, 1.6, 82, 38, 0.5); },
  snatch: (c, o, t) => { rush(c, o, t, 0.12, 1800, 700, 0.6); tone(c, o, t + 0.02, 0.07, 190, 90, 0.5); },
  robe: (c, o, t) => { rush(c, o, t, 0.75, 380, 1300, 0.7, 0.9, 0.45); rush(c, o, t + 0.2, 0.5, 900, 2100, 0.25, 2, 0.35); },
  land: (c, o, t) => { tone(c, o, t, 0.5, 95, 30, 1.3); rush(c, o, t, 0.16, 500, 120, 1.1); tone(c, o, t, 0.9, 212, 205, 0.12, 'triangle'); },
  grab: (c, o, t) => { rush(c, o, t, 0.1, 1200, 450, 0.8); },
  creak: (c, o, t) => { tone(c, o, t, 0.9, 74, 118, 0.12, 'sawtooth'); tone(c, o, t + 0.3, 0.8, 152, 96, 0.06, 'sawtooth'); },
  roll: (c, o, t) => { for (let i = 0; i < 9; i++) rush(c, o, t + i * 0.115, 0.1, 620 + 60 * (i % 3), 420, 0.22, 3); },
  stop: (c, o, t) => { tone(c, o, t, 0.18, 330, 240, 0.5, 'triangle'); rush(c, o, t, 0.06, 1500, 600, 0.5); },
  heels: (c, o, t) => { rush(c, o, t, 0.09, 420, 160, 0.7); rush(c, o, t + 0.11, 0.09, 460, 170, 0.6); },
  helmet: (c, o, t) => { rush(c, o, t, 0.07, 1500, 900, 0.5, 3); tone(c, o, t + 0.05, 0.1, 700, 560, 0.16, 'triangle'); },
  step: (c, o, t) => { rush(c, o, t, 0.1, 360, 150, 0.45); },
  line: (c, o, t) => { rush(c, o, t, 0.6, 700, 3200, 0.5, 5, 0.1); tone(c, o, t, 0.6, 140, 420, 0.1, 'sawtooth'); },
  draw: (c, o, t) => { rush(c, o, t, 0.28, 2200, 5200, 0.35, 6, 0.18); },
  swing: (c, o, t) => { rush(c, o, t, 0.24, 700, 2600, 0.8, 1.4, 0.12); },
  clash: (c, o, t) => { for (const [f, g] of [[1870, 0.3], [2930, 0.22], [4210, 0.14], [610, 0.2]] as const) tone(c, o, t, 0.7, f, f * 0.995, g, 'triangle'); rush(c, o, t, 0.1, 3200, 900, 1); tone(c, o, t, 0.25, 120, 45, 0.9); },
  // (the game turns its wind down and up for these three: src/audio. Here the bed goes on)
  'm1/defeat.place': () => {}, 'm1/defeat.come-back': () => {}, silence: () => {}, 'wind-back': (c, o, t) => { rush(c, o, t, 0.5, 260, 520, 0.2, 0.8, 0.3); }, 'wind-drops': (c, o, t) => { rush(c, o, t, 0.9, 700, 180, 0.3, 0.8); },
  reel: (c, o, t) => { tone(c, o, t, 1.5, 1900, 620, 0.12, 'sawtooth'); rush(c, o, t, 1.5, 3800, 1300, 0.45, 5, 0.06); },
  'sign-fall': (c, o, t) => { tone(c, o, t, 0.8, 130, 36, 0.9); rush(c, o, t, 0.5, 900, 200, 0.8); for (let i = 0; i < 16; i++) tone(c, o, t + 0.2 + i * 0.055 + (i % 3) * 0.02, 0.22, 2600 + (i * 977) % 3100, 2500 + (i * 977) % 3000, 0.07, 'triangle'); },
};
export const SOUNDS: readonly string[] = Object.keys(MADE);
export function sound(c: BaseAudioContext, out: Out, id: string, t: number, gain = 1): void {
  const make = MADE[id];
  if (!make) throw new Error(`nobody has made the sound "${id}"`);
  const g = c.createGain(); g.gain.value = gain; g.connect(out);
  make(c, g, t);
}
/** wind over the roof and drums far below, for `dur` seconds; the two loudnesses to turn */
export function bed(c: BaseAudioContext, out: Out, t: number, dur: number): { wind: AudioParam; drums: AudioParam } {
  const n = c.createBufferSource(), f = c.createBiquadFilter(), w = c.createGain(), d = c.createGain();
  n.buffer = noise(c); n.loop = true; f.type = 'lowpass'; f.frequency.value = 420; w.gain.value = 0.1; d.gain.value = 0.5;
  n.connect(f).connect(w).connect(out); d.connect(out); n.start(t); n.stop(t + dur);
  for (let i = 0; i * 0.5 < dur; i++) if (i % 4 !== 3) tone(c, d, t + i * 0.5, 0.35, i % 4 ? 92 : 70, 46, i % 4 ? 0.35 : 0.6);
  return { wind: w.gain, drums: d.gain };
}
