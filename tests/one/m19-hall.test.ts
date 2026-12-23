// The valve hall of mission 19 as the page has it (src/one/m19/hall.ts): its own walls and floor, its beats one after the other. The rules alone are in m19-valves.test.ts.
import { expect, it } from 'vitest';
import type { Beat, Cue, Game, Playing } from '../../pages/one/types';
import { M } from '../../src/metrics';
import { mission } from '../../src/one/m19';
import { hallOf, pairs } from '../../src/one/m19/hall';
import { HALL, VALVES, type Valves } from '../../src/one/m19/valves';
import { Run } from '../../src/one/run';
import { City, Visit } from '../../src/zone/visit';
import { open, type Bare } from './m12-bare';

type On = Playing & { valves: Valves };
const begins = async (g: Bare, pair: 0 | 1 | 2, o: { fresh?: boolean; tries?: number } = {}): Promise<On> => (await (pairs(pair) as Beat)({ game: g as unknown as Game, place: g, fresh: !!o.fresh, tries: o.tries ?? 0 } as unknown as Cue)) as On;
function plays(g: Bare, p: On) {
  const { hand, fight, hero } = g, look = g.cam as unknown as { yaw: number; pitch: number };
  // (as long as one of a pair stands, it isn't won: they are held in a far corner)
  const step = (): string => { hand.now += M.tick; for (const [i, f] of p.valves.men.entries()) if (!f.gone) Object.assign(f.pos, { x: hero.pos.x > 0 ? -12 : 12, y: 0.02, z: 4.4 - i }); fight.tick(hand, look as never); for (const e of [...g.extras]) e.tick?.(M.tick); return p.tick(M.tick) as string; };
  /** on foot, straight there, and his hands on it */
  const turns = (n: number): void => {
    const at = p.valves.at(n); hand.release('interact'); for (let k = 0; k < 60 * 25; k++) { const dx = at.x - hero.pos.x, dz = at.z - hero.pos.z, d = Math.hypot(dx, dz); if (d < 0.6) break; look.yaw = Math.atan2(-dx, -dz); hand.move.x = 0; hand.move.y = 1; step(); }
    hand.move.x = hand.move.y = 0; expect(Math.hypot(at.x - hero.pos.x, at.z - hero.pos.z), `the way to wheel ${n}`).toBeLessThan(VALVES.near); hand.press('interact'); for (let k = 0; k < 90 && p.valves.open <= n; k++) step(); hand.release('interact'); step(); expect(p.valves.open).toBe(n + 1);
  };
  return { step, turns, alone() { for (const f of p.valves.men) fight.remove(f); } };
}
it('can be opened by the page: every step of the story has its beat, and what is not built stops it', async () => {
  const nobody = async (): Promise<never> => { throw new Error('not opened here'); }, places = Object.fromEntries(Object.keys(mission.places).map((id) => [id, nobody]));
  expect(() => new Run('m19', mission.beats, { visit: new Visit(new City(null), null), starts: mission.starts as never, places })).not.toThrow();
  for (const id of ['studio', 'highest']) { const p = (await (mission.starts[id] as Beat)({} as Cue)) as Playing; expect(p.stays).toBe(true); expect(p.black).toContain('still being built'); for (let k = 0; k < 600; k++) expect(p.tick(M.tick)).toBe('on'); }
});
it('lets him walk to each wheel, and hands the open ones on from pair to pair', { timeout: 120_000 }, async () => {
  const g = await open(mission, 'valves', 19), hall = hallOf(g as unknown as Game); let p = await begins(g, 0, { fresh: true });
  for (const pair of [0, 1, 2] as const) {
    if (pair) p = await begins(g, pair); const b = plays(g, p); expect(p.count).toBe(`Wheels ${pair * 2} of 6`); for (const n of [[0, 1], [2, 3], [4]][pair]!) b.turns(n); b.alone(); expect(b.step()).toBe('done'); p.stop();
  }
  expect(hall.open).toBe(5); expect(hall.works.flood.depth({ x: 0, y: 0, z: 0 })).toBeLessThan(VALVES.shin); expect(Math.abs(g.hero.pos.x)).toBeLessThan(HALL.hx);
});
it('leaves a pair with one wheel shut to the next one, and the lamps burn again however the dark ends', { timeout: 120_000 }, async () => {
  const g = await open(mission, 'valves', 19), hall = hallOf(g as unknown as Game), p = await begins(g, 0, { fresh: true }), b = plays(g, p); b.turns(0); b.alone(); expect(b.step()).toBe('done'); p.stop();
  const q = await begins(g, 1); expect([...q.valves.tricks].sort()).toEqual(['steam', 'water']); expect(q.valves.due).toBe(1); q.stop();
  const d = await begins(g, 2, { fresh: true }), c = plays(g, d); expect(d.valves.open).toBe(4); c.alone(); for (let k = 0; k < 60 * (VALVES.lamp + 0.2); k++) c.step(); expect(hall.dark).toBe(true); d.stop();
  const again = await begins(g, 2, { tries: 1 }); expect(hall.dark).toBe(false); expect(again.valves.open).toBe(4); again.stop();
});
