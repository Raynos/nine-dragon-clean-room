// The packs the win rates are measured on, and one fight against one of them.
import { expect } from 'vitest';
import { ORDINARY } from '../../src/combat/bot';
import { KINDS, type KindId } from '../../src/foes/data';
import { ring } from './ring';
import { share } from './watch';

export const PACKS: [string, number, KindId[]][] = [
  ['Golden Carp, level 1', 1, ['cleaver_boy', 'cleaver_boy', 'toll_shooter']],
  ['Golden Carp, level 2', 2, ['cleaver_boy', 'cleaver_boy', 'toll_shooter', 'runner']],
  ['Neon Visors, level 3', 3, ['visor_blade', 'visor_blade', 'visor_gunner']],
  ['Painted Faces, level 4', 4, ['painted_knife', 'painted_knife', 'rope_dart', 'lantern_smoker']],
  ['Neon Visors, level 5', 5, ['visor_blade', 'visor_blade', 'visor_gunner', 'lookout']],
  ['jiangshi and a smoker, level 6', 6, ['hopper', 'hopper', 'hopper', 'lantern_smoker']],
];
/** one fight to the end: `kinds` at level `foes` against a hero of level `hero` */
export const fight = async (kinds: KindId[], hero: number, foes: number, seed: number, skill = ORDINARY, met = new Map<string, number>()) => {
  const r = await ring({ level: hero, seed });
  const fs = r.face(kinds, 9, foes);
  r.play(skill, seed).met = met;
  r.run(120, () => r.fighter.down || (fs.every((f) => !f.alive) && !r.fight.fighting));
  return { won: r.fighter.alive && !r.fight.fighting, left: share(r), t: r.fight.time };
};

/** An elite met for the first time, and by somebody who has met each of its blows twice: lost sometimes at first, then learned. */
export async function tries(kind: KindId, lv: number): Promise<void> {
  const RUNS = 40;
  let first = 0, third = 0, t = 0;
  for (let s = 1; s <= RUNS; s++) {
    const a = await fight([kind], lv, lv, s);
    if (a.won) { first++; t += a.t; }
    if ((await fight([kind], lv, lv, s + 200, ORDINARY, new Map(KINDS[kind].attacks.map((x) => [`${kind} ${x.id}`, 2])))).won) third++;
  }
  console.info(`${KINDS[kind].name} at level ${lv}: first try ${first}/${RUNS} won, in ${(t / first).toFixed(0)} s; knowing its moves ${third}/${RUNS}`);
  expect(first / RUNS).toBeGreaterThan(0.5); expect(first / RUNS).toBeLessThan(0.92);
  expect(third / RUNS).toBeGreaterThan(0.85);
  expect(third).toBeGreaterThan(first);
}

// A pack of the hero's own level, played by an ordinary hand with human limits (combat/bot.ts): it should win
// nearly always, be hurt doing it, and be done in 12 to 22 seconds.
const RUNS = 20, mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;

/** An ordinary player wins most packs of their level, and it costs them. */
export async function atLevel(packs: typeof PACKS): Promise<void> {
  const rows: string[] = [];
  let wins = 0, hurt = 0;
  for (const [name, lv, kinds] of packs) {
    const runs = [];
    for (let s = 1; s <= RUNS; s++) runs.push(await fight(kinds, lv, lv, s));
    const won = runs.filter((x) => x.won), secs = mean(won.map((x) => x.t)), left = mean(won.map((x) => x.left));
    wins += won.length; hurt += runs.filter((x) => x.left < 1).length;
    rows.push(`${name.padEnd(32)} ${won.length}/${RUNS} won, ${secs.toFixed(0)} s (${Math.min(...won.map((x) => x.t)).toFixed(0)} to ${Math.max(...won.map((x) => x.t)).toFixed(0)}), health left ${Math.round(left * 100)}%`);
    expect(won.length / RUNS, name).toBeGreaterThanOrEqual(0.75);
    expect(secs, name).toBeGreaterThan(12); expect(secs, name).toBeLessThan(22);
    expect(left, name).toBeGreaterThan(0.25); expect(left, name).toBeLessThan(0.75);
  }
  console.info(`at level\n${rows.join('\n')}`);
  expect(wins / (RUNS * packs.length)).toBeGreaterThan(0.85);
  expect(hurt / (RUNS * packs.length)).toBeGreaterThan(0.9);
}
