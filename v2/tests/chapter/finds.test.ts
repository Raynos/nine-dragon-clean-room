import { describe, expect, it } from 'vitest';
import { CACHES, KEY, VISTA } from '../../src/chapter/finds';
import type { Vec } from '../../src/core/hook';
import { read, write } from '../../src/game/save';
import { walk } from './walk';

describe('A detour from Covered Road', () => {
  it('needs a real key and walks from the fuse cupboard into the tea stores', async () => {
    const { game, hero, look, hand, tick } = await walk('first pot');
    const use = (text: string) => {
      tick(3);
      expect(game.prompt?.text, JSON.stringify(hero.pos)).toContain(text);
      hand.tap('interact'); tick();
    };
    const drive = (n: number) => { look.yaw = -Math.PI/2; hand.move.y=1; tick(n); hand.move.y=0; tick(8); };
    const spot = (p: Vec) => { hero.teleport({...p, y:p.y+.09}); tick(28); };
    const entry = {x:-75.2,y:250,z:-39.47};
    spot(entry); use('latch'); drive(54);
    expect(hero.pos.x).toBeLessThan(-74);
    expect(game.log.flag('tea-hint')).toBe(true);
    spot(KEY); use('green cord');
    expect(game.log.flag('green-key')).toBe(true);
    spot(entry); use('brass key'); drive(105);
    expect(hero.pos.x).toBeGreaterThan(-67.1);
    use('tea');
    expect(game.log.flag('tea-room')).toBe(true);
    expect(game.progress.save.buns).toBeGreaterThan(0);
    const saved = read(write(game.kept()));
    if (!saved || saved === 'newer') throw Error('lost room');
    const back = await walk('first pot', saved.save);
    expect(back.game.log.flag('second-latch')).toBe(true);
    expect(back.game.log.flag('tea-room')).toBe(true);
    expect(back.game.log.flag('shot')).toBe(false);
  }, 30000);
  it('the two caches and the overlook can each pay out just once', async () => {
    const { game, hero, hand, tick } = await walk('stashes');
    for (const c of [...CACHES.filter(c=>c.place==='Square'), { id:'kite-view', at:VISTA }]) {
      hero.teleport({...c.at,y:c.at.y+.12}); tick(22);
      expect(game.prompt?.text, JSON.stringify(hero.pos)).toMatch(/Open|Look out/);
      hand.tap('interact'); tick(5);
      expect(game.log.flag(c.id)).toBe(true);
      expect(game.prompt?.text ?? '').not.toMatch(/Open ·|Look out/);
    }
    expect(game.chapter?.finds.collected).toBe(2);
    expect(game.save.gear.parts).toBe(8);
  });
});
