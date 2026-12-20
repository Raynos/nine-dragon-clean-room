import { bagSheet } from '../../src/game/screens';
import { describe, expect, it } from 'vitest';
import { MAIN } from '../../src/chapter/campaign';
import { buyChapterItem, chapterCompletionXp, chapterStock, grantReward } from '../../src/chapter/economy';
import { placeWave, storyWave } from '../../src/chapter/encounters';
import { asks, canDiscard, claim, lookOf, newGear, price, readGear, ROOM, salvage, slotOf, stow, UNIQUE_REWARDS, wear, wornOf, type Gear, type RewardId } from '../../src/game/items';
import { fitting } from '../../src/game/loadout';
import { MIN_XP, newProgress, Progress } from '../../src/game/progress';
import { read, write } from '../../src/game/save';
import { testSave } from '../../src/game/state';
import { buy, WARES } from '../../src/game/shop';
import { offers } from '../../src/game/trading';
import type { Quest } from '../../src/quests/types';
import { walk } from './walk';

const reload = (gear: Gear): Gear => readGear(JSON.parse(JSON.stringify(gear)));

describe('chapter counters', () => {
  it('offers meaningful gear on the first mission purse and leaves stock for later', () => {
    let gear = newGear();
    const progress = newProgress();
    progress.coins = MAIN[0].coins;
    const stock = chapterStock(gear, progress.level, [], 'seven');
    const coat = stock.find((i) => slotOf(i) === 'coat')!;
    expect(asks(coat)).toBeLessThanOrEqual(progress.coins);
    expect(stock.reduce((total, i) => total + asks(i), 0)).toBeGreaterThan(progress.coins + 15);

    expect(buyChapterItem(gear, progress, coat)).toBe(true);
    expect(progress.coins).toBe(MAIN[0].coins - asks(coat));
    expect(wear(gear, gear.bag[0].id)).toBe(true);
    expect(wornOf(gear, progress.level).health).toBeGreaterThan(0);

    gear = reload(gear);
    expect(buyChapterItem(gear, progress, coat)).toBe(false);
    expect(chapterStock(gear, 1, [], 'seven')).not.toContainEqual(coat);
    expect(chapterStock(gear, 1, ['switch-lit'], 'seven').map((i) => i.base)).toContain('wrist-spring');
    expect(chapterStock(gear, 1, [], 'seven').map((i) => i.base)).not.toContain('wrist-spring');
    expect(chapterStock(gear, 2, ['market-open'], 'smith').map((i) => i.base)).toContain('tram-bow');
    expect(chapterStock(gear, 4, ['market-open'], 'smith').map((i) => i.base)).toContain('visor-bow');
  });

  it('buys food with the same purse and leaves money and stock alone when the bag is full', () => {
    const gear = newGear(), progress = { ...newProgress(), coins: 100 };
    expect(buy(progress, 'bun')).toBe(true);
    expect(progress.buns).toBe(1);
    expect(progress.coins).toBe(100 - WARES.bun.price(newProgress())!);
    for (let n = 0; n < ROOM; n++) stow(gear, { id: gear.next++, base: 'rail-jian', grade: 0, level: 1 });
    const coins = progress.coins, listing = chapterStock(gear, 1, [], 'seven')[0];
    expect(buyChapterItem(gear, progress, listing)).toBe(false);
    expect(progress.coins).toBe(coins);
    expect(chapterStock(gear, 1, [], 'seven')).toContainEqual(listing);
  });

  it('sells a combat drop and uses the bought blade to land a stronger cut on the same foe', async () => {
    const bench = await walk('Early gear audit');
    const on = 'dragon-gate-square:square-board';
    const save = testSave('price-on-your-arm')!;
    save.spot = { on, at: bench.game.at(on) };
    save.progress.level = 2;
    save.progress.coins = MAIN[0].coins;
    bench.phys.world.free();
    const baseline = write(save);
    async function cut(trade: boolean): Promise<number> {
      const loaded = read(baseline);
      if (!loaded || loaded === 'newer') throw Error('could not start the gear comparison');
      const s = await walk('Compare the same cut', loaded.save), { game, hero, look } = s, { fight } = game;
      try {
        const dropSpot = s.nav.nearest({ x: hero.pos.x + 8, y: hero.pos.y, z: hero.pos.z }, 2)!;
        const source = fight.spawn('cleaver_boy', 2, dropSpot, { variant: 'night_porter' });
        const foeCoins = game.progress.save.coins;
        source.hit({ amount: 9_999, poise: 4, knock: 0, heavy: true, dx: 1, dz: 0 });
        expect(game.progress.save.coins).toBeGreaterThan(foeCoins);
        if (trade) {
          const { gear } = game.save, loot = gear.bag[0];
          expect(loot).toBeDefined();
          game.visit('smith');
          const row = offers(game, 'sell').find(o => o.item?.id === loot.id)!;
          const balance = game.progress.save.coins;
          expect(row.apply(1)).toBe(true);
          expect(game.progress.save.coins).toBe(balance + price(loot));
          const upgrade = offers(game, 'buy').find(o => o.item && slotOf(o.item) === 'blade')!;
          expect(fitting(upgrade.item!, gear, game.progress.save).delta).toBeGreaterThan(0);
          expect(upgrade.apply(1)).toBe(true);
          expect(game.progress.save.coins).toBe(balance + price(loot) - upgrade.coins);
          expect(game.wear(gear.bag[0].id)).toBe(true);
          expect(fight.fighter.worn.blade).toBeGreaterThan(0);
          expect(offers(game, 'buy').filter(o => o.item).length).toBeGreaterThan(1);
          game.leave();
        }
        const q = s.nav.nearest({ x: hero.pos.x - 2, y: hero.pos.y, z: hero.pos.z }, .85)!;
        expect(q).toBeTruthy();
        const target = fight.spawn('cleaver_boy', 2, q);
        look.yaw = Math.atan2(hero.pos.x - q.x, hero.pos.z - q.z);
        let amount = 0;
        fight.on(e => { if (e.type === 'hit' && e.hit.foe === target && !e.hit.crit) amount = e.hit.amount; });
        for (let frame = 0; frame < 40 && !amount; frame++) {
          if (frame === 4) s.hand.tap('attack');
          s.tick();
        }
        expect(amount).toBeGreaterThan(0);
        return amount;
      } finally { s.phys.world.free(); }
    }
    const bare = await cut(false), bought = await cut(true);
    expect(bought).toBeGreaterThan(bare);
    console.info('Square blade comparison', { bare, bought });
  }, 30000);

  it('changes coat capacity without healing wounds by repeatedly equipping the upgrade', async () => {
    const { game } = await walk('Coat fitting');
    const { gear } = game.save, { fighter } = game.fight;
    const first = { id: gear.next++, base: 'post-coat', level: 1, grade: 0 } as const;
    const second = { id: gear.next++, base: 'plate-coat', level: 2, grade: 2 } as const;
    stow(gear, first);
    stow(gear, second);
    expect(game.wear(first.id)).toBe(true);
    const old = fighter.maxHp;
    fighter.hp = old * .4389;
    for (let i = 0; i < 25; i++) {
      expect(game.wear(second.id)).toBe(true);
      expect(fighter.maxHp).toBeGreaterThan(old);
      expect(fighter.hp / fighter.maxHp).toBeCloseTo(.4389, 12);
      expect(game.wear(first.id)).toBe(true);
      expect(fighter.maxHp).toBe(old);
      expect(fighter.hp / fighter.maxHp).toBeCloseTo(.4389, 12);
    }
    fighter.grow(2, fighter.tier);
    expect(fighter.hp).toBe(fighter.maxHp);
  });

  it('trades through the Square prompt and carries a waiting prize into a new game instance', async () => {
    const { game, hand, put, tick } = await walk('chapter economy');
    game.earn(MAIN[0].coins);
    put('dragon-gate-square:seven');
    expect(game.prompt?.text).toContain('Trade');
    hand.tap('interact');
    tick();
    const { gear } = game.save;
    const coat = game.shop?.stock?.find((i) => slotOf(i) === 'coat');
    expect(coat).toBeDefined();
    expect(game.take(coat!.id)).toBe(true);
    expect(game.wear(gear.bag[0].id)).toBe(true);
    expect(game.fight.fighter.worn.health).toBeGreaterThan(0);
    game.leave();

    for (let n = 0; n < ROOM; n++) stow(gear, { id: gear.next++, base: 'rail-jian', grade: 1, level: 1 });
    game.prize('red-thread');
    const saved = read(write(game.kept()));
    if (!saved || saved === 'newer') throw new Error('Could not read the chapter save');
    const { game: back } = await walk('chapter economy', saved.save);
    back.visit('seven');
    expect(back.shop?.stock?.some((i) => i.id === coat!.id)).toBe(false);
    expect(back.fight.fighter.worn.health).toBe(game.fight.fighter.worn.health);
    back.prize('red-thread');
    expect(back.save.gear.claimBox).toEqual(gear.claimBox);
    expect(back.save.gear.claimBox).toHaveLength(1);
    back.leave();
    const { bag, claimBox } = back.save.gear, reward = claimBox[0].id, item = bag[0].id;
    expect(bagSheet(back, reward)).toContain('Bag full');
    expect(back.claim(reward)).toBe(false);
    expect(bagSheet(back, item)).toContain('ask-recycle');
    expect(bagSheet(back, item, true)).toContain('Get 2 parts');
    expect(back.recycle(item)).toBe(true);
    expect(back.recycle(item)).toBe(false);
    expect(bagSheet(back, reward)).toContain('Move to bag');
    expect(back.claim(reward)).toBe(true);
    expect(back.claim(reward)).toBe(false);
    expect(back.recycle(reward)).toBe(false);
    expect(bagSheet(back, reward)).not.toContain('ask-recycle');
    expect(back.wear(reward)).toBe(true);
  }, 30000);
});

describe('unique rewards', () => {
  it('restores an earned piece from its record and preserves both wallets', async () => {
    const { game } = await walk('An old reward receipt');
    const { gear, progress } = game.save;
    for (let n = 0; n < ROOM; n++) stow(gear, { id: gear.next++, base: 'post-coat', level: 1, grade: 0 });
    gear.rewards.push('glass-eel');
    gear.parts = 10_009;
    progress.coins = 100_041;
    const got = read(write(game.kept()));
    if (!got || got === 'newer') throw Error('could not reopen the old reward receipt');
    expect(got.save.progress.coins).toBe(100_041);
    expect(got.save.gear.parts).toBe(10_009);
    expect(got.save.gear.claimBox).toEqual([{ ...UNIQUE_REWARDS['glass-eel'], id: gear.next }]);
    expect(reload(got.save.gear)).toEqual(got.save.gear);
    expect(grantReward(got.save.gear, 'glass-eel')).toBeNull();
  });

  it('records each reward once, through overflow, reload, claim and equip', () => {
    let gear = newGear();
    for (let n = 0; n < ROOM; n++) stow(gear, { id: gear.next++, base: 'rail-jian', grade: 1, level: 1 });
    const rewards = Object.keys(UNIQUE_REWARDS) as RewardId[];
    for (const id of rewards) expect(grantReward(gear, id)?.queued).toBe(true);
    const queued = gear.claimBox.map((i) => i.id);
    expect(queued).toHaveLength(8);
    expect(new Set(gear.claimBox.map((i) => lookOf(i).accent)).size).toBe(rewards.length);
    expect(gear.parts).toBe(0);

    gear = reload(gear);
    expect(gear.claimBox.map((i) => i.id)).toEqual(queued);
    expect(claim(gear, queued[0])).toBe(false);
    for (const id of rewards) expect(grantReward(gear, id)).toBeNull();

    const ordinary = gear.bag[0];
    expect(salvage(gear, ordinary.id)).toEqual(ordinary);
    expect(gear.parts).toBe(2);
    expect(claim(gear, queued[0])).toBe(true);
    expect(claim(gear, queued[0])).toBe(false);
    expect(salvage(gear, queued[0])).toBeNull();
    expect(canDiscard(gear.bag[0])).toBe(false);
    expect(wear(gear, queued[0])).toBe(true);
    gear = reload(gear);
    expect(gear.worn.blade?.id).toBe(queued[0]);
    expect(gear.claimBox.map((i) => i.id)).toEqual(queued.slice(1));
    expect(grantReward(gear, 'red-thread')).toBeNull();
  });

  it('keeps the bonus and item from an older save’s hat slot', () => {
    const hat = { id: 15, base: 'opera-hat', grade: 2, level: 3 };
    const gear = readGear({ worn: { hat }, next: 16 });
    expect(gear.worn.module).toEqual(hat);
    expect(wornOf(gear, 3).luck).toBeCloseTo(0.053);
    expect(gear.next).toBe(16);
  });
});

describe('minimum mission XP', () => {
  it('reaches each gate even on sparse mandatory payouts, caps at six and keeps overflow', () => {
    const mandatory = [
      MAIN[0],
      ...Array.from({ length: 7 }, (_, i): Quest => ({ ...MAIN[0], id: `mission-${i + 2}`, xp: 0, steps: [] })),
    ];
    const optional = { ...MAIN[0], id: 'optional', main: false, xp: 2000 };
    const quests = [optional, ...mandatory];
    const direct = new Progress(), detour = new Progress();
    detour.gain(chapterCompletionXp(quests, 'optional', detour.totalXp));
    for (const [n, quest] of mandatory.entries()) {
      for (const step of quest.steps) {
        direct.gain(step.xp ?? 0);
        detour.gain(step.xp ?? 0);
      }
      direct.gain(chapterCompletionXp(quests, quest.id, direct.totalXp));
      detour.gain(chapterCompletionXp(quests, quest.id, detour.totalXp));
      expect(direct.save.level).toBe(Math.min(Math.max(n + 1, 2), 6));
      expect(direct.totalXp).toBeGreaterThanOrEqual(MIN_XP[direct.save.level - 1]);
    }
    expect(MIN_XP).toEqual([0, 100, 310, 630, 1070, 1630]);
    expect(direct.save).toMatchObject({ level: 6, xp: 0 });
    expect(detour.save).toMatchObject({ level: 6, xp: 0, bankedXp: 440 });
    expect(detour.gain(25)).toEqual([]);
    expect(detour.save.bankedXp).toBe(465);
  });

  it('pays the authored completion plus only the shortfall still needed after combat', () => {
    const ward = MAIN.find(q => q.id === 'the-surgeon')!;
    expect(chapterCompletionXp(MAIN, ward.id, 885)).toBe(185);
    expect(chapterCompletionXp(MAIN, ward.id, 995)).toBe(75);
    expect(chapterCompletionXp(MAIN, ward.id, 1500)).toBe(75);
    const direct = new Progress();
    for (const [i, q] of MAIN.entries()) {
      for (const step of q.steps) direct.gain(step.xp ?? 0);
      direct.gain(chapterCompletionXp(MAIN, q.id, direct.totalXp));
      expect(direct.save.level).toBe(Math.min(Math.max(i + 1, 2), 6));
    }
  });

  it.each([{ level: 2, xp: 80, completion: 109 }, { level: 3, xp: 20, completion: 52 }])(
    'keeps the actual $completion XP completion grant for a level $level route', async ({ level, xp, completion }) => {
      await walk('read chapter quests');
      const mission = MAIN.find(q => q.id === 'red-pole')!, save = testSave(mission.id)!;
      save.quests.on[mission.id] = mission.steps.length - 2;
      Object.assign(save.progress, { level, xp });
      const { game } = await walk('finish the Market mission', save);
      const old = read(write(game.kept()));
      if (!old || old === 'newer') throw new Error('The old quest save did not load');
      expect(old.save.quests.paidXp).toBeUndefined();
      const heard: number[] = [];
      game.on(event => {
        if (event.type === 'xp') heard.push(event.n);
        if (event.type === 'quest_done') expect(game.log.save.paidXp?.[mission.id]).toBe(completion);
      });
      game.log.used(mission, mission.steps.at(-2)!);
      game.log.talked(mission, mission.steps.at(-1)!);
      expect(heard).toEqual([21, completion]);
      expect(game.log.isDone(mission.id)).toBe(true);
      expect(game.log.save.paidXp).toEqual({ [mission.id]: completion });

      const edited = JSON.parse(write(game.kept()));
      Object.assign(edited.state.quests.paidXp, { 'dead-drop': 0, 'price-on-your-arm': 1.5, 'the-surgeon': 80, stale: 600 });
      const loaded = read(JSON.stringify(edited));
      if (!loaded || loaded === 'newer') throw new Error('The saved awards did not load');
      expect(loaded.save.quests.paidXp).toEqual({ 'dead-drop': 0, [mission.id]: completion });
    },
  );
});

it.each(['city', 'quiet', 'rare road'])('keeps the story roster fixed and preserves a repeatable camp’s XP on seed %s', async (seed) => {
  const { game, put, tick } = await walk(seed);
  const { fight } = game;
  const den = 'dragon-gate-square:tables';
  const blow = { amount: 9000, poise: 4, heavy: true, knock: 0, dx: 0, dz: 1 };
  fight.rng.chance = () => true;
  storyWave(game, den);
  put(den);
  const guards = fight.dens.of(den);
  expect(guards.map(f => f.name)).toEqual(['Cleaver Boy', 'Cleaver Boy']);
  expect(guards[0].hit(blow).killed).toBe(true);
  expect(game.progress.totalXp).toBe(4);

  const drop = 'economy-test-camp';
  fight.dens.add(placeWave(game, drop, game.at(den), {
    name: 'Repeatable camp', level: 1, guards: ['cleaver_boy', { kind: 'cleaver_boy', rare: false }],
  }));
  tick(5);
  const [rare, plain] = fight.dens.of(drop);
  expect(rare.name).toBe('Gold-Tooth Bouncer');
  expect(plain.name).toBe('Cleaver Boy');
  expect(plain.hit(blow).killed).toBe(true);
  expect(game.progress.totalXp).toBe(24);
  expect(rare.hit(blow).killed).toBe(true);
  expect(game.progress.totalXp).toBe(84);
});
