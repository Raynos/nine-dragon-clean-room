import { describe, expect, it } from 'vitest';
import { WEAPONS } from '../src/game/data/weapons';
import type { NpcDef, QuestDef } from '../src/game/types';
import { esc, extraQuestOffers, fmtTime, mapRows, maxAffordable, rewardParts, typeStep } from '../src/ui/ui-logic';

const quest = (id: string): QuestDef => ({ id, kind: 'side', name: id, level: 1, summary: '', steps: [], reward: {} });
const npc = (choices: NonNullable<NpcDef['dialogue'][number]['choices']>): NpcDef => ({
  id: 'n', name: 'N', zh: '恩', place: 'square', look: 'elder', dialogue: [{ id: 'root', lines: ['hi'], choices }],
});

describe('ui logic', () => {
  it('escapes html', () => {
    expect(esc(`<b a="1">'&'</b>`)).toBe('&lt;b a=&quot;1&quot;&gt;&#39;&amp;&#39;&lt;/b&gt;');
    expect(esc(undefined)).toBe('');
  });

  it('only appends quest offers the dialogue tree does not reach', () => {
    const n = npc([
      { text: 'Yes', action: { type: 'accept', quest: 'a' } },
      { text: 'Gated', action: { type: 'accept', quest: 'b' }, if: 'flag_x' },
    ]);
    const offers = extraQuestOffers(n, [quest('a'), quest('b'), quest('c')], () => false);
    expect(offers.map((q) => q.id)).toEqual(['b', 'c']);
    expect(extraQuestOffers(n, [quest('b')], () => true)).toEqual([]);
    expect(extraQuestOffers(undefined, [quest('a')], () => true).map((q) => q.id)).toEqual(['a']);
  });

  it('builds the nine map rows top-down with travel and quest markers', () => {
    const lv: Record<string, number> = { rat_alley: 5, market_cross: 4 };
    const rows = mapRows(5, [4, 5], true, ['rat_alley', 'market_cross', 'nowhere'], (id) => lv[id]);
    expect(rows.map((r) => r.level)).toEqual([9, 8, 7, 6, 5, 4, 3, 2, 1]);
    const r5 = rows.find((r) => r.level === 5)!, r4 = rows.find((r) => r.level === 4)!, r9 = rows[0];
    expect(r5).toMatchObject({ here: true, dock: true, canTravel: false, targets: ['rat_alley'] });
    expect(r4).toMatchObject({ here: false, dock: true, canTravel: true, targets: ['market_cross'] });
    expect(r9).toMatchObject({ dock: false, canTravel: false, targets: [] });
    expect(mapRows(5, [4], false, [], () => undefined).some((r) => r.canTravel)).toBe(false);
  });

  it('caps affordable quantities', () => {
    expect(maxAffordable(100, 30)).toBe(3);
    expect(maxAffordable(10, 30)).toBe(0);
    expect(maxAffordable(1e6, 1, 50)).toBe(50);
  });

  it('formats rewards and time', () => {
    expect(rewardParts({ xp: 1200, cash: 30, items: [{ id: 'tea', count: 3 }], weapon: 'crossbow', ability: 'dragonLine' }, (id) => id.toUpperCase(), WEAPONS))
      .toEqual(['1,200 XP', '30 文', 'TEA ×3', 'Repeating Crossbow', 'Dragon Line']);
    expect(fmtTime(45)).toBe('45s');
    expect(fmtTime(125)).toBe('2m 05s');
    expect(fmtTime(3725)).toBe('1h 02m');
  });

  it('types at a fixed rate and stops at the end', () => {
    expect(typeStep(0, 100, 0.5, 60)).toBe(30);
    expect(typeStep(90, 100, 1, 60)).toBe(100);
  });
});
