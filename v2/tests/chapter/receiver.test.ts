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
    const directions = game.directions, board = directions.sites().find(s => s.kind === 'board' && s.district === 'square')!;
    const plot = directions.preview(board);
    expect(plot.reason).toBeUndefined();
    directions.follow(plot.path!);
    air.tune(956);
    expect(air.lock()).toBe(true);
    expect(directions.active?.site.name).toBe(board.name);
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
  it('plays the requested Square tape before waiting street chatter', async () => {
    const { game, hand, tick, put } = await walk('radio amid chatter');
    put('dragon-gate-square:radio');
    game.hushStreet();
    const heard: string[] = [];
    game.on(e => { if (e.type === 'line') heard.push(e.words.id); });
    game.bark('mei.ladder');
    tick();
    game.bark('mei.rack');
    hand.tap('interact'); tick();
    const air = game.chapter!.signals;
    air.tune(956);
    expect(air.lock()).toBe(true);
    expect(game.saying?.id).toBe('mei.ladder');
    for (let i = 0; i < 1200 && heard.length < 4; i++) tick();
    expect(heard.slice(0, 3)).toEqual(['mei.ladder', 'radio.square', 'radio.square-b']);
  });
  it('plays Shan’s answer once just after Mei, when they are both at the radio', async () => {
    const entry = await walk('first tape');
    const at = { x: -88.9, y: 264, z: -34.5 };
    const on = entry.city.streetAt(at)!;
    const save = entry.game.kept();
    save.spot = { on, at };

    const listen = async (prior = save, afterMei?: (run: Awaited<ReturnType<typeof walk>>) => void) => {
      const run = await walk('first tape', prior), { game, hand, tick, look } = run;
      look.yaw = Math.PI;
      tick(16);
      game.hushStreet();
      const heard: string[] = [];
      game.on(e => {
        if (e.type === 'line' && (e.words.id.startsWith('radio.square') || e.words.id === 'shan.radio2')) {
          heard.push(e.words.id);
          if (e.words.id === 'radio.square-b') afterMei?.(run);
        }
      });
      const air = game.chapter!.signals, recorded = air.has(RECEIVERS[0]);
      expect(game.prompt?.text).toBe(recorded ? 'Replay · Flat thirty-one' : 'Tune the rooftop set');
      hand.tap('interact'); tick();
      if (!recorded) {
        air.tune(956);
        expect(air.lock()).toBe(true);
      }
      tick(900);
      return { game, heard };
    };

    const tape = ['radio.square', 'radio.square-b'];
    const first = await listen();
    expect(first.heard).toEqual([...tape, 'shan.radio2']);
    const kept = read(write(first.game.kept()));
    if (!kept || kept === 'newer') throw Error('lost rooftop checkpoint');
    expect((await listen({ ...kept.save, spot: { on, at } })).heard).toEqual(tape);
    expect((await listen(save, ({ game, hero }) => hero.teleport(game.at('dragon-gate-square:spawn')))).heard).toEqual(tape);
    expect((await listen(save, ({ game }) => game.log.raise('shot'))).heard).toEqual(tape);
  }, 30000);
  it('lets the switchboard pay once, then keeps both lines on the set after a reload', async () => {
    const r = RECEIVERS.find(r => r.district === 'ward')!;
    const w = await walk('switchboard');
    for (const flag of ['bounty','market-open','steps-open','ward-open']) w.game.log.raise(flag);
    for (const next of [false, true]) {
      const kept = read(write(w.game.kept()));
      if (!kept || kept === 'newer') throw Error('lost kitchen checkpoint');
      const { game:g, hero, hand, tick } = next ? await walk('kitchen return',kept.save) : w;
      hero.teleport({ ...r.at, x:-28.7, y:r.at.y+.08 });
      tick(24);
      g.hushStreet();
      expect(g.prompt?.text).toBe(next ? 'Replay · Still ringing' : 'Tune the switchboard');
      const coins = g.progress.save.coins, air = g.chapter!.signals, heard: string[] = [];
      g.on(e => { if (e.type === 'line' && e.words.id.startsWith('radio.ward')) heard.push(e.words.id); });
      hand.tap('interact'); tick();
      if (!next) {
        expect(air.pending).toBe(r);
        expect(air.lock()).toBe(false);
        air.tune(1058);
        expect(air.lock()).toBe(true);
      }
      expect(air.pending).toBeNull();
      tick(720);
      expect(heard).toEqual(r.lines);
      expect(g.progress.save.coins).toBe(coins + (next ? 0 : 8));
    }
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
