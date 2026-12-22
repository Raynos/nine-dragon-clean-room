// How it feels to stand on a cable car that the page keeps still: a slow sway, the jerk when the line stops or starts, and the dip
// when somebody lands on it. For the picture only: the page puts it on the lens and the bodies, and what is solid stays level.
import { N } from '../move/numbers';

export interface Feel { roll: number; pitch: number; lift: number }
export interface CableFeel { (dt: number, drift: { speed: number; to: number }): Feel; /** the line stops or starts: 1 is the full stop from 4 m/s */ jerk(k?: number): void; /** somebody came down on it: degrees, and to which side (-1 or 1) */ dip(deg?: number, side?: number): void }

const RAD = Math.PI / 180;
export function cableFeel(): CableFeel {
  const out: Feel = { roll: 0, pitch: 0, lift: 0 }, swing = { a: 0, v: 0 }, tilt = { a: 0, v: 0 }, sink = { a: 0, v: 0 }; let t = 0, went = 0, to: number | null = null;
  // a weight on a spring: how often it swings in a second, and how soon that dies away
  const spring = (s: { a: number; v: number }, hz: number, dies: number, dt: number): void => { const w = hz * Math.PI * 2, n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; for (let i = 0; i < n; i++) { s.v += (-w * w * s.a - 2 * dies * w * s.v) * h; s.a += s.v * h; } };
  const feel = ((dt: number, drift: { speed: number; to: number }): Feel => {
    // a brake that is thrown is a blow; a line that starts pulls more softly
    if (to !== null && drift.to !== to && Math.abs(drift.to - to) > 0.5) feel.jerk((to - drift.to) / 4 * (drift.to > to ? 0.5 : 1));
    to = drift.to; t += dt; went += (Math.min(1, drift.speed / 4) - went) * (1 - Math.exp(-dt * 0.7));
    spring(swing, 0.32, 0.1, dt); spring(tilt, 0.42, 0.13, dt); spring(sink, 1.5, 0.16, dt);
    const move = 0.35 + 0.65 * went, deg = Math.min(0.7, N.cableSway);
    out.roll = RAD * deg * move * (0.7 * Math.sin(t * 0.83) + 0.3 * Math.sin(t * 1.37 + 1)) + tilt.a; out.pitch = RAD * 0.22 * move * Math.sin(t * 0.61 + 2) + swing.a; out.lift = 0.018 * move * Math.sin(t * 1.9) + 0.004 * went * Math.sin(t * 23) + sink.a;
    return out;
  }) as CableFeel;
  feel.jerk = (k = 1) => { swing.v += 1.9 * RAD * 0.32 * Math.PI * 2 * k * 1.15; sink.v -= 0.32 * Math.abs(k); };
  feel.dip = (deg = 2, side = 1) => { tilt.v += deg * RAD * 0.42 * Math.PI * 2 * 1.2 * side; sink.v -= 0.75; };
  return feel;
}
