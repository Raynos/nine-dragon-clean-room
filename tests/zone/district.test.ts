// What a district covers and how far off it is (src/zone/city/district.ts), and that the cards which exist name themselves rightly.
import { expect, test } from 'vitest';
import { CARDS, FAR, NEAR, SPOTS, away, inside, seen, settle, settledBy, settles, whose, type Box, type Card } from '../../src/zone/city/district';
import { closed } from '../../src/zone/city/edge';
import { spot as street } from '../../src/districts/west-market/where';
import { FIRST, spot } from '../../src/zone/city/marks';

const box: Box = { min: { x: 0, y: 0, z: 0 }, max: { x: 10, y: 5, z: 10 } };
const piece = (x: number, hx: number) => ({ x, y: 2, z: 5, hx, hy: 1, hz: 1 });

test('a piece is covered only when all of it lies in the box', () => {
  expect(inside(piece(5, 4), box)).toBe(true); expect(inside(piece(9.5, 1), box)).toBe(false); expect(inside(piece(20, 1), box)).toBe(false);
});
test('how far a place is from a box: nothing inside, straight to its nearest corner outside', () => {
  expect(away({ x: 3, y: 3, z: 3 }, box)).toBe(0); expect(away({ x: 13, y: 9, z: 5 }, box)).toBeCloseTo(5); expect(FAR).toBeGreaterThan(NEAR);
});
test('every card has a name and a number of its own, and its spots lie in or beside its box, or where one walks in it', () => {
  expect(new Set(CARDS.map((c) => c.id)).size).toBe(CARDS.length); const wholes = CARDS.filter((c) => !c.partOf && !c.story); expect(new Set(wholes.map((c) => c.number)).size).toBe(wholes.length);
  for (const c of CARDS.filter((q) => q.story)) expect([c.number, c.partOf], `${c.id} is the ground of a story, and no district`).toEqual([0, undefined]);
  for (const c of CARDS.filter((q) => !q.story)) { expect(Number.isInteger(c.number) && c.number >= 1 && c.number <= 24, `${c.id} has a number of the plan`).toBe(true); if (c.partOf) expect(wholes.find((w) => w.id === c.partOf), `${c.id} is a part`).toMatchObject({ number: c.number, name: c.name }); }
  for (const c of CARDS) for (const [k, m] of Object.entries(c.spots)) expect(Math.min(...[c.box, /* (its long bridge or road is outside the box) */ ...(c.walk ?? [])].map((b) => away(m.at, b))), `${c.id}/${k}`).toBeLessThan(20);
});
const mark = (x: number) => ({ at: { x, y: 0, z: 0 }, facing: 0 });
const two = (): Card[] => {
  const way = (to: string) => ({ at: { x: 0, y: 0, z: 0 }, facing: 0, wide: 4, high: 3, to }), whole = { number: 1, name: '', box };
  return [{ ...whole, id: 'a', open: true, spots: { rise: mark(1) }, ways: [way('b')], after: { mission: 'over', card: { open: undefined, spots: { rise: mark(2) } } } }, { ...whole, id: 'b', open: true, spots: {}, ways: [way('a')] }];
};
test('a card that changes with a mission does so for whoever has finished it, twice does no harm, and with another save it is as before', () => {
  const cards = two(), [a] = cards; settle(() => false, cards); expect([a!.open, a!.spots.rise!.at.x]).toEqual([true, 1]);
  for (let i = 0; i < 2; i++) settle((id) => id === 'over', cards); expect([a!.open, a!.spots.rise!.at.x]).toEqual([undefined, 2]); settle(() => false, cards); expect([a!.open, a!.spots.rise!.at.x]).toEqual([true, 1]);
});
test('a card may change more than once: the last mission he has finished counts alone, however the others stand, and nothing of an earlier one stays', () => {
  const cards = two(), [a] = cards, b = cards[1]!, is = (...done: string[]): unknown[] => { settle((id) => done.includes(id), cards); return [a!.open, a!.spots.rise!.at.x, a!.walk, settledBy()]; }, walk = [box];
  a!.after = { ...a!.after!, then: [{ mission: 'again', card: { walk } }, { mission: 'last', card: { spots: { rise: mark(3) } } }] }; const first = b.spots;
  expect(is()).toEqual([true, 1, undefined, []]); expect(is('over')).toEqual([undefined, 2, undefined, ['over']]); expect(is('over', 'again')).toEqual([true, 1, walk, ['again', 'over']]);
  expect(is('over', 'again', 'last')).toEqual([true, 3, undefined, ['again', 'last', 'over']]); expect(is('last')).toEqual([true, 3, undefined, ['last']]); expect(is('over')).toEqual([undefined, 2, undefined, ['over']]); expect(is()).toEqual([true, 1, undefined, []]); expect(b.spots).toBe(first);
});
test('a district that is shut for him then has its shutter at the others\' ways', () => {
  const cards = two(), done = (): boolean => false; expect(closed(cards, done)).toEqual([]); settle(() => true, cards); expect(closed(cards, done).map((w) => w.to)).toEqual(['a']);
});
test('whoever works something out of the cards hears of it, and no spot of a district that is shut for him is found', () => {
  let n = 0; settles(() => { n++; }); expect(n).toBe(1); const c = CARDS.find((d) => d.after)!, { mission, card } = c.after!, open = c.open;
  try {
    settle((id) => id === mission); expect(n).toBe(2); expect(Object.keys(SPOTS).filter((k) => k.startsWith(`${c.id}/`)).length).toBe(Object.keys(card.spots ?? c.spots).length); if (!c.open && CARDS.some((d) => d.open)) expect(spot(`${c.id}/rise`)).toBeNull();
  } finally { settle(() => false); } expect(c.open).toBe(open);
});
test('a hall is not drawn from the deck over it, but is from the edge of a hole in that deck, and it does not flicker there', () => {
  const card = { unseen: [box, { min: { x: 7.5, y: 0, z: 0 }, max: { x: 20, y: 5, z: 10 } }] }, at = (x: number, y = 2.5): { x: number; y: number; z: number } => ({ x, y, z: 5 });
  expect(seen({}, at(5), true)).toBe(true); expect(seen(card, at(5), true)).toBe(false); expect(seen(card, at(-1), false)).toBe(true); expect(seen(card, at(5, 9), false)).toBe(true);
  expect(seen(card, at(0.5), true)).toBe(true); expect(seen(card, at(0.5), false)).toBe(false); expect(seen(card, at(8.7), true), 'where two boxes meet').toBe(false);
});
test('whoever comes into the city for the first time stands at the square\'s first place, not where one gets up there after a defeat', () => {
  const square = CARDS.find((c) => c.id === 'dragon-gate')!; expect(square.open).toBe(true); expect(FIRST.at).toEqual(square.spots.first!.at); expect(FIRST.at).not.toEqual(square.spots.rise!.at);
});
test('at the edge of a district he is still in it for a few steps, but not up on the roof that is the next one\'s ground', () => {
  const at = (id: string, min: Box['min'], max: Box['max']): Card => ({ id, number: 1, name: '', open: true, box: { min, max }, spots: {} }), hall = at('hall', { x: 0, y: 0, z: 0 }, { x: 10, y: 5, z: 10 }), square = at('square', { x: -20, y: 5, z: -20 }, { x: 30, y: 20, z: 30 }), all = [hall, square];
  const is = (x: number, y: number, was: string | null): string | undefined => whose({ x, y, z: 5 }, was, all)?.id;
  expect(is(5, 2, null)).toBe('hall'); expect(is(12, 2, 'hall')).toBe('hall'); expect(is(12, 2, null)).toBeUndefined(); expect(is(5, 5.2, 'hall')).toBe('square'); expect(is(5, 2, 'square')).toBe('hall');
});

test('the name follows the floor he stands on, at every border: for players, with the fence off, and once all are open', () => {
  const whole = (c: Card | null | undefined): string => c?.partOf ?? c?.id ?? 'nobody', wrong: string[] = [], shut = CARDS.map((c) => ({ ...c, open: undefined })), all = CARDS.map((c) => ({ ...c, open: true as const }));
  /** the two stairs into the market's hall are its own, up to the doors of both neighbours */ const STAIRS: Readonly<Record<string, string>> = { 'dragon-gate/stair': 'night-market', 'the-well/stair-head': 'night-market' };
  for (const [how, cards] of [['players', CARDS], ['fence off', shut], ['all open', all]] as const) {
    const is = (x: number, y: number, z: number, want: string, was: string | null = null): void => { const got = whole(whose({ x, y, z }, was, cards)); if (got !== want) wrong.push(`${how}: ${want} at ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)} is called ${got}`); };
    // West Market's street with Kitchen Line's terrace beside it, and Porters' Row south of it
    for (let s = -35; s <= 98; s += 1) for (const q of [-7, 0, 3.8]) for (const was of [null, 'west-market']) { const [x, y, z] = street(s, q); is(x, y, z, 'west-market', was); }
    for (let s = -103; s <= -38; s += 1) for (const q of [-7, 0, 3.8]) { const [x, y, z] = street(s, q); is(x, y, z, 'west-market'); expect(whose({ x, y, z }, null, cards)?.id).toBe('porters-row'); }
    // each place by name, of every district whose card counts: Red Door and its lane, the square and Station Road, the towers
    for (const c of cards) if (c.open || how !== 'players') for (const [name, { at }] of Object.entries(c.spots)) if (away(at, c.box) === 0) is(at.x, at.y, at.z, STAIRS[`${c.id}/${name}`] ?? whole(c));
  }
  expect(wrong).toEqual([]);
});
