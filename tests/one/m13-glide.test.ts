// The way down from Uncle Shing's window (M13, valley.ts and hunt.ts), with the beats' real code: whoever plays jumps, holds the umbrella and steers. One steers
// straight for each lamp, one also turns off the line, one does nothing on a landing. How it looks, this doesn't say.
import { describe, expect, it } from 'vitest';
import type { Beat, Cue, Playing } from '../../pages/one/types';
import type { Vec } from '../../src/core/hook';
import { M } from '../../src/metrics';
import { mission } from '../../src/one/m13';
import { HUNT, Hunt, type Prey } from '../../src/one/m13/hunt';
import { FRAME, LANDS, LAST } from '../../src/one/m13/valley';
import { type Bare, open } from './m12-bare';

type Way = Playing & { hunt: Hunt; again: number; on: number; to: Vec };
const begin = async (g: Bare, id: string, fresh = true): Promise<Way> => (mission.starts[id as never] as Beat)({ game: g, place: g, fresh, tries: 0 } as unknown as Cue) as unknown as Way;
/** down to the door frame; `turns`: he steers off the line that is drawn to him */
async function down(turns: boolean): Promise<{ t: number; low: number; hits: number; misses: number; again: number; first: number; most: number }> {
  const g = await open(mission, 'valley', 13), p = await begin(g, 'glide'), { hero, hand, cam, fight } = g; let first = -1, most = 0, low = 1;
  for (let t = 0; t < 170; t += M.tick) {
    hand.now += M.tick; hand.move.x = hand.move.y = 0; const { pos } = hero, to = p.to, aim = p.hunt.aim; let yaw = Math.atan2(pos.x - to.x, pos.z - to.z); if (turns && aim && !hero.grounded) yaw += aim.at.x > pos.x ? 0.9 : -0.9; cam.yaw = yaw; hand.move.y = 1; if (hero.grounded && !hand.isHeld('sprint')) hand.press('sprint');
    const land = LANDS[p.on - 1], edge = land && p.on <= LAST && hero.grounded && pos.z < land.z - land.hz + 0.9; if (edge && !hand.isHeld('jump')) hand.press('jump'); else if (!hero.grounded && hero.st !== 'glide' && hero.vel.y < 1) { if (hand.isHeld('jump') && hand.heldFor('jump') > 0.5) hand.release('jump'); else if (!hand.isHeld('jump')) hand.press('jump'); } else if (hero.grounded && !edge && hand.isHeld('jump')) hand.release('jump');
    fight.tick(hand, cam as never); const how = p.tick(M.tick); most = Math.max(most, -hero.vel.y); low = Math.min(low, fight.fighter.hp / fight.fighter.maxHp); if (first < 0 && p.hunt.hits + p.hunt.misses) first = +t.toFixed(1);
    if (how === 'done') { p.stop(); return { t: +t.toFixed(1), low: Math.round(100 * low), hits: p.hunt.hits, misses: p.hunt.misses, again: p.again, first, most: +most.toFixed(1) }; }
  }
  const { x, y, z } = hero.pos; throw new Error(`still at ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}, ${hero.st}, on his way to landing ${p.on}, begun again ${p.again} times`);
}
const prey = (o: Partial<Prey>): Prey => ({ pos: { x: 0, y: 50, z: 0 }, vel: { x: 0, y: -3, z: -11 }, grounded: false, under: false, ...o });
/** one shot at somebody who flies: `turn` once the line is drawn */
function shotAt(turn: number, under = false): { hits: number; misses: number; t: number } {
  const h = new Hunt(), p = prey({}); let t = 0; for (; t < 30 && !h.hits && !h.misses; t += M.tick) { if (h.aim) { p.vel.x = turn; if (under) p.under = true; } h.tick(M.tick, p); p.pos.x += p.vel.x * M.tick; p.pos.y += p.vel.y * M.tick; p.pos.z += p.vel.z * M.tick; } return { hits: h.hits, misses: h.misses, t };
}

describe('the way down', () => {
  it('hits whoever flies straight on, and not who turns off the line or goes under a bridge', () => { const on = shotAt(0); expect(on.hits).toBe(1); expect(on.t).toBeGreaterThan(HUNT.calm); expect(shotAt(6).misses).toBe(1); expect(shotAt(0, true).misses).toBe(1); });
  it('a runner on foot is not caught by the light', () => { const h = new Hunt(), p = prey({ grounded: true, vel: { x: 0, y: 0, z: -6 } }); for (let t = 0; t < 12; t += M.tick) { h.tick(M.tick, p); p.pos.z -= 6 * M.tick; } expect(h.hits + h.misses).toBe(0); });
  it('he comes down over the four landings to the door frame', { timeout: 100_000 }, async () => {
    const straight = await down(false), clever = await down(true); console.log(`GLIDE straight ${JSON.stringify(straight)} turning ${JSON.stringify(clever)}`);
    expect(straight.again).toBe(0); expect(clever.hits).toBeLessThan(Math.max(1, straight.hits)); expect(straight.low).toBeLessThan(95); expect(clever.low).toBe(100);
  });
  it('ten past nine: the two of them speak, and one window lights up', async () => { const g = await open(mission, 'valley', 13), said: string[] = []; (g as { says: unknown }).says = (id: string) => { said.push(id); return () => {}; }; const p = await begin(g, 'ten-past'); let how = 'on'; for (let t = 0; t < 30 && how === 'on'; t += M.tick) how = String(p.tick(M.tick)); expect(how).toBe('done'); expect(said).toEqual(['m13/ten-past.do', 'm13/ten-past.never']); expect(Math.hypot(g.hero.pos.x - FRAME.x, g.hero.pos.z - FRAME.z)).toBeLessThan(5); });
});
