// What one hears at the tap: somebody beats on a tin, the water, and the moment when two hundred tins agree. Made here and nowhere else in the game, so that
// it is known again: a tin has a short clear note with two higher ones beside it that do not quite fit.
export interface Tins {
  /** `far` in metres, for all of them. `note`: 0 is the lowest of the row */ tin(note: number, loud: number, far: number, late?: number): void;
  /** two knocks and a third, as one calls people to the water */ beats(far: number): void;
  /** can after can is set down, each a little higher, until they stand in one chord */ run(far: number): void;
  /** the stream into a can: how strong, 0 to 1 */ water(k: number, far: number): void; stop(): void;
}
/** five steps, up and up: whichever of them sound together, they fit */
const ROW = [0, 2, 4, 7, 9] as const, LOW = 392, REACH = 26;
export const pitch = (note: number): number => LOW * 2 ** ((ROW[note % 5]! + 12 * Math.floor(note / 5)) / 12);
/** a voice across the street is a third as loud, and at 60 m one hears it only if nothing else is to be heard */
export const loudAt = (far: number): number => 1 / (1 + (Math.max(0, far - 3) / (REACH / 3)) ** 1.6);
/** the run: when each of the cans is set down (s), slowly at first, as if they had to think about it */
export const RUN = Array.from({ length: 15 }, (_, i) => ({ at: 2.7 * (i / 14) ** 0.72, note: Math.min(12, i) }));

export function tins(ctx: AudioContext, to: AudioNode): Tins {
  const out = ctx.createGain(); out.connect(to); const len = ctx.sampleRate, hiss = ctx.createBuffer(1, len, ctx.sampleRate), d = hiss.getChannelData(0); let was = 0; for (let i = 0; i < len; i++) { was = was * 0.35 + (Math.random() * 2 - 1) * 0.65; d[i] = was; }
  const flow = ctx.createBufferSource(), body = ctx.createBiquadFilter(), stream = ctx.createGain(); flow.buffer = hiss; flow.loop = true; body.type = 'bandpass'; body.frequency.value = 1150; body.Q.value = 0.7; stream.gain.value = 0; flow.connect(body); body.connect(stream); stream.connect(out); flow.start(); let on = 0;
  const tin = (note: number, loud: number, far: number, late = 0, rings = 0.42): void => {
    const t = ctx.currentTime + 0.01 + late, f = pitch(note), all = loud * loudAt(far); if (all < 0.002) return;
    for (const [times, much, long] of [[1, 0.5, 1], [2.71, 0.2, 0.5], [5.18, 0.08, 0.22]] as const) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = times === 1 ? 'triangle' : 'sine'; o.frequency.value = f * times; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(all * much, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + rings * long); o.connect(g); g.connect(out); o.start(t); o.stop(t + rings * long + 0.02); }
    // (the floor under it)
    const n = ctx.createBufferSource(), low = ctx.createBiquadFilter(), g = ctx.createGain(); n.buffer = hiss; low.type = 'lowpass'; low.frequency.value = 420; g.gain.setValueAtTime(all * 0.7, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06); n.connect(low); low.connect(g); g.connect(out); n.start(t, Math.random() * 0.8, 0.08);
  };
  return {
    tin, beats(far) { tin(3, 0.16, far, 0, 0.16); tin(3, 0.13, far, 0.24, 0.16); tin(5, 0.19, far, 0.62, 0.24); },
    run(far) { for (const [i, { at, note }] of RUN.entries()) tin(note, 0.1 + 0.006 * i, far, at, 0.5 + i * 0.04); for (const [i, note] of [0, 3, 5, 9, 12].entries()) tin(note, 0.17, far, 3.05 + i * 0.035, 2.6); },
    water(k, far) { const want = k * 0.085 * loudAt(far); if (Math.abs(want - on) < 0.001) return; on = want; stream.gain.setTargetAtTime(want, ctx.currentTime, 0.12); },
    stop() { try { flow.stop(); } catch { /* (it had ended) */ } out.disconnect(); },
  };
}
