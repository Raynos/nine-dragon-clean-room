import { describe, expect, it } from 'vitest';
import { AMBUSH, HAN, PUMPS } from '../../src/chapter/market';
import { FREEZER } from '../../src/places/stack/market';
import { read, write } from '../../src/game/save';
import { testSave } from '../../src/game/state';
import { walk } from './walk';

const QUEST = 'red-pole';
function reload(s: Awaited<ReturnType<typeof walk>>) {
  const load = read(write(s.game.kept()));
  if (!load || load === 'newer') throw Error('failed to read chapter save');
  return load.save;
}
async function start(index = 0) {
  await walk('register the streets');
  const save = testSave(QUEST)!;
  save.quests.on[QUEST] = index;
  const s = await walk('food-deck', save);
  s.tick(3);
  return s;
}
function use(s: Awaited<ReturnType<typeof walk>>, what: string) {
  expect(s.game.prompt?.text, JSON.stringify({ step: s.game.log.step(QUEST)?.text, flags: s.game.log.save.flags, p: s.hero.pos, at: s.game.at('west-market:scales-floor'), talk: s.game.box?.now?.who, fight: s.game.fight.fighting, ground: s.hero.grounded, tracked: s.game.log.tracked()?.step.text })).toEqual(what);
  s.hand.tap('interact'); s.tick(6);
}
describe('The market changes with the way you came in', () => {
  it('routes people around the back of the freezer on both approaches', async () => {
    const s = await start();
    const target = s.game.at('west-market:freezer');
    for (const from of [s.game.at('west-market:carp'), PUMPS[1].pos]) {
      const path = s.nav.path(from,target);
      expect(path).toBeTruthy();
      let a = from;
      for (const b of [...path!,target]) {
        const steps = Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.075);
        for (let i=0;i<steps;i++) {
          const x = a.x+(b.x-a.x)*i/steps, z = a.z+(b.z-a.z)*i/steps;
          if (Math.abs(x-FREEZER.x)<FREEZER.width/2 && z>FREEZER.z-FREEZER.back && z<FREEZER.z+FREEZER.front)
            throw new Error(`navigation crosses the cabinet at ${x}, ${z}`);
        }
        a=b;
      }
    }
  }, 20_000);
  it('lets the player flood both cameras at real taps across a save without waking any guards', async () => {
    let s = await start();
    s.put('west-market:fork');
    expect(s.game.log.step(QUEST)?.goal.do).toBe('activity');
    for (const [i, pump] of PUMPS.entries()) {
      s.hero.teleport({ ...pump.pos, y: pump.pos.y + .12 });
      s.look.yaw = pump.yaw;
      s.tick(23);
      use(s, 'Open the spray valve');
      if (i === 0) {
        const save = reload(s);
        expect(save?.quests.flags).toContain(pump.flag);
        s = await walk('second camera', save!);
        expect(s.game.chapter?.market.blinds).toBe(1);
      }
    }
    expect(s.game.log.flag('market-quiet')).toBe(true);
    s.put('west-market:freezer');
    expect(s.game.fight.dens.has(AMBUSH)).toBe(false);
    use(s, 'Cut the red wire');
    expect(s.game.log.flag('ling-free')).toBe(true);
  }, 20000);
  it('calls the ramp guards on an exposed approach and prevents bypassing them at the fridge', async () => {
    const s = await start(1);
    s.put('west-market:carp');
    expect(s.game.log.flag('market-assault')).toBe(true);
    expect(s.game.fight.dens.of(AMBUSH).length).toBeGreaterThanOrEqual(3);
    expect(s.game.chapter?.market.objective.text).toMatch(/Clear/);
    s.put('west-market:freezer');
    expect(s.game.log.flag('market-clear')).toBe(false);
    expect(s.game.prompt?.text).not.toBe('Cut the red wire');
  });
  it('spawns only one Iron Han, at the marked circle on the actual shop floor', async () => {
    const s = await start(6);
    s.put(HAN);
    const [han] = s.game.fight.dens.of(HAN);
    expect(han.boss?.name).toBe('Iron Han');
    expect(s.game.fight.dens.of(HAN)).toHaveLength(1);
    expect(Math.abs(han.pos.y - 238)).toBeLessThan(.2);
  });
  for (const [i, choice] of ['han-spared', 'han-finished'].entries()) {
    it('keeps the choice playable after a reload and records ' + choice, async () => {
      const before = await start(8);
      before.game.log.raise('han-yielded');
      before.put('west-market:scales-floor');
      const s = await walk('verdict', reload(before));
      s.put('west-market:scales-floor');
      use(s, 'Talk to Siu Ling');
      s.tick(34);
      expect(s.game.box?.choices?.length).toBe(2);
      s.game.choose(i);
      for (let j = 0; j < 6 && s.game.box; j++) { s.tick(28); s.game.press(); }
      s.tick(40); // Let the input guard after a conversation expire.
      expect(s.game.log.flag(choice)).toBe(true);
      expect(s.game.log.flag('han-answered')).toBe(true);
      expect(reload(s).quests.flags).toContain(choice);
      use(s, 'Lift the scale pan');
      s.tick(40);
      use(s, 'Talk to Siu Ling');
      for (let j = 0; j < 8 && s.game.box; j++) { s.tick(28); s.game.press(); }
      s.tick(5);
      expect(s.game.log.isDone(QUEST)).toBe(true);
      expect(s.game.connections?.isOpen('steps')).toBe(true);
    });
  }
});
