// What a voice comes through: a station's speaker, a helmet, a mask. The recordings are clean; this is done as they play.
import type { Through } from './voices/lines';

interface Def {
  /** the band it lets by, Hz */
  hp: number; lp: number;
  /** what it rings at: Hz, width, dB */
  peaks: readonly (readonly [number, number, number])[];
  /** how hard it overdrives, 0 for not at all */
  drive: number;
  /** a small closed space: the voice again after this long (s), this strong */
  box?: readonly [number, number];
  /** a hall: each is [seconds, how much comes back each time, how loud]. It goes on after the voice has stopped. */
  hall?: readonly (readonly [number, number, number])[];
  /** brings it to the loudness of the clean voice */
  gain: number;
}
export const THROUGH: Readonly<Record<Through, Def>> = {
  // a horn on a pole, thin and hard, and the next two horns down the platform a moment later
  speaker: { hp: 480, lp: 3100, peaks: [[1150, 1.6, 5], [2300, 2.2, 6]], drive: 2.2, hall: [[0.17, 0.38, 0.42], [0.29, 0.3, 0.3]], gain: 0.28 },
  // her own loudspeaker a hand from her mouth, and the shell round her head
  helmet: { hp: 260, lp: 4300, peaks: [[820, 1.4, 6], [2700, 2, 5]], drive: 1.4, box: [0.0041, 0.45], gain: 0.3 },
  // wood or lacquer in front of the mouth: the edges of the words are gone, the chest stays
  mask: { hp: 90, lp: 1500, peaks: [[430, 1.1, 4], [1050, 1.4, 3]], drive: 0, box: [0.0017, 0.3], gain: 0.78 },
};
/** seconds its hall still sounds after the voice has stopped */
export const tailOf = (t: Through | undefined): number => (t && THROUGH[t].hall ? 1.8 : 0);

export interface Pipe { in: AudioNode; out: AudioNode; /** feed this from where the voice's own level is set; goes where the voice goes */ hall: { in: AudioNode; out: GainNode } | null; nodes: AudioNode[] }

let curves: Map<number, Float32Array<ArrayBuffer>> | null = null;
function curve(drive: number): Float32Array<ArrayBuffer> {
  curves ??= new Map();
  let c = curves.get(drive);
  if (!c) { c = new Float32Array(513); for (let i = 0; i < 513; i++) { const x = i / 256 - 1; c[i] = Math.tanh(x * (1 + drive * 3)) / Math.tanh(1 + drive * 3); } curves.set(drive, c); }
  return c;
}

export function pipe(ctx: BaseAudioContext, id: Through): Pipe {
  const d = THROUGH[id], nodes: AudioNode[] = [];
  const keep = <T extends AudioNode>(n: T): T => { nodes.push(n); return n; };
  const filter = (type: BiquadFilterType, f: number, q: number, db = 0) => { const n = keep(ctx.createBiquadFilter()); n.type = type; n.frequency.value = f; n.Q.value = q; n.gain.value = db; return n; };
  const gain = (v: number) => { const n = keep(ctx.createGain()); n.gain.value = v; return n; };
  const first = filter('highpass', d.hp, 0.7);
  let last: AudioNode = first;
  const then = (n: AudioNode) => { last.connect(n); last = n; };
  for (const [f, q, db] of d.peaks) then(filter('peaking', f, q, db));
  if (d.box) { const t = keep(ctx.createDelay(0.05)), g = gain(d.box[1]), sum = gain(1); t.delayTime.value = d.box[0]; last.connect(t); t.connect(g); g.connect(sum); then(sum); }
  if (d.drive) { const s = keep(ctx.createWaveShaper()); s.curve = curve(d.drive); then(s); }
  // (twice: a speaker has an end, and the overdrive's fizz must not come out of it)
  then(filter('lowpass', d.lp, 0.8)); then(filter('lowpass', d.lp * 1.1, 0.6));
  then(gain(d.gain));
  let hall: Pipe['hall'] = null;
  if (d.hall) {
    const into = gain(1), out = gain(1), soft = filter('lowpass', 1900, 0.5);
    soft.connect(out);
    for (const [t, back, loud] of d.hall) {
      const w = keep(ctx.createDelay(0.5)), b = gain(back), g = gain(loud);
      w.delayTime.value = t;
      into.connect(w); w.connect(b); b.connect(w); w.connect(g); g.connect(soft);
    }
    hall = { in: into, out };
  }
  return { in: first, out: last, hall, nodes };
}
