import { describe, expect, it } from 'vitest';
import { RECEIVERS } from '../../src/chapter/receiver';
import { read, write } from '../../src/game/save';
import { logSheet } from '../../src/game/screens';
import { words } from '../../src/quests/words';
import { walk } from './walk';

describe('Inspection tapes', () => {
  it('lets players find the radio first, tune, reload, then hand a real lead to Mei', async () => {
    const { game, hand, tick, put } = await walk('radio');
    const air = game.chapter!.signals;
    put('dragon-gate-square:radio');
    expect(game.prompt?.text).toBe('Tune the rooftop set');
    hand.tap('interact'); tick(1);
    expect(air.pending?.district).toBe('square');
    air.tune(888);
    expect(air.lock()).toBe(false);
    expect(game.log.flag('radio-square')).toBe(false);
    air.tune(956);
    expect(air.lock()).toBe(true);
    expect(air.lock()).toBe(false);
    const saved = read(write(game.kept()));
    if (!saved || saved === 'newer') throw Error('lost radio save');
    const again = await walk('radio', saved.save);
    const { log } = again.game, q = log.get('under-paint');
    const transcript = logSheet(again.game);
    expect(transcript).toContain('Flat thirty-one');
    expect(transcript).not.toContain('Chief Engineer Ma');
    expect(log.flag('radio-square')).toBe(true);
    log.talked(q, q.steps[0]);
    again.tick();
    expect(log.step(q.id)).toBe(q.steps[2]);
    expect(log.tracked()?.quest.id).toBe('dead-drop');
    expect(again.game.chapter!.signals.saved).toHaveLength(1);
  }, 30000);
  it('does not let the quest verb bypass tuning, even when the set is the active goal', async () => {
    const { game, hand, tick, put } = await walk('radio via Mei');
    const q = game.log.get('under-paint'), air = game.chapter!.signals;
    game.log.talked(q, q.steps[0]);
    game.log.track(q.id);
    put('dragon-gate-square:radio');
    hand.tap('interact'); tick();
    expect(air.pending).toBe(RECEIVERS[0]);
    expect(game.log.step(q.id)).toBe(q.steps[1]);
    air.tune(954); expect(air.lock()).toBe(true);
    expect(game.log.step(q.id)).toBe(q.steps[2]);
    expect(game.log.tracked()?.quest.id).toBe(q.id);
    const purse = game.progress.save.coins;
    tick(3); hand.tap('interact'); tick();
    expect(game.progress.save.coins).toBe(purse);
    expect(air.pending).toBeNull();
  });
  it('can reach each working radio on foot and reads a different inspection', async () => {
    const { nav, game } = await walk('all radios');
    const air = game.chapter!.signals;
    for (const r of RECEIVERS) {
      const p = nav.nearest(r.at, 2);
      expect(p, r.title).toBeDefined();
      expect(Math.abs(p!.y - r.at.y), r.title).toBeLessThan(1);
      expect(Math.hypot(p!.x - r.at.x, p!.z - r.at.z), r.title).toBeLessThan(2.1);
      expect(r.lines.every((l) => words(l).through === 'speaker')).toBe(true);
      air.pending = r;
      air.tune(-4); expect(air.dial).toBe(880);
      air.tune(1274); expect(air.dial).toBe(1080);
      air.tune(r.frequency);
      expect(air.lock()).toBe(true);
    }
    expect(air.saved).toHaveLength(6);
    expect(game.log.flag('radio-families')).toBe(false);
    expect(logSheet(game)).toContain('One last connection');
  });
});
