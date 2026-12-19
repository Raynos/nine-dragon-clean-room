import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { read } from '../../src/game/save';
import { known, standOn } from '../../src/game/where';
import { HandCity } from '../../src/ground/city';
import { SUNNY } from '../../src/ground/sunny';
import { QuestLog } from '../../src/quests/log';
import { MAIN } from '../../src/quests/main';
import { SIDES } from '../../src/quests/sides';

beforeAll(() => standOn(new HandCity(SUNNY)));
afterAll(() => standOn(null));

describe('a game kept in the old city', () => {
  const offered = [...MAIN, ...SIDES].filter((q) => SUNNY.some((p) => p.id === q.district));
  for (const q of MAIN.slice(0, 6)) it(`goes on from ${q.name}`, () => {
    const done = MAIN.slice(0, MAIN.indexOf(q)).map((x) => x.id);
    const raw = JSON.stringify({ v: 1, at: 0, shape: 'old', steps: { [q.id]: q.steps[1].text }, state: { progress: { level: 3, xp: 5, coins: 40 }, quests: { done, on: { [q.id]: 1 }, flags: [], carry: [], tracked: q.id }, spot: { at: { x: 1, y: 250, z: 2 }, on: `${q.district}:heart` }, lifts: [], seconds: 60 } });
    const got = read(raw);
    expect(got).not.toBeNull();
    const { save, sure } = got as Exclude<typeof got, null | 'newer'>;
    expect(sure).toBe(false);
    expect(known(save.spot.on), save.spot.on).toBe(true);
    const log = new QuestLog(offered, save.quests);
    for (const l of log.live()) expect(offered.map((x) => x.id)).toContain(l.quest.id);
    expect(() => log.tracked()).not.toThrow();
  });
});
