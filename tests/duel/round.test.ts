// Zhen's sweep right round comes only for whoever dashes past her left a second time. It keeps him off and reaches nobody: his own dash has carried him out of
// it by then. So it has no sign that says what to press (`does`), for there is nothing to press; if it ever reaches him, it needs one.
import { expect, it } from 'vitest';
import { DuelBot } from '../../src/duel/bots';
import { STROKES, WAYS, zhenOneHand, type OneHand } from '../../src/duel/zhen';
import { M } from '../../src/metrics';
import { ring } from '../combat/ring';

/** the same dash again and again. `cuts`: he strikes out of the dash at once, and runs back in at her; else he goes on as he does */
async function dashes(cuts: boolean, seed: number) {
  const r = await ring({ seed }), { fight, fighter } = r, foe = fight.spawn('cleaver_boy', 1, { x: 0, y: 50 + M.bodySkin, z: -4 }, { own: zhenOneHand(WAYS.second), facing: 0 }), her = foe.mind as OneHand; foe.wake();
  const bot = new DuelBot(fight, foe, 'left', seed); let came = 0, hurt = 0, was: object | null = null; fight.on((e) => { if (e.type === 'hurt' && e.tell.attack.id === 'round') hurt++; });
  for (let i = 0; i < 90 * 60 && her.phase !== 'over'; i++) {
    fighter.hp = fighter.maxHp; const act = foe.act?.a.id === 'round' ? foe.act : null; if (act && act !== was) { was = act; came++; }
    if (act && !act.tell.struck && cuts) { const { hand } = bot, h = r.hero.pos; hand.now += M.tick; hand.move.x = 0; bot.look.yaw = Math.atan2(h.x - foe.pos.x, h.z - foe.pos.z); hand.move.y = Math.hypot(h.x - foe.pos.x, h.z - foe.pos.z) > 1.4 ? 1 : 0; if (i % 8 === 0) hand.tap('attack'); } else bot.think();
    fight.tick(bot.hand, bot.look);
  }
  return { came, hurt };
}
it('comes for the second dash, reaches nobody who dashed, and so asks for nothing', async () => {
  for (const cuts of [false, true]) for (const seed of [1, 2, 3]) { const d = await dashes(cuts, seed); expect(d.came, `cuts ${cuts}, ${seed}`).toBeGreaterThan(0); expect(d.hurt, `cuts ${cuts}, ${seed}`).toBe(0); }
  expect(STROKES.round.does).toBe(undefined);
});
