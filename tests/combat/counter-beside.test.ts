import { expect, it } from 'vitest';
import type { FightEvent } from '../../src/combat/events';
import { OWN } from '../../src/foes/kinds';
import { ring } from './ring';

/** two stand before him, one strikes and is turned aside; what the counter costs each */
async function counter(level: number): Promise<{ his: number; beside: number; opened: boolean }> {
  const r = await ring({ level, seed: 3 }), { fight } = r, p = r.hero.pos, foes = [-0.7, 0.7].map((x) => fight.spawn('cleaver_boy', level, { x: p.x + x, y: p.y, z: p.z - 1.5 }, { own: OWN.baton }));
  let struck: unknown = null, opened = false; const took = new Map<unknown, number>(), opens = fight.director.opens.bind(fight.director); fight.director.opens = () => { opened = true; opens(); };
  fight.on((e: FightEvent) => { if (e.type === 'parry') { struck = e.tell.foe; took.clear(); } if (e.type === 'hit' && e.hit.move === 'counter') took.set(e.hit.foe, e.hit.amount / (e.hit.crit ? 1.5 : 1)); }); for (const f of foes) f.wake();
  const done = r.run(40, () => { r.fighter.hp = r.fighter.maxHp; for (const f of foes) f.hp = f.maxHp; const t = fight.director.tells.find((x) => !x.struck && !x.cancelled && x.strikeAt - fight.time < 0.1); if (t) r.hand.tap('parry'); else if (struck && !took.size) { const s = foes.find((f) => f === struck)!, h = r.hero.pos, d = Math.hypot(s.pos.x - h.x, s.pos.z - h.z) || 1, o = foes.find((f) => f !== struck)!; /* (his friend stands right beside him) */ Object.assign(o.pos, { x: s.pos.x + (0.7 * (s.pos.z - h.z)) / d, z: s.pos.z - (0.7 * (s.pos.x - h.x)) / d }); r.hand.tap('attack'); } return took.size > 1; });
  expect(done, `both are hit, level ${level}`).toBe(true); const beside = foes.find((f) => f !== struck)!; return { his: took.get(struck)!, beside: took.get(beside)!, opened };
}
it('sweeps everybody before him below level 14, and from there on only half as hard whoever stands beside the man that struck', async () => {
  const low = await counter(8), high = await counter(15); expect(low.beside / low.his).toBeGreaterThan(0.8); expect(high.beside / high.his).toBeLessThan(0.7); expect(high.beside / high.his).toBeGreaterThan(0.35);
  expect([low.opened, high.opened], 'and from level 10 up a friend begins his blow at once').toEqual([false, true]);
});
