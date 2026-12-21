import { expect, it } from 'vitest';
import { Hand } from '../../src/combat/bot';
import { fullMagazines } from '../../src/combat/loadout';
import { read, write } from '../../src/game/save';
import { freshSave, type GameSave } from '../../src/game/state';
import { M } from '../../src/metrics';
import { beginSunny } from '../game/sunny';
import { walk } from './walk';

function reopen(s: GameSave): GameSave {
  const kept = read(write(s));
  if (!kept || kept === 'newer') throw Error('Expected a readable Stack save');
  return kept.save;
}

it('keeps the selected weapons, drawn stance and individual spent magazines across a real return', async () => {
  await walk('Open the Stack');
  const save = freshSave();
  save.progress.level = 6;
  const a = await walk('Find the ranged weapons', save);
  a.tick(40);
  for (const action of ['nextMelee', 'nextMelee', 'nextRanged', 'nextRanged'] as const) {
    a.hand.tap(action);
    a.tick(25);
  }
  a.hand.tap('fire'); a.tick(20);
  const state = reopen(a.game.kept());
  expect(state.weapons).toEqual({ melee: 'guandao', ranged: 'firework', drawn: 'ranged', ammo: { ...fullMagazines(), firework: 2 } });
  const b = await walk('Return with a loaded firework launcher', state);
  expect(b.game.fight.fighter.weapon.id).toBe('firework');
  expect(b.game.fight.fighter.ammo).toBe(2);
  expect(b.game.fight.fighter.charge).toBe(0);
  b.hand.tap('holster'); b.tick(20);
  expect(b.game.fight.fighter.weapon.id).toBe('guandao');
});

it('migrates existing saves and discards weapons or magazines that the level does not allow', async () => {
  await walk('Read old weapon data');
  const save = freshSave();
  expect(reopen(save).weapons).toEqual({ melee: 'jian', ranged: 'crossbow', drawn: 'melee', ammo: fullMagazines() });
  save.progress.level = 3;
  save.weapons = { melee: 'guandao', ranged: 'rail-rifle', drawn: 'ranged', ammo: { crossbow: -1, firework: 0, 'rail-rifle': 1 } };
  const restored = reopen(save).weapons;
  expect(restored).toEqual({ melee: 'jian', ranged: 'crossbow', drawn: 'ranged', ammo: { ...fullMagazines(), crossbow: 0 } });
  save.progress.level = 1;
  expect(reopen(save).weapons?.drawn).toBe('melee');
});

it('keeps the Sunny City weapon unlocks and old crossbow controls through the game entry point', async () => {
  const { game } = await beginSunny('Original Courier kit', {
    save: () => { const s = freshSave(); s.progress.level = 4; return s; },
  });
  const hand = new Hand(), look = { yaw: 0, pitch: 0 };
  const press = (action: Parameters<Hand['tap']>[0]) => {
    hand.tap(action);
    for (let i = 0; i < 30; i++) { hand.now += M.tick; game.tick(hand, look); }
  };
  const f = game.fight.fighter;
  expect(f.stackKit).toBe(false);
  press('nextMelee');
  expect(f.weapon.id).toBe('butterfly');
  press('nextMelee');
  expect(f.weapon.id).toBe('jian');
  press('holster'); press('nextRanged'); press('fire');
  expect(f.weapon.id).toBe('crossbow');
  expect(f.ammo).toBe(7);
  expect(game.kept().weapons).toBeUndefined();
}, 30000);
