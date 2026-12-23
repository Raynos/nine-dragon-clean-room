// Mission 10 in one go, from the hot floor to the gate that shuts behind him, on the page's own runner and with every beat's real code: he jumps the ladles, fights
// two torch men, Master Lo and all three parts of Zhen with the keys, lowers his sword at the lip and slides. No beat is skipped. How it looks, this doesn't say.
import { expect, it } from 'vitest';
import { Bot, ORDINARY } from '../../src/combat/bot';
import { Rng } from '../../src/core/rng';
import { mission } from '../../src/one/m10';
import { HOT } from '../../src/one/m10/hot';
import type { LoFight } from '../../src/one/m10/lo';
import type { OneOnOne } from '../../src/duel/one';
import type { Works } from '../../src/one/m10/works';
import { player, sister, WHO, type Hands } from './m10-player';
import { flat, through, walks, type Now } from './m10-walks';

const his = (n: Now): Hands => ({ rng: new Rng(20 + n.tries), hand: n.g.hand, hero: n.g.hero, look: n.g.cam, fight: n.g.fight, get t() { return n.t; } });
/** the torch men first; then ladle by ladle, a jump from the middle of each */
const floor = (n: Now) => {
  const { g } = n, { hero, hand, cam, fight } = g, bot = new Bot(fight, ORDINARY, `m10 floor ${n.tries}`, { ranged: false, hook: false }, hand), over = [{ x: -1.4, y: 0, z: HOT.trench[1] + 0.9 }, ...HOT.ladles, { x: -0.9, y: 0, z: HOT.trench[0] - 0.8 }]; let next = 0, held = 0;
  return () => {
    const h = hero.pos, foe = fight.foes.find((f) => f.alive && !f.gone && !f.yielded && flat(f.pos, h) < 7 && Math.sign(f.pos.z - 6) === Math.sign(h.z - 6)); if (hand.isHeld('jump') && (held += 1 / 60) > 0.2) hand.release('jump');
    if (foe && !foe.awake) { next = 0; walks(n, foe.pos); return; }
    if (foe && hero.grounded && (h.z > HOT.trench[1] || h.z < HOT.trench[0])) { hand.now -= 1 / 60; bot.think(); cam.yaw = bot.look.yaw; cam.pitch = bot.look.pitch; next = 0; return; }
    if (h.z < HOT.trench[0]) { const use = n.p.use?.(); if (use) use.press(); else walks(n, HOT.door); return; }
    if (h.z > HOT.trench[1] + 0.3 && next > 1 && hero.grounded) next = 0; const a = over[next]; if (!a) return; if (flat(h, a) < 0.35 && hero.grounded) { next++; return; }
    cam.yaw = Math.atan2(h.x - a.x, h.z - a.z); hand.move.y = Math.min(1, flat(h, a) / 0.6); if (next > 0 && hero.grounded && flat(h, a) > 1.4 && !hand.isHeld('jump')) { const from = over[next - 1]; if (flat(h, from) > 0.35) { hand.press('jump'); held = 0; } }
  };
};
const zhen = (part: 'wall' | 'comes' | 'last') => (n: Now) => { const { one, works } = n.p as unknown as { one: OneOnOne; works: Works }; return sister(his(n), { foe: one.foe, her: one.her, yard: works.yard, part, offer: () => !!n.p.prompt }); };

it('goes from the hot floor to the shut gate in one go', { timeout: 170_000 }, async () => {
  const r = await through(mission, 10, { thinks: {
    floor, lo: (n) => { const { lo } = n.p as unknown as { lo: LoFight }, own = player(Object.assign(his(n), { w: lo }) as never, WHO.knows); return () => { if (n.p.hands !== 'none') own(); }; }, wall: zhen('wall'), comes: zhen('comes'), cheek: zhen('last'),
    lip: (n) => () => { if (n.t - n.pressed > 1.5) { n.pressed = n.t; n.g.hand.tap('attack'); } },
  } });
  const text = `THROUGH ${JSON.stringify(r.took)} tries ${JSON.stringify(r.tries)}`; console.log(text); expect(r.over, text).toBe(true); expect(r.order).toEqual(mission.beats.map((b) => b.id)); expect(r.done).toBe(true);
});
