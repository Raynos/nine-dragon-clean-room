// The way out of the First Station (M13, falls.ts), with every beat's real code: whoever plays walks into the water, climbs by hook and draws the bolt; whoever
// falls begins again at his last ledge; and nine guards stand at the shaft's head, of whom a few come at a time. How it looks, this doesn't say.
import { beforeAll, describe, expect, it } from 'vitest';
import type { Beat, Cue, Playing } from '../../pages/one/types';
import { Bot, type Hand } from '../../src/combat/bot';
import { M } from '../../src/metrics';
import { mission } from '../../src/one/m13';
import { LEDGES, NINE, type Nine, WATER } from '../../src/one/m13/falls';
import { type Bare, open } from './m12-bare';
import { climber, round, walk } from './m13-player';

let g: Bare; beforeAll(async () => { g = await open(mission, 'falls', 13); });
const NOBODY = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };
const begin = async (id: string, fresh = true, tries = 0): Promise<Playing> => (mission.starts[id as never] as Beat)({ game: g, place: g, fresh, tries } as unknown as Cue);
/** plays one beat; `think` presses his buttons */
function play(p: Playing, most: number, think: (t: number) => void): { how: string; t: number } {
  const { hand, hero } = g; for (let t = 0; t < most; t += M.tick) {
    hand.now += M.tick; hand.move.x = hand.move.y = 0; const free = (p.hands ?? 'all') !== 'none'; if (free) think(t);
    g.fight.tick(free ? hand : (NOBODY as never), g.cam as never); const how = p.tick(M.tick); p.lens?.(M.tick); if (hero.pos.y < g.gone) throw new Error(`he fell at ${hero.pos.x.toFixed(1)}, ${hero.pos.z.toFixed(1)}`); if (how && how !== 'on') { p.stop(); return { how: String(how), t: +t.toFixed(1) }; }
  }
  const { x, y, z } = hero.pos; throw new Error(`still at ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)} after ${most} s`);
}
describe('the way out of the First Station', () => {
  it('he walks out through the water', async () => { const p = await begin('fall'); expect(play(p, 20, () => { walk(g, 0, 9); }).how).toBe('done'); expect(g.hero.pos.z).toBeGreaterThan(WATER.z); });
  it('he climbs beside it by hook and draws the bolt', async () => { const p = await begin('climb'), { how, t } = play(p, 90, climber(g, p)); console.log(`CLIMB ${t} s`); expect(how).toBe('done'); expect(g.hero.pos.y).toBeGreaterThan(WATER.top - 0.5); });
  it('whoever falls begins again at the last ledge he stood on', async () => {
    const p = await begin('climb'), go = climber(g, p), { hero, hand } = g; let high = 0, back = 0, fell = false;
    for (let t = 0; t < 60 && !back; t += M.tick) {
      hand.now += M.tick; hand.move.x = hand.move.y = 0; if (!fell && hero.grounded && hero.pos.y > LEDGES[2]!.y - 0.5) { fell = true; high = hero.pos.y; hero.teleport({ x: hero.pos.x, y: hero.pos.y, z: 8 }, 0); } else if (!fell) go(t);
      g.fight.tick(hand, g.cam as never); p.tick(M.tick); if (fell && hero.grounded && hero.pos.y > 1) back = hero.pos.y; if (fell && hero.grounded && hero.pos.y < 1) throw new Error('he fell to the foot');
    }
    p.stop(); expect(high).toBeGreaterThan(20); expect(Math.abs(back - high)).toBeLessThan(0.5);
  });
  it('nine wait at the shaft, never more than four awake, and an ordinary player can win', async () => {
    let won = 0, most = 0; const log: string[] = [];
    for (let n = 0; n < 4; n++) {
      const p = await begin('shaft', false, 0) as Playing & { nine: Nine }; expect(p.nine.men.length).toBe(9); const bot = new Bot(g.fight, undefined, `nine ${n}`, { hook: false }) as unknown as { think(): void; hand: Hand; look: { yaw: number; pitch: number } };
      let how = 'on'; for (let t = 0; t < 150 && how === 'on'; t += M.tick) { const free = p.hands !== 'none', wall = p.nine.up.length === 1 && p.nine.up[0] === p.nine.men[8] ? p.nine.up[0]! : null; if (free && wall) round(g, wall, bot.hand, t); else if (free) bot.think(); g.fight.tick(free ? bot.hand : (NOBODY as never), (wall ? g.cam : bot.look) as never); how = String(p.tick(M.tick) ?? 'on'); most = Math.max(most, p.nine.up.filter((f) => f.awake).length); if (how !== 'on') log.push(`${how} ${t.toFixed(0)}s hp ${Math.round(g.fight.fighter.hp)}`); }
      p.stop(); if (how === 'done') won++; g.fight.fighter.revive();
    }
    console.log(`NINE ${won} of 4, most awake ${most}: ${log.join('; ')}`); expect(most).toBeLessThanOrEqual(NINE.most); expect(won).toBeGreaterThan(0);
  }, 110_000);
  it('whoever stands still is not struck in the first three and a half seconds', async () => {
    for (let n = 0; n < 3; n++) { const p = await begin('shaft') as Playing & { nine: Nine }; let t = 0, struck = -1; const off = g.fight.on((e) => { if (e.type === 'hurt' && struck < 0) struck = t; }); for (; t < 12 && struck < 0; t += M.tick) { g.fight.tick(NOBODY as never, g.cam as never); p.tick(M.tick); } p.stop(); if (typeof off === 'function') (off as () => void)(); g.fight.fighter.revive(); console.log(`STRUCK after ${struck.toFixed(1)} s`); expect(struck < 0 || struck > 3.5).toBe(true); }
  });
});
