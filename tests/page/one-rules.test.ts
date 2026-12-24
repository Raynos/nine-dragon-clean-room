// No film of a mission may be lost: whoever falls, dies or stands alone in it does so because he should (pages/one/rules.ts, film.ts)
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { alone } from '../../pages/one/alone';
import { film } from '../../pages/one/film';
import { mayFall, mayLose } from '../../pages/one/rules';
import type { Beat, Cue, Playing } from '../../pages/one/types';

/** every film of the missions, those that play in the city too, by the name its list of beats gives it */
const FILES = [...readdirSync('src/one/stories/city', { recursive: true }).map(String).filter((f) => f.endsWith('.ts')).map((f) => `src/one/stories/city/${f}`), ...readdirSync('src/one', { recursive: true }).map(String).filter((f) => /^m\d+(-play|\/index)\.ts$/.test(f)).map((f) => `src/one/${f}`)];
const FILMS = FILES.flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/(?:film|plays|filmed)\('([\w-]+)'/g)].map((m) => [f, m[1]] as const));

/** 28 s in which he is pushed off the roof after 18, as in C3, with a man left on it. `hands`: what a film's maker forgot to take away */
const pushed = (hands?: Playing['hands']): { beat: Beat; him: { pos: { x: number; y: number; z: number }; dead: boolean } } => {
  let t = 0; const him = { pos: { x: 0, y: 2.9, z: 0 }, dead: false };
  return { him, beat: () => ({ hands, lens: () => ({ eye: him.pos, look: { yaw: 0, pitch: 0 }, fov: 40 }), tick(dt) { t += dt; if (t > 18) him.pos.y = Math.max(-24.6, him.pos.y - 14 * dt); return t > 45 ? 'done' : 'on'; }, stop() {} }) };
};
/** the page's own order: the film's tick, then the rules */
const plays = (p: Playing, him: ReturnType<typeof pushed>['him'], rules: { fall: typeof mayFall; lose: typeof mayLose }): string => {
  const left = alone(true), man = [{ pos: { x: 0, y: 2.9, z: 2 }, alive: true }]; let filmed = false;
  for (let t = 0; t < 60; t += 1 / 60) {
    if (rules.fall(p, filmed) && him.pos.y < 2.9 - 16) him.dead = true;
    const is = p.tick(1 / 60), lonely = left(1 / 60, him.pos, man); if (is === 'done') return him.dead ? 'dead' : 'done'; if (rules.lose(p, filmed) && (him.dead || lonely)) return `lost after ${t.toFixed(0)} s`;
    filmed = !!p.lens?.(1 / 60);
  } return 'never done';
};

describe('a film in which he falls off the car', () => {
  it('broke off in the middle under the rules of that morning', async () => {
    const { beat, him } = pushed('none'), old = { fall: (p: Pick<Playing, 'duel'> | null) => !p?.duel, lose: () => true };
    expect(plays(await film('c3', beat)({ fresh: false } as Cue), him, old)).toMatch(/^lost after (19|20) s$/);
  });
  it('finds the films of the missions', () => { expect(FILMS.map(([, id]) => id)).toEqual(expect.arrayContaining(['c2', 'c3', 'view', 'slip', 'coat', 'collar', 'nine', 'c7', 'c8'])); });
  for (const [file, id] of FILMS) for (const hands of ['none', undefined] as const) it(`${id} of ${file} goes on to its end${hands ? '' : ', though its maker left him his hands'}`, async () => {
    const { beat, him } = pushed(hands); expect(plays(await film(id, beat)({ fresh: false } as Cue), him, { fall: mayFall, lose: mayLose })).toBe('done');
  });
  it('and a fight can still be lost, and a fall in it still ends', () => { expect(mayLose({ hands: 'all' })).toBe(true); expect(mayLose({})).toBe(true); expect(mayFall({})).toBe(true); expect(mayFall({ duel: true })).toBe(false); expect(mayLose(null)).toBe(false); });
});
