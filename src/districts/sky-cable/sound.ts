// What one hears up there, made out of noise and two low strings: the wind, which swells and falls, and the cable, which hums as fast as the cabin goes and ticks at every strand.
import { dice } from '../../look/stand/street';

export interface Bed { /** m to the cabin, how fast it goes (m/s), and whether he is in it */ tick(far: number, v: number, aboard: boolean): void; stop(): void }
export function bed(ctx: BaseAudioContext, to: AudioNode): Bed {
  const r = dice(20_777), all = ctx.createGain(), wind = ctx.createGain(), hum = ctx.createGain(), secs = 5, n = Math.round(ctx.sampleRate * secs), noise = ctx.createBuffer(1, n, ctx.sampleRate), d = noise.getChannelData(0), seam = Math.round(ctx.sampleRate * .15), ends: AudioScheduledSourceNode[] = [];
  all.gain.value = 0; wind.gain.value = .6; hum.gain.value = 0; wind.connect(all); hum.connect(all); all.connect(to);
  for (let i = 0; i < n; i++) d[i] = r() * 2 - 1;
  for (let i = 0; i < seam; i++) { const k = i / seam; d[n - seam + i] = d[n - seam + i]! * Math.sqrt(1 - k) + d[i]! * Math.sqrt(k); }
  // three winds, one over another, each with a swell of its own
  for (const [f, q, v, slow] of [[260, .7, 1, .11], [540, 1.6, .55, .17], [1150, 3, .16, .07]] as const) {
    const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), swell = ctx.createOscillator(), by = ctx.createGain(); s.buffer = noise; s.loop = true; s.loopStart = .15; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.value = v; swell.frequency.value = slow; by.gain.value = v * .55;
    swell.connect(by); by.connect(g.gain); s.connect(b); b.connect(g); g.connect(wind); s.start(0, r() * secs); swell.start(); ends.push(s, swell);
  }
  // and the cable
  const low = ctx.createOscillator(), over = ctx.createOscillator(), soft = ctx.createBiquadFilter(), strand = ctx.createOscillator(), beat = ctx.createGain(), body = ctx.createGain(); low.type = over.type = 'sawtooth'; soft.type = 'lowpass'; soft.frequency.value = 210; strand.type = 'square'; beat.gain.value = .35; body.gain.value = .65;
  strand.connect(beat); beat.connect(body.gain); low.connect(soft); over.connect(soft); soft.connect(body); body.connect(hum); for (const o of [low, over, strand]) { o.start(); ends.push(o); }
  return {
    tick(far, v, aboard) {
      const t = ctx.currentTime, near = 1 / (1 + (far / 14) ** 2), f = 38 + v * 5; all.gain.setTargetAtTime(far > 120 ? 0 : .075 * (aboard ? 1 : near), t, .5); wind.gain.setTargetAtTime(aboard ? .5 + v * .07 : .15, t, .8);
      hum.gain.setTargetAtTime(Math.min(.3, v * .05), t, .25); low.frequency.setTargetAtTime(f, t, .3); over.frequency.setTargetAtTime(f * 1.507, t, .3); strand.frequency.setTargetAtTime(.4 + v * .55, t, .3);
    },
    stop() { all.gain.setTargetAtTime(0, ctx.currentTime, .15); for (const s of ends) s.stop(ctx.currentTime + 1); setTimeout(() => { all.disconnect(); }, 1200); },
  };
}
