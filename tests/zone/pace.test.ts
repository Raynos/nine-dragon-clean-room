// How fast the levels come in the open street: the one check of the curve in src/zone/pay.ts. The street here is a list by the clock of a new player who
// was watched for ten minutes (22 Dec): eight plain foes a minute at level 1, then in every 75 s nine plain ones and an elite, a contract in every 105 s.
import { expect, it } from 'vitest';
import { Earner } from '../../src/zone/earn';
import personPart from '../../src/zone/parts/person';
import { foePay, levelAt, toNext, type Rank } from '../../src/zone/pay';
import type { Quest } from '../../src/zone/quest';

const STEP = 7.5, LAP = 75, CONTRACT = 105;
/** when he reaches each level, in seconds */
const street = (minutes: number, contracts = true): number[] => {
  const e = new Earner(personPart.fresh()), at: number[] = [0, 0]; let work = 0;
  for (let t = STEP; t < minutes * 60; t += STEP) {
    e.foe(e.person.level > 1 && t % LAP === 0 ? 'elite' : 'common', Math.min(6, e.person.level)); if (contracts && (work += STEP) >= CONTRACT) { work = 0; e.errand('contract'); }
    while (at.length <= e.person.level) at.push(t);
  }
  return at;
};
const quest = (level: number): Quest => ({ id: `m${level}`, kind: 'main', name: 'x', level, place: 'x', steps: [] });

it('level 2 after some 3 minutes in the street, 3 after 7 for one who only fights, between 5 and 6 with contracts, and each later one takes longer', () => {
  const only = street(60, false).map((t) => t / 60), work = street(60).map((t) => t / 60); console.info([only, work].map((at) => at.slice(2).map((m) => m.toFixed(1)).join(', ')).join(' | '));
  expect(only[2]).toBeGreaterThan(2.4); expect(only[2]).toBeLessThan(3.5); expect(only[3]).toBeGreaterThan(6.4); expect(only[3]).toBeLessThan(7.6); expect(work[3]).toBeGreaterThan(4.9); expect(work[3]).toBeLessThan(6.1); expect(work[4]).toBeGreaterThan(10.5); expect(only[4]).toBeLessThan(16.5);
  for (const at of [only, work]) for (let l = 2; l < at.length; l++) expect(at[l] - at[l - 1], `to level ${l}`).toBeGreaterThan(at[l - 1] - (at[l - 2] ?? 0));
});
it('work pays better than fighting whoever stands there, but it is not all that lifts him', () => { const saves = street(40, false)[5] / street(40)[5]; expect(saves).toBeGreaterThan(1.1); expect(saves).toBeLessThan(1.5); });
it('a gang two levels below him pays little, and the far weaker next to nothing', () => {
  const pays = (foe: number): number => foePay('common', foe, 6).xp / foePay('common', 6, 6).xp; expect(pays(5)).toBeGreaterThan(0.6); expect(pays(4)).toBeLessThan(0.3); expect(pays(2)).toBeLessThan(0.05);
});
it('a mission gives about a level, also when it had to lend him some', () => {
  for (let own = 1; own <= 8; own++) for (let q = 1; q <= 8; q++) {
    const e = new Earner(personPart.fresh()); Object.assign(e.person, { level: own, xp: Math.round(toNext(own) * 0.6) }); const was = own + 0.6; e.lends(q, own - 1); const from = Math.max(was, e.person.level); for (let i = 0; i < 40; i++) e.missionFoe(quest(q)); e.over(quest(q)); e.keeps();
    expect(e.person.level + e.share - from, `level ${own} in mission ${q}`).toBeLessThanOrEqual(1.01); expect(e.total).toBeGreaterThan(levelAt(q));
  }
});
