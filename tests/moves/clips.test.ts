// The lessons' own clips on the hero's body, by the same measures as the sword's (tests/hero/clips.test.ts): the blade is on
// the man at the hit, nothing goes through the floor, a planted foot stays, no joint jumps.
import { describe, expect, it } from 'vitest';
import { WEAPONS, type Move } from '../../src/combat/data';
import { BLOWS, phaseOf, type Blow } from '../../src/hero/anim/blows';
import { M } from '../../src/metrics';
import { CHANGE } from '../../src/moves/arts/change';
import { CHARGE, DRAW } from '../../src/moves/arts/draw';
import { FALSE_CUT } from '../../src/moves/arts/false-cut';
import { INCH } from '../../src/moves/arts/inch';
import { WRAP } from '../../src/moves/arts/wrap';
import { CLIPS } from '../../src/moves/clips';
import { HEAVY, RAISED, register } from '../../src/moves/page/body';
import { SWORD } from '../../src/yard/bodies';
import { aimOf, jumps, lowest, offMan, Stand, type Frame } from '../hero/clip-check';

register();
const RADIUS = 0.4;
/** `gap`: from him to the middle of the man, once the lunge has brought him there; `out of`: the blow it comes out of, as far as the next may begin */
function faults(name: string, m: Move, gap: number, outOf?: Move): string[] {
  const s = new Stand().rest(0.8), from = s.frames.length - 3, out: string[] = [];
  if (outOf) for (let t = M.tick; t < outOf.next; t += M.tick) { s.st.clip = { name: outOf.id as never, u: phaseOf(t, outOf.wind, outOf.active, outOf.end) }; s.tick(); }
  let hit: Frame | null = null;
  for (let i = 1; i * M.tick < m.end + 1e-6; i++) {
    const t = i * M.tick;
    s.st.clip = { name: name as never, u: phaseOf(t, m.wind, m.active, m.end) };
    const f = s.tick();
    if (!hit && t >= m.wind - 1e-6) hit = f;
  }
  s.st.clip = null;
  for (let i = 0; i < 60; i++) s.tick();
  const own = s.frames.slice(from), off = offMan(hit!, gap), aim = Math.abs(aimOf(hit!)), low = lowest(own), sole = Math.min(...own.map((f) => f.sole)), slide = Math.max(...own.map((f) => f.slide));
  if (off > RADIUS + 0.25) out.push(`the blade is ${off.toFixed(2)} m from the man at the hit`);
  if (aim > 20) out.push(`the point is ${aim.toFixed(0)} degrees off him at the hit`);
  if (low < 0) out.push(`the blade is ${(-low).toFixed(2)} m under the floor`);
  if (sole < -0.02) out.push(`a sole is ${(-sole * 100).toFixed(1)} cm under the floor`);
  if (slide > 0.03) out.push(`a planted foot slides ${(slide * 100).toFixed(1)} cm`);
  for (const j of jumps(own)) out.push(`the ${j.joint} jumps ${j.m.toFixed(2)} m`);
  return out;
}
describe('the clips of the lessons', () => {
  it.each([['inch', INCH, 1.9], ['wrap', WRAP, 1.5], ['false', FALSE_CUT, 1.5], ['false', CHANGE, 1.5, WEAPONS.jian.lights[0]]] as [string, Move, number, Move?][])('%s passes', (name, m, gap, outOf) => { expect(faults(name, m, gap, outOf)).toEqual([]); });
  it('the Draw goes on from the raised blade, and does not begin again', () => {
    /** how much further from where it lands the point goes, once he lets go, than it was in his raised hand (m) */
    const back = (from: number) => {
      const s = new Stand().rest(0.8), name = SWORD[HEAVY.id], way: Frame['tip'][] = [];
      for (let t = 0; t < CHARGE.full + 0.3; t += M.tick) { s.st.clip = { name, u: Math.min(RAISED, phaseOf(t, HEAVY.wind, HEAVY.active, HEAVY.end)) }; way[0] = s.tick().tip; }
      for (let i = 1; i * M.tick < DRAW.wind + M.tick; i++) { const u = phaseOf(i * M.tick, DRAW.wind, DRAW.active, DRAW.end); s.st.clip = { name, u: u < 1 ? from + (1 - from) * u : u }; way.push(s.tick().tip); }
      const far = way.map((p) => p.distanceTo(way.at(-1)!));
      return Math.max(...far) - far[0];
    };
    expect(back(RAISED)).toBeLessThan(0.12);
    expect(back(0)).toBeGreaterThan(back(RAISED) + 0.1); // (from the beginning of its wind-up, as it was, his blade went back first)
  });
  it('a point that goes past him is caught', () => {
    const good = CLIPS.inch as Blow, turned: Blow = { ...good, keys: good.keys.map((k) => ({ ...k, hand: [k.hand[0] + 70, k.hand[1], k.hand[2]] as never, blade: [k.blade[0] + 70, k.blade[1]] as never })) };
    Object.assign(BLOWS, { turned });
    expect(faults('turned', INCH, 1.9).join('; ')).toMatch(/degrees off him at the hit/);
  });
});
