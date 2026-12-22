// The furthest he gets, whatever the timing: every run-up, both jumps, the dash and the wall, tried in all their orders.
import type { Place } from '../../src/core/place';
import { M } from '../../src/metrics';
import { N } from '../../src/move/numbers';
import { Hands } from './hands';

export interface Plan { sprint: boolean; /** metres before the wall or the edge the jump is pressed */ off: number; /** second jump, s after the first */ second: number | null; /** dash, s after the first jump */ dash: number | null }

/** runs along -z from `from`, jumps `off` before `edge`, and goes on pressing as planned until `stop` or he stands again */
export function go(h: Hands, p: Plan, edge: number, stop: () => boolean, secs = 4): boolean {
  h.stick(0, -1);
  if (p.sprint) h.pad.press('sprint');
  if (!h.run(6, () => h.hero.pos.z <= edge + p.off)) return false;
  h.pad.press('jump');
  const t0 = h.pad.now;
  let again = false, dashed = false;
  return h.run(secs, () => {
    const t = h.pad.now - t0;
    if (!again && t > 0.3) h.pad.release('jump');
    if (p.second !== null && !again && t >= p.second) { again = true; h.pad.release('jump'); h.pad.press('jump'); }
    if (again && t > p.second! + 0.15) h.pad.release('jump');
    if (p.dash !== null && !dashed && t >= p.dash) { dashed = true; h.pad.tap('dodge'); }
    return stop();
  });
}

const range = (from: number, to: number, step: number) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);

/** the highest his feet get with his hands still in reach of a wall whose face is at `face`, over every plan; and how */
export function highest(place: Place, face: number, o: { fine?: boolean; steer?: (h: Hands) => void; start?: number } = {}): { y: number; plan: Plan }[] {
  const out: { y: number; plan: Plan }[] = [];
  const offs = range(0.2, 5.6, o.fine ? 0.3 : 0.6), seconds = [null, ...range(0.2, 1.5, o.fine ? 0.05 : 0.1)], dashes = [null, 0.15, 0.4, 0.8];
  for (const sprint of [false, true]) for (const off of offs) for (const second of seconds) for (const dash of dashes) {
    const h = new Hands(place, { x: 0, y: 0, z: o.start ?? 0 });
    h.hero.umbrella = false;
    const plan = { sprint, off, second, dash };
    let y = 0, up = false;
    go(h, plan, face + M.bodyRadius, () => {
      const p = h.hero.pos;
      if (h.hero.vel.y <= 2 || h.hero.st === 'wallrun') if (p.z < face + M.bodyRadius + N.handOut) y = Math.max(y, p.y);
      o.steer?.(h);
      up ||= !h.hero.grounded;
      return up && h.hero.grounded;
    });
    out.push({ y, plan });
    h.remove();
  }
  return out.sort((a, b) => b.y - a.y);
}

export interface Far { m: number; plan: Plan | null }
/** the widest level gap he gets over from an edge at z = `edge` (the ground ends there): standing at its far side, or with his hands on it */
export function furthest(place: Place, edge: number): { jumps: Far; dash: Far; hands: Far } {
  const out = { jumps: { m: 0, plan: null as Plan | null }, dash: { m: 0, plan: null as Plan | null }, hands: { m: 0, plan: null as Plan | null } };
  for (const off of [-0.6, -0.3, 0, 0.3, 0.6]) for (const second of range(0.3, 0.95, 0.05)) for (const dash of [null, ...range(0.2, 1.4, 0.1)]) {
    const h = new Hands(place, { x: 0, y: 0, z: edge + 9 }), plan = { sprint: true, off, second, dash };
    h.hero.umbrella = false;
    let level = 0, hands = 0;
    go(h, plan, edge, () => {
      const p = h.hero.pos;
      if (p.z > edge) return false;
      // (the far side is stood on from half a step under it; his hands take a lip up to their reach)
      if (p.y >= -M.stepHeight) level = Math.max(level, edge - p.z);
      if (p.y >= -N.handReach) hands = Math.max(hands, edge - p.z + M.bodyRadius + N.handOut);
      return p.y < -4;
    });
    h.remove();
    const set = (f: Far, m: number) => { if (m > f.m) { f.m = Math.round(m * 100) / 100; f.plan = plan; } };
    if (dash === null) set(out.jumps, level); else set(out.dash, level);
    set(out.hands, hands);
  }
  return out;
}
