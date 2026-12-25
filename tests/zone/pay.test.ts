import { describe, expect, it } from 'vitest';
import { expectedTier, tierMul } from '../../src/combat/balance';
import { Rng } from '../../src/core/rng';
import { asks, drop, newGear, worth, type Item } from '../../src/game/items';
import { Earner } from '../../src/zone/earn';
import personPart from '../../src/zone/parts/person';
import { errand, firstPart, foePay, foePays, foesWorth, levelAt, MAX_LEVEL, mission, storyPiece, toNext, type Rank } from '../../src/zone/pay';
import bosses from '../../docs/research/v2-for-real/story-v2/bosses-and-zone.md?raw';
import zone from '../../docs/research/v2-for-real/plan/zone.md?raw';
import { BANDS, COUNTS, IN_CAMP, IN_GROUP } from '../../src/zone/plan';
import type { Quest } from '../../src/zone/quest';

/** the table in plan/zone.md, part 3.4: foe pays, foes' worth, to the next level, coins of that mission */
const TABLE = [
  [20, 26, 520, 91], [23, 44, 1012, 130], [26, 95, 2470, 174], [30, 135, 4050, 221], [35, 165, 5775, 272],
  [40, 195, 7800, 328], [46, 225, 10350, 388], [53, 255, 13515, 452], [61, 285, 17385, 520], [70, 315, 22050, 593],
  [81, 345, 27945, 670], [93, 375, 34875, 750], [107, 405, 43335, 836], [123, 435, 53505, 925], [142, 465, 66030, 1018],
  [163, 495, 80685, 1116], [187, 525, 98175, 1218], [215, 555, 119325, 1324], [248, 585, 145080, 1434], [285, 0, 0, 1364],
];
/** the level after 3, 6, 9, 12, 15 and 18 missions */
const LEVELS = { story: [4, 7, 10, 13, 16, 19], half: [4, 7, 10, 13, 16, 19], all: [4, 8, 11, 14, 17, 20] };

it('the formulas make the table of the plan', () => {
  TABLE.forEach(([pays, worthOf, next, coins], n) => {
    const level = n + 1, m = mission(level);
    expect(foePays(level), `foe at ${level}`).toBe(pays);
    if (next) { expect(foesWorth(level)).toBe(worthOf); expect(toNext(level)).toBe(next); }
    expect(Math.abs(m.end.coins + m.purse.coins - coins), `coins of mission ${level}`).toBeLessThanOrEqual(1);
    expect(m.end.xp + m.purse.xp).toBe(toNext(level));
  });
  expect(levelAt(20)).toBe(753882);
});

/** the row of the plan's table of how much there is, part 3.2 */
const row = (md: string, name: string): number[] => (new RegExp(`^\\| ${name} \\|(.*)\\|$`, 'm').exec(md)?.[1] ?? '').split('|').map((x) => Number(x.trim()) || 0).slice(0, 7);
it('counts what the plan counts: heads, camps, wanderers, elites and the rest', () => {
  const ROWS = { shares: 'Shares', missions: 'Main missions', sides: 'Side stories', jobs: 'Short jobs', heads: 'Heads', camps: 'Camps', groups: 'Wandering groups', elites: 'Elites' } as const;
  const differ = (md: string): string[] => Object.entries(ROWS).filter(([k, name]) => row(md, name).join() !== COUNTS[k as keyof typeof ROWS].join()).map(([k]) => k);
  expect(differ(zone)).toEqual([]);
  expect(differ(zone.replace(/^\| Heads .*$/m, '| Heads | 5 | 3 | 3 | 3 | 4 | 4 | 2 | 24 |')), 'as it was').toEqual(['heads']);
  // (the story's own chapter: 84 camps by band, and 12 heads beside the 12 of the missions)
  expect(row(bosses, '\\s*\\*\\*All\\*\\*\\s*')).toEqual([...COUNTS.camps]);
  expect(/That is ([\d, ]+), as in the zone plan/.exec(bosses)?.[1]).toBe(COUNTS.heads.join(', '));
});

const quest = (level: number, foes?: number): Quest => ({ id: `m-${level}`, kind: 'main', name: 'x', level, place: 'x', foes, steps: [] });
const errandOf = (kind: 'side' | 'job', level: number): Quest => ({ ...quest(level), kind });

/** Plays the zone foe by foe, with dice. `rest`: how much of everything that is no main mission he does.
 *  `runs`: how many of the mission foes he runs past. */
function play(rest: number, seed: number, runs = 0, cut?: Record<Rank, number>) {
  const rng = new Rng(seed), e = new Earner({ ...personPart.fresh(), /* (without what a new hero has in his pocket) */ coins: 0 }, seed), after: { level: number; total: number; coins: number }[] = [];
  let street = 0, owed = 0;
  /** does a share of a pile: over the whole game it comes out even */
  const some = (n: number, f: (level: number) => void, from: number, to: number): void => {
    for (let i = 0; i < n; i++) { owed += rest; if (owed >= 1 - 1e-9) { owed--; f(from + Math.floor((i + 0.5) / n * (to - from + 1))); } }
  };
  BANDS.forEach(([from, to], b) => {
    const todo: (() => void)[] = [], fight = (n: number, rank: Rank) => (level: number) => todo.push(() => { for (let i = 0; i < n; i++) { const p = e.foe(rank, level); street++; if (cut) e.take({ xp: -Math.round(p.xp * (1 - cut[rank])), coins: 0 }); } });
    some(COUNTS.camps[b], fight(IN_CAMP, 'common'), from, to); some(COUNTS.groups[b], fight(IN_GROUP, 'common'), from, to);
    some(COUNTS.elites[b], fight(1, 'elite'), from, to); some(COUNTS.rares[b], fight(1, 'rare'), from, to); some(COUNTS.heads[b], fight(1, 'boss'), from, to);
    some(COUNTS.sides[b], (l) => todo.push(() => e.over(errandOf('side', l))), from, to); some(COUNTS.jobs[b], (l) => todo.push(() => e.over(errandOf('job', l))), from, to);
    rng.shuffle(todo);
    const each = Math.ceil(todo.length / (to - from + 1));
    for (let level = from; level <= to; level++) {
      // (writers use as many foes as they like, and he may run past some of them)
      const n = rng.int(5, 60), m = quest(level, rng.chance(0.5) ? n : undefined);
      for (let i = 0; i < n; i++) if (!rng.chance(runs)) e.missionFoe(m);
      e.over(m);
      for (const f of todo.splice(0, each)) f();
      after.push({ level: e.person.level, total: e.total, coins: e.person.coins });
    }
  });
  return { after, street, person: e.person };
}
const at = (a: { level: number }[]): number[] => [3, 6, 9, 12, 15, 18].map((m) => a[m - 1].level);

describe('three players', () => {
  it('the main story alone: the experience and the coins of the table within 5% after every mission, however many foes there are', () => {
    for (const [seed, runs] of [[1, 0], [2, 0.5], [3, 1]]) {
      const { after } = play(0, seed, runs);
      let xp = 0, coins = 0;
      after.forEach((a, n) => {
        xp += toNext(n + 1); coins += TABLE[n][3];
        expect(Math.abs(a.total / xp - 1), `experience after ${n + 1}`).toBeLessThan(0.05);
        expect(Math.abs(a.coins / coins - 1), `coins after ${n + 1}`).toBeLessThan(0.05);
        expect(a.level, 'he is never below the next mission').toBe(Math.min(20, n + 2));
      });
      expect(at(after)).toEqual(LEVELS.story);
      expect(Math.abs(after[19].coins / 13824 - 1)).toBeLessThan(0.05);
    }
  });
  it.each([['half', 0.5], ['all', 1]] as const)('%s of the rest: the levels of the table', (who, rest) => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const { after, person, street } = play(rest, seed);
      const levels = at(after);
      if (seed === 1) console.info(`${who}: levels ${levels.join(', ')}; ${street} foes in the street; ${person.coins} coins, ${Math.round(after[17].total / 1000)}k experience after 18`);
      levels.forEach((l, i) => { expect(Math.abs(l - LEVELS[who][i]), `${who}, seed ${seed}: ${levels.join()}`).toBeLessThanOrEqual(who === 'all' ? 1 : 0); });
    }
  });
  it('the check notices pay that is too thin: heads and elites at three foes each, as they were', () => {
    const thin = play(1, 1, 0, { boss: 0.25, rare: 0.375, elite: 0.6, common: 0.6 }).after;
    expect(at(thin)).not.toEqual(LEVELS.all);
  });
  it('camps alone: 5,985 foes to level 20, 6 h 14 at the sixteen a minute of the open street', () => {
    const e = new Earner(personPart.fresh());
    let foes = 0;
    while (e.person.level < 20) { e.foe('common', e.person.level); foes++; }
    expect(Math.abs(foes / 5985 - 1)).toBeLessThan(0.05);
    expect(Math.abs(foes / 16 / 60 / 6.23 - 1)).toBeLessThan(0.05);
  });
});

describe('gear', () => {
  const best = (level: number): number => { const t = expectedTier(level); return tierMul(t + worth({ id: 1, base: 'rail-jian', grade: 3, level } as Item, level)) / tierMul(t) - 1; };
  it('the best blade still adds 10% at level 20', () => {
    expect(best(1)).toBeCloseTo(0.187, 2);
    expect(best(20)).toBeCloseTo(0.1, 2);
    for (let l = 2; l <= 20; l++) expect(best(l)).toBeLessThan(best(l - 1));
  });
  it('the story fills each slot twice: Fine to level 8, Master after', () => {
    const all = Array.from({ length: 20 }, (_, n) => storyPiece(n + 1)).filter((p) => p !== null);
    expect(all.length).toBe(10);
    for (const s of new Set(all.map((p) => p.slot))) expect(all.filter((p) => p.slot === s).length).toBe(2);
    expect(all.map((p) => p.grade)).toEqual([1, 1, 1, 1, 2, 2, 2, 2, 2, 2]);
  });
  it('an hour of camps at level 10: about 2,900 coins and 40 things, three of them Master, and none of the best', () => {
    const rng = new Rng(5), gear = newGear(), e = new Earner(personPart.fresh()), grades = [0, 0, 0, 0], HOURS = 40;
    e.person.level = 10;
    for (let n = 0; n < 240 * HOURS; n++) {
      const p = foePay('common', 10, 10); e.person.coins += p.coins;
      const { item } = drop(rng, gear, { level: 10, rank: 'common' }, 10);
      if (item) grades[item.grade]++;
    }
    expect(Math.abs(e.person.coins / HOURS / 2900 - 1)).toBeLessThan(0.05);
    const things = grades.reduce((a, b) => a + b) / HOURS;
    expect(things).toBeGreaterThan(36); expect(things).toBeLessThan(46);
    expect(grades[2] / HOURS).toBeGreaterThan(2.4); expect(grades[2] / HOURS).toBeLessThan(4);
    expect(grades[3]).toBe(0);
    expect(asks({ id: 1, base: 'rail-jian', grade: 2, level: 10 } as Item)).toBeGreaterThan(1100);
    expect(asks({ id: 1, base: 'rail-jian', grade: 2, level: 10 } as Item)).toBeLessThan(1250);
  });
});

it('nothing is paid twice: a purse half spent when the page closes goes on from there', () => {
  const q = quest(5, 10), whole = new Earner(personPart.fresh()), cut = new Earner(personPart.fresh());
  for (let n = 0; n < 7; n++) whole.missionFoe(q);
  whole.over(q);
  for (let n = 0; n < 4; n++) cut.missionFoe(q);
  const back = new Earner(personPart.read(JSON.parse(JSON.stringify(cut.person))));
  back.over(q);
  expect(back.total).toBe(whole.total);
  expect(back.person.coins).toBe(whole.person.coins);
  expect(back.person.purse).toEqual({ xp: {}, coins: {} });
  for (let n = 0; n < 50; n++) back.missionFoe({ ...q, id: 'again' });
  expect(back.total - whole.total, 'more foes than the purse was meant for').toBe(mission(5).purse.xp);
});
it('pays the first part of a side story like a street fight, up to 200, and never less than what happens in the street', () => {
  expect(firstPart(3).xp).toBe(198); expect(firstPart(4).xp).toBe(200); for (let l = 1; l <= MAX_LEVEL; l++) { const was = errand('event', l), now = firstPart(l); expect(now.xp).toBeGreaterThanOrEqual(was.xp); expect(now.xp - was.xp, `level ${l}`).toBeLessThanOrEqual(200); expect(now.coins).toBe(was.coins); }
});
