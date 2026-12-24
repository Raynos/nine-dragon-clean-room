// The 6:10 with no power, in the city (src/one/m19/downhill.ts), as strong as he is by then: an ordinary player wins on it before the western cliff; nobody of hers stands firm while
// the sparks fly; and whoever stands about to the end of the line gets there too.
import { expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import { expectedTier } from '../../src/combat/balance';
import { Bot, Hand, ORDINARY } from '../../src/combat/bot';
import { Fight } from '../../src/combat/fight';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { Rides } from '../../src/core/rides';
import { M } from '../../src/metrics';
import { Climber } from '../../src/move/climber';
import { DOWN19, type Downhill, downhill } from '../../src/one/m19/downhill';
import { LEVEL } from '../../src/one/m19/hall';
import type { SixTen } from '../../src/one/m2/line';
import { CityTrain, type End, TRACK } from '../../src/rides/city-train';
import { WayBack } from '../../src/move/cars';

/** as the real train has it (SixTen.moves): so long off the roof (s), and he is on it again */ const LOW = 3;
async function aboard(seed: string) {
  const place = new Place(await Physics.create(), { solids: [{ tone: 'floor', x: 0, y: TRACK.y - 0.55, z: TRACK.z, hx: 260, hy: 0.5, hz: 4 }], anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: TRACK.y + 6, z: TRACK.z } }), rides = new Rides(place.phys, []);
  const hero = new Climber(place, { x: 0, y: TRACK.y + 8, z: TRACK.z }, 0); let train: CityTrain | null = null;
  const fight: Fight = new Fight({ place, hero, level: LEVEL, seed, nav: { nearest: () => null, path: () => null, lineClear: () => false }, aboard: () => !!train?.aboard, moved: () => { rides.tick(hero); train?.moved(); } });
  fight.fighter.grow(LEVEL, expectedTier(LEVEL)); const t = (train = new CityTrain(place.phys, rides, fight, DOWN19.from)), p = t.roofs.point(DOWN19.car, 0, 0); hero.teleport({ ...p, y: p.y + 0.04 }, -Math.PI / 2); t.ride.aboard = DOWN19.car;
  const way = new WayBack(hero, rides.rides); way.fight = fight; let low = 0;
  const back = (): boolean => { way.tick(); low = !t.aboard && hero.pos.y < TRACK.y + 3 ? low + M.tick : 0; if (low < LOW) return false; low = 0; const to = way.find(), at = to?.at ?? t.roofs.nearest(hero.pos)!; hero.teleport({ ...at, y: at.y + 0.04 }, to?.facing ?? 0); return true; };
  const sounds: string[] = [], six = { train: t, roofs: t.roofs, glow: 0, point: (i: number, x: number, z: number) => t.roofs.point(i, x, z), goes: (way: End, pace: number) => t.goes(way, pace) }, game = { fight, hero, sound: (s: string) => { sounds.push(s); } } as unknown as Game;
  const play = await downhill({ six: six as unknown as SixTen } as unknown as Downhill)({ game } as unknown as Parameters<ReturnType<typeof downhill>>[0]);
  return { fight, hero, train: t, six, sounds, back, play };
}
/** until the beat says it is over, or so many seconds */
const plays = (a: Awaited<ReturnType<typeof aboard>>, hand: Hand, look: { yaw: number; pitch: number }, secs: number, each: () => void): { said: string; secs: number } => {
  for (let i = 0; i < secs / M.tick; i++) { each(); a.fight.tick(hand, look); a.back(); const said = a.play.tick(M.tick); if (said !== 'on') return { said: String(said), secs: i * M.tick }; } return { said: 'on', secs };
};

it('is won by an ordinary player before the cliff, and they stagger while the sparks fly', { timeout: 110_000 }, async () => {
  const told: string[] = [];
  for (const seed of ['a', 'b', 'c']) {
    const a = await aboard(seed), bot = new Bot(a.fight, ORDINARY, seed); let struck = 0, off = 0; const r = plays(a, bot.hand, bot.look, 150, () => { bot.think(); if (a.six.glow > 0.9) struck += a.fight.director.tells.filter((x) => !x.struck).length; if (a.hero.pos.y < TRACK.y + 3) off++; });
    told.push(`${seed}: ${r.said} after ${r.secs.toFixed(0)} s at x ${a.train.x.toFixed(0)}, ${a.play.count}, ${a.sounds.length} squeals, ${struck} ticks of a blow in the sparks, ${off} off the roof, life ${a.fight.fighter.hp.toFixed(0)}`); a.play.stop(); a.train.end();
  } console.log(`DOWNHILL ${told.join(' | ')}`); for (const x of told) { expect(x).toContain('done'); expect(x).toContain('6 of 6'); expect(x).toContain(' 0 ticks of a blow'); }
});
it('ends at the cliff for whoever only stands there, and leaves nobody of hers on the roof', { timeout: 60_000 }, async () => {
  const a = await aboard('still'), hand = new Hand(), r = plays(a, hand, { yaw: 0, pitch: 0 }, 150, () => { hand.now += M.tick; a.fight.fighter.hp = a.fight.fighter.maxHp; });
  expect(r.said).toBe('done'); expect(a.train.v).toBeLessThan(0.05); expect(a.fight.foes.filter((f) => f.alive && !f.gone)).toEqual([]);
});
