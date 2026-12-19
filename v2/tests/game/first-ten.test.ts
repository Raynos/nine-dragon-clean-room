// The first ten minutes (docs/v2/FIRST-TEN.md), played from a fresh start by somebody who knows only what the screen
// shows: every beat in its order, one foe at a time, a level and something bought before the first train.
import { describe, expect, it } from 'vitest';
import { Stranger } from '../../src/game/stranger';
import { WARES } from '../../src/game/shop';
import { begin } from './player';

describe('the first ten minutes', () => {
  it.each(['one', 'two', 'three', 'four'])('hang together (%s)', async (seed) => {
    const p = await begin(seed), g = p.game, s = new Stranger(g, p.city.rides, seed), beats: string[] = [], log: string[] = [];
    const beat = (what: string): void => { beats.push(what); log.push(`${g.time.toFixed(0)} s ${what}, ${g.progress.save.coins} coins, health ${g.fight.fighter.hp}`); };
    g.on((e) => {
      if (e.type === 'step') log.push(`${g.time.toFixed(0)} s ${e.step.text}`);
      if (e.type === 'step_done' && e.step.goal.do === 'fight') beat('fight won');
      if (e.type === 'level') beat(`level ${e.grown.level}`);
      if (e.type === 'bought') beat('bought');
      if (e.type === 'quest_done') beat(`done ${e.quest.id}`);
      if (e.type === 'down') beat('down');
    });
    let most = 0;
    s.look.yaw = Math.PI / 2;
    for (let n = 0; g.time < 420 && !g.log.isDone('doors-that-stick'); n++) {
      if (n % 6 === 0) p.city.near(p.hero.pos);
      s.think(); g.tick(s.hand, s.look);
      if (g.progress.save.level <= 3) most = Math.max(most, g.fight.director.attackers);
    }
    console.info(log.join('\n'));
    expect(most, 'attackers at once').toBe(1);
    const at = (b: string): number => beats.indexOf(b);
    expect(at('level 2')).toBeGreaterThan(-1);
    expect(at('level 2')).toBeLessThan(at('bought'));
    expect(at('bought')).toBeLessThan(at('done covered-road'));
    expect(beats).not.toContain('down');
    expect(g.log.save.done).toEqual(['covered-road', 'doors-that-stick']);
  }, 60000);

  it('sell nothing that does nothing', async () => {
    const g = (await begin('one')).game, p = g.progress.save, hp = g.fight.fighter.maxHp;
    g.shop = { who: 'seven', name: 'Auntie Seven', wares: ['edge', 'lining', 'bun'], stock: null };
    expect(g.buy('lining')).toBe(false);
    p.coins = 500;
    for (const id of ['edge', 'lining', 'bun'] as const) { const said = WARES[id].then(p), cost = WARES[id].price(p)!, had = p.coins; expect(g.buy(id)).toBe(true); expect(WARES[id].now(p)).toBe(said); expect(p.coins).toBe(had - cost); }
    expect(g.fight.fighter.maxHp).toBe(hp + 15);
  });
});
