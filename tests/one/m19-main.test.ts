// The water main of mission 19 (src/one/m19/main19.ts): an ordinary pair of hands gets from the tunnel to the hatch, with the steam on; whoever falls stands on his last landing again; and
// in the city, where it stands at a quarter turn, its boxes lie where it is drawn.
import { expect, it } from 'vitest';
import type { Game, Mark } from '../../pages/one/types';
import { expectedTier } from '../../src/combat/balance';
import { Hand } from '../../src/combat/bot';
import { Fight } from '../../src/combat/fight';
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { Hazards } from '../../src/kit/hazards';
import { Set4 } from '../../src/look/hall/build';
import { M } from '../../src/metrics';
import { Climber } from '../../src/move/climber';
import { placed } from '../../src/one/m19/closed';
import { LEVEL } from '../../src/one/m19/hall';
import { blows, type Climbs, grips, MAIN, MAIN_AT, MAIN_MARKS, mainBuilds, waterMain, WAY } from '../../src/one/m19/main19';
import { Doorway } from '../../src/one/m3/where';
import { climbs19 } from './m19-main-hands';

const HERE = new Doorway({ x: 0, y: 0, z: 0 });
async function stands() {
  const set = new Set4(); mainBuilds(set); const start = MAIN_MARKS.start!, place = new Place(await Physics.create(), { solids: set.solids, anchors: [], updrafts: [], labels: [], spawn: start.at }), hero = new Climber(place, start.at, start.facing), said: string[] = [], heard: string[] = [], puts: string[] = [];
  const fight = new Fight({ place, hero, level: LEVEL, seed: 'main', nav: { nearest: () => null, path: () => null, lineClear: () => false } }); fight.fighter.grow(LEVEL, expectedTier(LEVEL)); hero.catches.grips('main', grips(HERE));
  const put = (m: string | Mark): void => { const k = typeof m === 'string' ? MAIN_MARKS[m]! : m; puts.push(String(m)); hero.teleport(k.at, k.facing); }, game = { hero, fight, put, says: (id: string) => { said.push(id); return () => undefined; }, sound: (s: string) => { heard.push(s); } } as unknown as Game;
  const steam = new Hazards(blows(HERE)), play = (await waterMain({ steam })({ game } as unknown as Parameters<ReturnType<typeof waterMain>>[0])) as Climbs; hero.teleport(start.at, start.facing); return { set, hero, fight, play, said, heard, puts };
}
it('is climbed to its hatch with the stick and the jump, and Shing says his three lines on the way', { timeout: 100_000 }, async () => {
  const a = await stands(), hand = new Hand(), look = { yaw: 0, pitch: 0 }, go = climbs19({ hero: a.hero, hand, look } as unknown as Parameters<typeof climbs19>[0]), at: string[] = []; let t = 0, how = 'on', leg = -1;
  for (; t < 150 && how === 'on'; t += M.tick) { hand.now += M.tick; go(a.play, t); if (a.play.use?.()) a.play.use()!.press(); a.fight.tick(hand, look); how = String(a.play.tick(M.tick)); if (a.play.leg !== leg) { leg = a.play.leg; at.push(`${t.toFixed(1)} s leg ${leg}`); } }
  const p: Vec = a.hero.pos, tells = `${how} after ${t.toFixed(0)} s at ${p.x.toFixed(1)} ${p.y.toFixed(1)} ${p.z.toFixed(1)}, life ${a.fight.fighter.hp.toFixed(0)}, put back ${a.puts.length}: ${at.join(', ')}`; expect(how, tells).toBe('done'); expect(a.puts.length, tells).toBeLessThan(3); expect(t, tells).toBeLessThan(110);
  expect(a.said).toEqual(['m19/water-main.pang', 'm19/water-main.doors', 'm19/water-main.goodnight']); expect(a.heard).toContain('groan'); expect(a.heard).toContain('hatch');
});
it('sets him back on the last landing he stood on when he falls', { timeout: 60_000 }, async () => {
  const a = await stands(), hand = new Hand(), run = (secs: number): void => { for (let i = 0; i < secs / M.tick; i++) { hand.now += M.tick; a.fight.tick(hand, { yaw: 0, pitch: 0 }); a.play.tick(M.tick); } };
  /* (before the first landing too: back to the pipe's end) */ a.hero.teleport({ ...WAY[0]!.to, y: 2.05 }, 0); run(0.5); expect(a.play.leg).toBe(1); a.hero.teleport({ x: 3.2, y: 0.05, z: -26.6 }, 0); run(1); expect(a.puts.splice(0)).toEqual(['l0']); expect(a.hero.pos.y).toBeCloseTo(2, 0); expect(a.play.leg).toBe(1);
  a.hero.teleport(MAIN_MARKS.l3!.at, 0); run(0.5); a.hero.teleport({ x: 0, y: 17, z: -25 }, 0); run(3); expect(a.puts).toEqual(['l3']); expect(a.hero.pos.y).toBeCloseTo(18, 0); expect(WAY[a.play.leg]!.by).toBe('run');
});
it('lies in the city as it is drawn: every landing has its floor there, and nothing stands in the way at its hatch', () => {
  const set = new Set4(); mainBuilds(set); const city = placed(set.solids, MAIN_AT), on = (x: number, y: number, z: number): boolean => { const p = MAIN_AT.to(x, y, z); return city.some((b) => Math.abs(p.x - b.x) < b.hx && Math.abs(p.y - b.y) < b.hy && Math.abs(p.z - b.z) < b.hz); };
  for (const { x, z, y } of MAIN.landings) for (const u of [0.1, 0.9]) for (const v of [0.1, 0.9]) expect(on(x[0] + (x[1] - x[0]) * u, y - 0.05, z[0] + (z[1] - z[0]) * v), `${y}`).toBe(true); expect(on(MAIN.hatch.x, MAIN.hatch.y + 1, MAIN.hatch.z)).toBe(false); expect(on(5, 20, -26) || on(4.3, 20, -26)).toBe(true);
});
