// The dam's siren: half an hour of the city's day before the river turns it goes up and comes down again, twice if the water comes, once if it goes. It stands far off
// at the dam, so it is no louder on the quay's northern end than a voice across the street, and nowhere is it all round him.
import type { Vec } from '../../core/hook';

/** where it hangs: over the river, at the dam */
const AT = { x: -46, z: -200 } as const, LOUD = 0.11, /** s of one going up and down */ CALL = 6.5;
export interface Siren { calls(times: number, him: Vec): void; stop(): void }
export function siren(ctx: AudioContext, to: AudioNode): Siren {
  const out = ctx.createGain(), dull = ctx.createBiquadFilter(); dull.type = 'lowpass'; dull.frequency.value = 780; dull.connect(out); out.connect(to); let on: OscillatorNode[] = [];
  const quiet = (): void => { for (const o of on) { try { o.stop(); } catch { /* (it had ended by itself) */ } o.disconnect(); } on = []; };
  return {
    calls(times, him) {
      quiet(); const t0 = ctx.currentTime + 0.05, far = Math.hypot(him.x - AT.x, him.z - AT.z), loud = LOUD * Math.min(1, 70 / Math.max(20, far)), v = out.gain; v.cancelScheduledValues(t0); v.setValueAtTime(0.0001, t0);
      for (const [low, high] of [[174, 392], [176, 396]] as const) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.connect(dull); const f = o.frequency; f.setValueAtTime(low, t0); for (let i = 0; i < times; i++) { const t = t0 + i * CALL; f.exponentialRampToValueAtTime(high, t + 2.2); f.setValueAtTime(high, t + 3.6); f.exponentialRampToValueAtTime(low, t + CALL); } o.start(t0); o.stop(t0 + times * CALL + 0.2); on.push(o); }
      for (let i = 0; i < times; i++) { const t = t0 + i * CALL; v.linearRampToValueAtTime(loud, t + 1.6); v.setValueAtTime(loud, t + 3.8); v.linearRampToValueAtTime(loud * 0.12, t + CALL - 0.1); } v.linearRampToValueAtTime(0.0001, t0 + times * CALL + 0.15);
    },
    stop() { quiet(); out.disconnect(); dull.disconnect(); },
  };
}
/** the siren's hours, heard once each: gives how often it calls at the moment it begins, and 0 otherwise */
export class Heard { private was: 'up' | 'down' | null = null; private first = true; next(now: 'up' | 'down' | null): number { const begins = now !== null && now !== this.was && !this.first; this.was = now; this.first = false; return begins ? (now === 'up' ? 2 : 1) : 0; } }
