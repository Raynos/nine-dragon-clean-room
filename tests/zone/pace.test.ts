// How fast the levels come in the open street: the one check of the curve in src/zone/pay.ts. The street here is a list of what somebody quick beats in
// a lap, by times measured on the page (22 Dec): a lap of the three camps with two contracts takes him 75 s, an event comes in every second one.
import { expect, it } from 'vitest';
import { Earner } from '../../src/zone/earn';
import personPart from '../../src/zone/parts/person';
import { foePay, levelAt, toNext, type Rank } from '../../src/zone/pay';
import type { Quest } from '../../src/zone/quest';

const LAP: readonly (readonly [at: number, rank: Rank, over: 0 | 1, n: number])[] = [[10, 'common', 0, 4], [38, 'common', 1, 2], [58, 'elite', 1, 1], [68, 'common', 0, 3]], SECS = 75;
/** when he reaches each level, in seconds */
const street = (minutes: number, contracts = true): number[] => {
  const e = new Earner(personPart.fresh()), at: number[] = [0, 0], sees = (t: number): void => { while (at.length <= e.person.level) at.push(t); };
  for (let lap = 0; lap * SECS < minutes * 60; lap++) {
    for (const [t, rank, over, n] of LAP) { for (let i = 0; i < n; i++) e.foe(rank, Math.min(6, e.person.level + over)); if (lap < 2 && t === 10) e.foe('rare', Math.min(6, e.person.level + 1)); sees(lap * SECS + t); }
    if (contracts) { e.errand('contract'); e.errand('contract'); } if (lap % 2) e.errand('event'); sees(lap * SECS + SECS);
  }
  return at;
};
const quest = (level: number): Quest => ({ id: `m${level}`, kind: 'main', name: 'x', level, place: 'x', steps: [] });

it('level 2 after some 2 minutes in the street, 3 after 6, 4 after 12 to 15, and each later one takes longer', () => {
  const at = street(60).map((t) => t / 60); console.info(at.slice(2).map((m) => m.toFixed(1)).join(', '));
  expect(at[2]).toBeGreaterThan(1.4); expect(at[2]).toBeLessThan(2.8); expect(at[3]).toBeGreaterThan(4.8); expect(at[3]).toBeLessThan(7.2); expect(at[4]).toBeGreaterThan(11.5); expect(at[4]).toBeLessThan(15.5);
  for (let l = 4; l < at.length; l++) expect(at[l] - at[l - 1], `to level ${l}`).toBeGreaterThan(at[l - 1] - at[l - 2]);
});
it('contracts are not what lifts him: without their experience he is nearly as fast', () => { expect(street(30, false)[4] / street(30)[4]).toBeLessThan(1.25); });
it('a gang two levels below him pays little, and the far weaker next to nothing', () => {
  const pays = (foe: number): number => foePay('common', foe, 6).xp / foePay('common', 6, 6).xp; expect(pays(5)).toBeGreaterThan(0.6); expect(pays(4)).toBeLessThan(0.3); expect(pays(2)).toBeLessThan(0.05);
});
it('a mission gives about a level, also when it had to lend him some', () => {
  for (let own = 1; own <= 8; own++) for (let q = 1; q <= 8; q++) {
    const e = new Earner(personPart.fresh()); Object.assign(e.person, { level: own, xp: Math.round(toNext(own) * 0.6) }); const was = own + 0.6; e.lends(q, own - 1); const from = Math.max(was, e.person.level); for (let i = 0; i < 40; i++) e.missionFoe(quest(q)); e.over(quest(q)); e.keeps();
    expect(e.person.level + e.share - from, `level ${own} in mission ${q}`).toBeLessThanOrEqual(1.01); expect(e.total).toBeGreaterThan(levelAt(q));
  }
});
