// What the chain's player counts as standing on one spot: tools/chain/stands.mjs
import { expect, it } from 'vitest';
// @ts-expect-error a tool without types
import { STAND, still, watches } from '../../tools/chain/stands.mjs';

interface Look { t: number; x: number; y: number; z: number; busy: boolean }
const plays = (secs: number, at: (t: number) => Partial<Look>): number[] => { const f = still(STAND) as (q: Look) => { secs: number } | null, all: number[] = []; for (let t = 0; t < secs; t += 1 / 30) { const s = f({ t, x: 0, y: 0, z: 0, busy: false, ...at(t) }); if (s) all.push(Math.round(s.secs)); } return all; };
it('says it once, when he goes on, and how long it was', () => { expect(plays(60, (t) => ({ x: t < 30 ? 0.4 * Math.sin(t) : t - 30 }))).toEqual([31]); });
it('says nothing of a short stand, nor of one in a talk, a film or a fight', () => { expect(plays(60, (t) => ({ x: Math.floor(t / 15) * 5 }))).toEqual([]); expect(plays(60, (t) => ({ x: t < 40 ? 0 : 9, busy: t > 10 && t < 35 }))).toEqual([]); });
it('says nothing while he walks', () => { expect(plays(60, (t) => ({ z: 3 * t }))).toEqual([]); });
it('counts in the page itself, from its pictures', () => {
  const asked: ((now: number) => void)[] = [], pos = { x: 0, y: 62.5, z: 0 }, page: { one: unknown; hisStands?: string[] } = { one: { game: { hero: { pos }, fight: { foes: [] } } } };
  new Function('window', 'requestAnimationFrame', watches)(page, (f: (now: number) => void) => asked.push(f)); for (let t = 0; t < 40; t += 0.1) { pos.x = t < 25 ? 0 : 4; asked.shift()!(t * 1000); } expect(page.hisStands).toEqual(['25 s at 0.0 62.5 0.0']);
});
