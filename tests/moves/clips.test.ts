// The lessons' own clips on the hero's body, by the same measures as the sword's (tests/hero/clips.test.ts): the blade is on
// the man at the hit, nothing goes through the floor, a planted foot stays, no joint jumps.
import { describe, expect, it } from 'vitest';
import type { Move } from '../../src/combat/data';
import { BLOWS, phaseOf, type Blow } from '../../src/hero/anim/blows';
import { M } from '../../src/metrics';
import { FALSE_CUT } from '../../src/moves/arts/false-cut';
import { INCH } from '../../src/moves/arts/inch';
import { WRAP } from '../../src/moves/arts/wrap';
import { CLIPS } from '../../src/moves/clips';
import { register } from '../../src/moves/page/body';
import { aimOf, jumps, lowest, offMan, Stand, type Frame } from '../hero/clip-check';

register();
const RADIUS = 0.4;
/** `gap`: from him to the middle of the man, once the lunge has brought him there */
function faults(name: string, m: Move, gap: number): string[] {
  const s = new Stand().rest(0.8), from = s.frames.length - 3, out: string[] = [];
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
  it.each([['inch', INCH, 1.9], ['wrap', WRAP, 1.5], ['false', FALSE_CUT, 1.5]] as const)('%s passes', (name, m, gap) => { expect(faults(name, m, gap)).toEqual([]); });
  it('a point that goes past him is caught', () => {
    const good = CLIPS.inch as Blow, turned: Blow = { ...good, keys: good.keys.map((k) => ({ ...k, hand: [k.hand[0] + 70, k.hand[1], k.hand[2]] as never, blade: [k.blade[0] + 70, k.blade[1]] as never })) };
    Object.assign(BLOWS, { turned });
    expect(faults('turned', INCH, 1.9).join('; ')).toMatch(/degrees off him at the hit/);
  });
});
