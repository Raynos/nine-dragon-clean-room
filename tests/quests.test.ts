import { describe, expect, it } from 'vitest';
import { questXp } from '../src/game/balance';
import { deserialize, serialize } from '../src/game/save';
import type { RpgEvent } from '../src/game/types';
import { killEvent, makeRpg } from './fixtures';

function recorder(rpg: ReturnType<typeof makeRpg>) {
  const events: RpgEvent[] = [];
  rpg.on((e) => events.push(e));
  return events;
}

/** Completes m1 (talk + 3 rat kills on level 5). */
function doM1(rpg: ReturnType<typeof makeRpg>) {
  rpg.dispatch({ type: 'npc_talked', npc: 'granny' });
  for (let i = 0; i < 3; i++) rpg.dispatch(killEvent(rpg.rollEnemy('rat', 1), 5));
}

describe('quest engine', () => {
  it('auto-starts the first giver-less main quest and tracks it', () => {
    const rpg = makeRpg();
    expect(rpg.state.quests.m1.state).toBe('active');
    expect(rpg.tracked()?.id).toBe('m1');
    expect(rpg.tracked()?.targets).toEqual(['teahouse']);
    expect(rpg.questViews('available').map((q) => q.id)).toEqual(['b1']);
  });

  it('progresses talk and kill objectives, emits directives, completes with rewards', () => {
    const rpg = makeRpg();
    const ev = recorder(rpg);
    rpg.dispatch({ type: 'npc_talked', npc: 'someone_else' });
    expect(rpg.state.quests.m1.step).toBe(0);
    rpg.dispatch({ type: 'npc_talked', npc: 'granny' });
    expect(rpg.state.quests.m1.step).toBe(1);
    expect(ev).toContainEqual({ type: 'world', quest: 'm1', directive: { spawn: [{ typeId: 'rat', place: 'rat_alley', count: 3 }], banner: 'The rats come' } });
    expect(ev).toContainEqual({ type: 'banner', text: 'The rats come', sub: 'First Steps' });
    expect(rpg.activeDirectives()).toHaveLength(1);
    expect(rpg.tracked()?.targets).toEqual(['rat_alley']);

    // wrong city level does not count, wrong type does not count
    rpg.dispatch(killEvent(rpg.rollEnemy('rat', 1), 4));
    rpg.dispatch(killEvent(rpg.rollEnemy('sweeper', 2), 5));
    expect(rpg.state.quests.m1.counts).toEqual([0]);
    for (let i = 0; i < 3; i++) rpg.dispatch(killEvent(rpg.rollEnemy('rat', 1), 5));
    expect(ev.filter((e) => e.type === 'objective' && e.quest === 'm1' && e.step === 1).map((e) => e.type === 'objective' && e.count)).toEqual([1, 2, 3]);
    expect(ev).toContainEqual({ type: 'dialogue', speaker: 'granny', lines: ['Well done.'] });
    expect(rpg.state.quests.m1.state).toBe('done');
    expect(ev).toContainEqual({ type: 'quest_done', quest: 'm1', reward: { xp: 100, cash: 20, weapon: 'crossbow' } });
    expect(rpg.state.weapons.crossbow).toBe(1);
    expect(rpg.state.ranged).toBe('crossbow');
    expect(rpg.activeDirectives()).toHaveLength(0);
    // next main has a giver: available, not started
    expect(rpg.state.quests.m2.state).toBe('available');
    expect(ev).toContainEqual({ type: 'quest_available', quest: 'm2' });
  });

  it('respects givers, dialogue roots, locks enabled by directives and ability rewards', () => {
    const rpg = makeRpg();
    expect(rpg.acceptQuest('m2')).toBe(false); // m1 not done yet
    doM1(rpg);
    expect(rpg.questsFromNpc('granny').available.map((q) => q.id)).toEqual(['m2']);
    expect(rpg.dialogueRoot('granny')?.id).toBe('m2');
    rpg.doDialogueAction('granny', { type: 'accept', quest: 'm2' });
    expect(rpg.state.quests.m2.state).toBe('active');
    expect(rpg.interact('seal')).toEqual({ ok: false, reason: 'locked' });
    rpg.dispatch({ type: 'place_entered', place: 'shrine' });
    expect(rpg.activeDirectives()[0].directive.enable).toEqual(['seal']);
    expect(rpg.interact('seal')).toEqual({ ok: true });
    expect(rpg.state.abilities.grapple).toBe(true);
    // no xp given: the level default applies
    expect(rpg.questViews('done').map((q) => q.id)).toContain('m2');
    expect(rpg.dialogueRoot('granny')?.id).toBe('root');
  });

  it('handles collect (inventory counts), traverse, dungeon, boss and level objectives', () => {
    const rpg = makeRpg();
    doM1(rpg);
    rpg.acceptQuest('m2');
    rpg.dispatch({ type: 'place_entered', place: 'shrine' });
    rpg.dispatch({ type: 'item_collected', item: 'ledger', count: 1 }); // before m3 starts
    rpg.interact('seal');
    expect(rpg.state.quests.m3.state).toBe('active');
    expect(rpg.state.quests.m3.counts).toEqual([1, 0]); // the ledger already held counts
    rpg.dispatch({ type: 'item_collected', item: 'ledger', count: 1 });
    rpg.dispatch({ type: 'traversed', kind: 'grapple', amount: 500 });
    rpg.dispatch({ type: 'traversed', kind: 'glide', amount: 60 });
    expect(rpg.tracked()?.objectives.map((o) => o.count)).toEqual([2, 60]);
    rpg.dispatch({ type: 'traversed', kind: 'glide', amount: 60 });
    expect(rpg.state.quests.m3.step).toBe(1);
    expect(rpg.state.inventory.ledger).toBeUndefined(); // quest items are handed in
    expect(rpg.tracked()?.targets).toEqual(['fort_breach']);
    rpg.dispatch({ type: 'dungeon_cleared', dungeon: 'restaurant' });
    rpg.dispatch({ type: 'dungeon_cleared', dungeon: 'fort' });
    const boss = rpg.rollEnemy('general');
    expect(boss.boss).toBe(true);
    rpg.dispatch(killEvent(boss, 1));
    expect(rpg.state.quests.m3.step).toBe(2);
    rpg.dispatch({ type: 'level_entered', cityLevel: 2 });
    rpg.dispatch({ type: 'level_entered', cityLevel: 1 });
    expect(rpg.state.quests.m3.state).toBe('done');
    expect(rpg.state.inventory.tonic).toBe(2);
    expect(rpg.tracked()).toBeNull();
  });

  it('completes a level objective at once when already on that level', () => {
    const rpg = makeRpg();
    rpg.dispatch({ type: 'level_entered', cityLevel: 1 });
    doM1(rpg);
    rpg.acceptQuest('m2');
    rpg.dispatch({ type: 'place_entered', place: 'shrine' });
    rpg.dispatch({ type: 'item_collected', item: 'ledger', count: 2 });
    rpg.interact('seal');
    rpg.dispatch({ type: 'traversed', kind: 'glide', amount: 100 });
    rpg.dispatch({ type: 'dungeon_cleared', dungeon: 'fort' });
    rpg.dispatch(killEvent(rpg.rollEnemy('general'), 1));
    expect(rpg.state.quests.m3.state).toBe('done');
  });

  it('gates side quests on minLevel and kill filters on archetype + place', () => {
    const rpg = makeRpg();
    expect(rpg.state.quests.s1).toBeUndefined();
    rpg.dispatch(killEvent({ ...rpg.rollEnemy('brute', 6), xp: 5000 }, 4)); // levels up past 4
    expect(rpg.state.level).toBeGreaterThanOrEqual(4);
    expect(rpg.state.quests.s1.state).toBe('available');
    expect(rpg.acceptQuest('s1')).toBe(true);
    expect(rpg.tracked()?.id).toBe('m1'); // a side quest does not steal tracking from main
    rpg.dispatch(killEvent(rpg.rollEnemy('sweeper', 3), 5, 'rat_alley'));
    rpg.dispatch(killEvent(rpg.rollEnemy('sweeper', 3), 5, 'sweeper_yard'));
    expect(rpg.state.quests.s1.counts).toEqual([1]);
    rpg.dispatch(killEvent(rpg.rollEnemy('sweeper', 3), 5, 'sweeper_yard'));
    expect(rpg.state.quests.s1.state).toBe('done');
  });

  it('runs repeatable bounties from the wall', () => {
    const rpg = makeRpg();
    expect(rpg.bountyBoard().map((b) => b.id)).toEqual(['b1']);
    expect(rpg.acceptQuest('b1')).toBe(true);
    expect(rpg.bountyBoard()[0].state).toBe('active');
    const cash = rpg.state.cash;
    rpg.dispatch(killEvent(rpg.rollEnemy('sweeper', 2), 5));
    expect(rpg.state.bountiesDone).toEqual(['b1']);
    expect(rpg.state.cash).toBeGreaterThanOrEqual(cash + 30);
    expect(rpg.state.quests.b1.state).toBe('available');
    expect(rpg.acceptQuest('b1')).toBe(true);
  });

  it('fills in default quest xp from the level', () => {
    const rpg = makeRpg();
    const ev = recorder(rpg);
    doM1(rpg);
    rpg.acceptQuest('m2');
    rpg.dispatch({ type: 'place_entered', place: 'shrine' });
    rpg.interact('seal');
    const done = ev.find((e) => e.type === 'quest_done' && e.quest === 'm2');
    expect(done).toEqual({ type: 'quest_done', quest: 'm2', reward: { ability: 'grapple', xp: questXp(2, 'main') } });
  });

  it('survives a save / load round trip mid-step and re-emits directives', () => {
    const rpg = makeRpg();
    rpg.dispatch({ type: 'npc_talked', npc: 'granny' });
    rpg.dispatch(killEvent(rpg.rollEnemy('rat', 1), 5));
    const loaded = deserialize(serialize(rpg.state));
    expect(loaded).toEqual(rpg.state);
    const again = makeRpg(loaded);
    expect(again.state.quests.m1).toEqual({ step: 1, counts: [1], state: 'active' });
    expect(again.activeDirectives().map((d) => d.quest)).toEqual(['m1']);
    for (let i = 0; i < 2; i++) again.dispatch(killEvent(again.rollEnemy('rat', 1), 5));
    expect(again.state.quests.m1.state).toBe('done');
  });

  it('filters dialogue choices by condition', () => {
    const rpg = makeRpg();
    expect(rpg.dialogueRoot('granny')?.choices?.map((c) => c.text)).toEqual(['Shop']);
    rpg.doDialogueAction('granny', { type: 'flag', flag: 'knows' });
    expect(rpg.dialogueRoot('granny')?.choices?.map((c) => c.text)).toEqual(['Shop', 'Secret']);
    expect(rpg.check('quest:m1')).toBe(true);
    expect(rpg.check('!done:m1')).toBe(true);
    expect(rpg.check('level>=2')).toBe(false);
  });
});
