import { describe, expect, it } from 'vitest';
import { AutoSaver, deserialize, loadGame, migrate, SAVE_KEY, SAVE_VERSION, saveGame, serialize } from '../src/game/save';
import { addXp, newGame } from '../src/game/state';
import { xpToNext } from '../src/game/balance';
import { Rpg } from '../src/game/rpg';
import { fixtureContent, killEvent, makeRpg, memoryStorage, seeded } from './fixtures';

describe('economy', () => {
  it('buys within level and cash, sells at value, refuses quest items', () => {
    const rpg = makeRpg();
    expect(rpg.shop('tea').map((s) => s.item.id)).toEqual(['tonic']); // charm needs level 5
    rpg.state.cash = 15;
    expect(rpg.buy('tea', 'tonic')).toBe(true);
    expect(rpg.buy('tea', 'tonic')).toBe(false);
    expect(rpg.buy('tea', 'c_dmg')).toBe(false);
    expect(rpg.state).toMatchObject({ cash: 5, inventory: { tonic: 1 } });
    expect(rpg.sell('tonic', 5)).toBe(10);
    expect(rpg.state.cash).toBe(15);
    rpg.state.inventory.ledger = 1;
    expect(rpg.sell('ledger')).toBe(0);
  });

  it('heals and buffs with consumables; buffs expire on tick', () => {
    const rpg = makeRpg();
    const max = rpg.stats().maxHp;
    rpg.damagePlayer(80);
    rpg.state.inventory.tonic = 1;
    rpg.state.inventory.balm = 1;
    expect(rpg.useItem('tonic')).toBe(true);
    expect(rpg.state.hp).toBe(Math.min(max, max - 80 + max * 0.5));
    expect(rpg.useItem('tonic')).toBe(false);
    const dmg = rpg.stats().damageMul;
    rpg.useItem('balm');
    expect(rpg.stats().damageMul).toBeCloseTo(dmg * 1.5);
    expect(rpg.buffs()).toEqual([{ stat: 'damage', mul: 1.5, left: 10 }]);
    rpg.dispatch({ type: 'tick', dt: 11 });
    expect(rpg.buffs()).toEqual([]);
    expect(rpg.state.playSeconds).toBe(11);
  });

  it('equips at most three owned charms and applies them', () => {
    const rpg = makeRpg();
    expect(rpg.equipCharm('c_dmg', true)).toBe(false); // not owned
    for (const c of ['c_dmg', 'c_hp', 'c_def', 'c_crit']) rpg.state.inventory[c] = 1;
    expect(rpg.equipCharm('c_dmg', true)).toBe(true);
    expect(rpg.equipCharm('c_hp', true)).toBe(true);
    expect(rpg.equipCharm('c_def', true)).toBe(true);
    expect(rpg.equipCharm('c_crit', true)).toBe(false);
    expect(rpg.equipCharm('tonic', true)).toBe(false);
    const st = rpg.stats();
    expect(st.maxHp).toBe(120);
    expect(st.defense).toBeCloseTo(0.2);
    expect(st.damageMul).toBeCloseTo(1.1);
    expect(rpg.equipCharm('c_hp', false)).toBe(true);
    expect(rpg.state.charms).toEqual(['c_dmg', 'c_def']);
    rpg.sell('c_dmg');
    expect(rpg.state.charms).toEqual(['c_def']);
  });

  it('upgrades weapons for cash + materials', () => {
    const rpg = makeRpg();
    expect(rpg.upgradeCost('jian')).toEqual({ cash: 200, materials: [{ id: 'part1', count: 3 }] });
    expect(rpg.upgradeCost('guandao')).toBeNull();
    expect(rpg.upgradeWeapon('jian')).toBe(false);
    rpg.state.cash = 250;
    rpg.state.inventory.part1 = 3;
    const ev: string[] = [];
    rpg.on((e) => ev.push(e.type));
    const before = rpg.playerHit('jian', 1, rpg.rollEnemy('rat', 1)).amount;
    expect(rpg.upgradeWeapon('jian')).toBe(true);
    expect(rpg.state).toMatchObject({ cash: 50, weapons: { jian: 2 } });
    expect(rpg.state.inventory.part1).toBeUndefined();
    expect(ev).toContain('weapon');
    expect(rpg.playerHit('jian', 1, rpg.rollEnemy('rat', 1)).amount).toBeGreaterThan(before);
  });

  it('equips weapons into the slot of their kind', () => {
    const rpg = makeRpg();
    rpg.equip('guandao');
    expect(rpg.state.melee).toBe('jian'); // not owned
    rpg.state.weapons.guandao = 1;
    rpg.state.weapons.firework = 1;
    rpg.equip('guandao');
    rpg.equip('firework');
    expect(rpg.state).toMatchObject({ melee: 'guandao', ranged: 'firework' });
  });

  it('pays kill xp and loot, with multi level-ups', () => {
    const rpg = makeRpg();
    const ev: string[] = [];
    rpg.on((e) => ev.push(e.type));
    const spec = { ...rpg.rollEnemy('rat', 1), xp: xpToNext(1) + xpToNext(2) + 5 };
    rpg.damagePlayer(50);
    rpg.dispatch(killEvent(spec, 5));
    expect(rpg.state.level).toBe(3);
    expect(rpg.state.xp).toBe(5);
    expect(rpg.state.hp).toBe(rpg.stats().maxHp);
    expect(ev.filter((t) => t === 'level_up')).toHaveLength(2);
    expect(ev).toContain('loot');
    expect(rpg.state.kills).toBe(1);
  });

  it('opens chests once, completes collectible sets, unlocks docks, respawns with a penalty', () => {
    const rpg = makeRpg();
    const cash = rpg.state.cash;
    expect(rpg.interact('chest')).toEqual({ ok: true });
    expect(rpg.interact('chest')).toEqual({ ok: false, reason: 'used' });
    expect(rpg.state.cash).toBe(cash + 50);
    expect(rpg.state.inventory.tonic).toBe(1);
    expect(rpg.interact('nope').ok).toBe(false);

    const ev: unknown[] = [];
    rpg.on((e) => ev.push(e));
    rpg.interact('coinspot');
    expect(ev).toContainEqual({ type: 'collectible', item: 'coin1', set: 'coins', have: 1, of: 2 });
    rpg.dispatch({ type: 'item_collected', item: 'coin2', count: 1 });
    expect(rpg.state.collectibles).toEqual(['coin1', 'coin2']);
    expect(rpg.state.cash).toBe(cash + 150);

    // docks wait for the Dragon Line; granting it attunes the home dock (5), using a dock attunes its level
    expect(rpg.state.docks).toEqual([]);
    expect(rpg.canInteract('dock4')).toEqual({ ok: false, reason: 'locked' });
    expect(rpg.interact('dock4')).toEqual({ ok: false, reason: 'locked' });
    rpg.state.flags['enabled:dock4'] = true; // a directive does not open it either
    expect(rpg.interact('dock4')).toEqual({ ok: false, reason: 'locked' });
    (rpg as unknown as { grant(r: { ability: 'dragonLine' }): void }).grant({ ability: 'dragonLine' });
    expect(rpg.state.docks).toEqual([5]);
    expect(rpg.interact('dock4')).toEqual({ ok: true });
    expect(rpg.state.docks).toEqual([4, 5]);
    expect(rpg.interact('dock4')).toEqual({ ok: true }); // reusable: opens travel again

    rpg.dispatch({ type: 'happening_cleared', id: 'blackout' });
    expect(rpg.state.cash).toBe(cash + 190);

    rpg.state.cash = 1000;
    expect(rpg.damagePlayer(10_000)).toEqual({ hp: 0, dead: true });
    rpg.setCheckpoint(4, 1, 2, 3);
    rpg.respawn();
    expect(rpg.state).toMatchObject({ cash: 950, hp: rpg.stats().maxHp, checkpoint: { level: 4, x: 1, y: 2, z: 3 } });
  });
});

describe('state + save', () => {
  it('caps at level 20', () => {
    const s = newGame();
    addXp(s, 10_000_000);
    expect(s.level).toBe(20);
    expect(s.xp).toBe(0);
  });

  it('round-trips through storage and fills missing fields on migrate', () => {
    const store = memoryStorage();
    const rpg = new Rpg(fixtureContent(), null, seeded(1), { storage: store });
    rpg.state.cash = 777;
    rpg.save();
    expect(store.data.has(SAVE_KEY)).toBe(true);
    expect(loadGame(store)?.cash).toBe(777);
    const partial = migrate(SAVE_VERSION, { level: 7, cash: 3 });
    expect(partial).toMatchObject({ level: 7, cash: 3, weapons: { jian: 1 }, abilities: { grapple: false } });
    expect(migrate(1, { level: 7 })).toBeNull(); // the pre-fix schema is dropped, not migrated (docs/SAVES.md)
    expect(migrate(99, {})).toBeNull();
    expect(deserialize('not json')).toBeNull();
    expect(deserialize(serialize(newGame()))).toEqual(newGame());
    expect(saveGame(newGame(), null)).toBe(false);
    expect(loadGame(null)).toBeNull();
    rpg.reset();
    expect(store.data.has(SAVE_KEY)).toBe(false);
    expect(rpg.state.cash).toBe(newGame().cash);
    expect(rpg.state.quests.m1.state).toBe('active');
  });

  it('throttles autosaves', () => {
    let saves = 0;
    const a = new AutoSaver(() => saves++, 10);
    expect(a.tick(1)).toBe(false); // nothing to save
    a.request();
    expect(a.tick(1)).toBe(true); // first save goes through
    a.request();
    expect(a.tick(5)).toBe(false);
    expect(a.tick(5)).toBe(true);
    a.request(true);
    expect(a.tick(0.1)).toBe(true);
    expect(saves).toBe(3);
  });

  it('autosaves from ticks after progress', () => {
    const store = memoryStorage();
    const rpg = new Rpg(fixtureContent(), null, seeded(1), { storage: store, autosaveSec: 5 });
    rpg.dispatch(killEvent(rpg.rollEnemy('rat', 1), 5));
    rpg.dispatch({ type: 'tick', dt: 0.016 });
    expect(loadGame(store)?.kills).toBe(1);
  });
});
