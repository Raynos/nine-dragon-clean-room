import { describe, expect, it } from 'vitest';
import { walk } from './walk';
import { read, write } from '../../src/game/save';
import { COLLECTOR } from '../../src/chapter/encounters';
import { Hints } from '../../src/game/hints';

describe('Dead Drop', () => {
  it('keeps the first walking hint until the player actually has time to read it', async () => {
    const { game, tick } = await walk('first instructions'), hints = new Hints(game);
    game.held = true;
    tick(16);
    expect(game.log.tracked()?.quest.id).toBe('dead-drop');
    const ready = () => { hints.tick(); return hints.now; };
    game.framed = true;
    for (let i = 0; i < 480; i++) ready();
    expect(hints.now).toBeNull();
    game.framed = false;
    expect(ready()?.id).toBe('walk');
    // A visible banner can cover the hint even after the player has control.
    for (let i = 0; i < 480; i++) { ready(); hints.present(null); }
    expect(ready()?.id).toBe('walk');
    for (let i = 0; i < 290; i++) hints.present(ready());
    expect(ready()?.id).toBe('walk');
    for (let i = 0; i < 15; i++) hints.present(ready());
    expect(ready()).toBeNull();
  });

  it('lets the courier ignore the debt and sit down when ready', async () => {
    const { game, hero, hand, tick, put } = await walk();
    tick(30);
    expect(game.log.tracked()?.quest.id).toBe('dead-drop');
    hand.move.y = 1; tick(220); hand.move.y = 0;
    expect(hero.pos.x).toBeGreaterThan(-88);
    expect(game.fight.dens.of(COLLECTOR).every((f) => !f.awake)).toBe(true);
    expect(game.folk.of('shan').pos.x).toBeGreaterThan(-96);
    put('dragon-gate-square:qiao'); tick(3 * 60);
    expect(game.prompt?.text).toBe('Sit down with Shan');
    expect(game.box).toBeNull();
    expect(game.log.flag('shot')).toBe(false);
    put('dragon-gate-square:spawn');
    expect(game.log.save.on['dead-drop']).toBe(0);
  });
  it('can step in, and a completed intervention survives a reload', async () => {
    const { game, hero, tick } = await walk('mei');
    hero.teleport({ x: -87.8, y: 250.1, z: -29.45 });
    tick(30);
    expect(game.fight.dens.of(COLLECTOR)).toHaveLength(1);
    game.fight.dens.engage(COLLECTOR);
    tick(2);
    expect(game.fight.fighting).toBe(true);
    game.log.raise('mei-safe');
    const loaded = read(write(game.kept()));
    if (!loaded || loaded === 'newer') throw Error('unreadable save');
    const back = await walk('mei', loaded.save);
    back.tick(20);
    expect(back.game.log.flag('mei-safe')).toBe(true);
    expect(back.game.fight.dens.has(COLLECTOR)).toBe(false);
    expect(back.game.log.save.on['dead-drop']).toBe(0);
  });
  it('plays from street to rooftop with ordinary inputs, with no forced early fight', async () => {
    const { game, run } = await walk('quiet');
    const first = run(155, () => game.log.isDone('dead-drop'));
    expect(game.log.isDone('dead-drop'), JSON.stringify(first)).toBe(true);
    expect(game.log.flag('shot')).toBe(true);
    expect(game.log.flag('mei-safe')).toBe(false);
    expect(game.folk.of('shan').pos.y).toBeLessThan(0);
    expect(game.log.flag('bounty')).toBe(true);
    const loaded = read(write(game.kept()));
    if (!loaded || loaded === 'newer') throw Error('unreadable save');
    const back = await walk('quiet', loaded.save);
    back.tick(30);
    expect(back.game.folk.of('shan').pos.y).toBeLessThan(0);
    expect(back.game.fight.dens.has('dragon-gate-square:tables')).toBe(false);
  });
});
