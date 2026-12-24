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
import { CAR, NINE } from '../../src/rides/train';
import { WayBack } from '../../src/move/cars';

/** as the real train has it (SixTen.moves): so long off the roof (s), and he is on it again */ const LOW = 3;
async function aboard(seed: string) {
  const place = new Place(await Physics.create(), { solids: [{ tone: 'floor', x: 0, y: TRACK.y - 0.55, z: TRACK.z, hx: 260, hy: 0.5, hz: 4 }], anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: TRACK.y + 6, z: TRACK.z } }), rides = new Rides(place.phys, []);
  const hero = new Climber(place, { x: 0, y: TRACK.y + 8, z: TRACK.z }, 0); let train: CityTrain | null = null;
  const fight: Fight = new Fight({ place, hero, level: LEVEL, seed, nav: { nearest: () => null, path: () => null, lineClear: () => false }, aboard: () => !!train?.aboard, moved: () => { rides.tick(hero); train?.moved(); } });
  fight.fighter.grow(LEVEL, expectedTier(LEVEL)); const t = (train = new CityTrain(place.phys, rides, fight, DOWN19.from, true)), p = t.roofs.point(DOWN19.car, 0, 0); hero.teleport({ ...p, y: p.y + 0.04 }, -Math.PI / 2); t.ride.aboard = DOWN19.car;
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

/** on to his place on the rolling train, a dodge or a run that way, and the furthest he came to the side: in the car's own frame */
const goesTo = (a: Awaited<ReturnType<typeof aboard>>, x: number, z: number, turn: number, how: 'dodge' | 'run' | 'twice' | 'leap', car: number = DOWN19.car): { side: number; up: number; st: string } => {
  const { hero, train, fight } = a, hand = new Hand(), look = { yaw: turn, pitch: 0 }, at = train.roofs.point(car, x, z);
  hero.teleport({ ...at, y: at.y + 0.04 }, 0); train.ride.aboard = car; hero.stamina = M.staminaMax; let side = 0;
  for (let i = 0; i < 100; i++) {
    hand.now += M.tick; train.goes('west', DOWN19.rolls); hand.move = i >= 20 && i < 80 ? { x: 0, y: 1 } : { x: 0, y: 0 };
    if (how === 'leap' ? i === 34 : how !== 'run' && (i === 24 || (how === 'twice' && i === 52))) hand.tap(how === 'leap' ? 'jump' : 'dodge'); fight.tick(hand, look); side = Math.max(side, Math.abs(hero.pos.z - TRACK.z));
  } return { side, up: hero.pos.y - train.roofs.point(car, 0, 0).y, st: hero.st };
};
it('has a rail that he does not dodge or run over, from the middle or from half a metre inside it; a leap goes over', { timeout: 110_000 }, async () => {
  const a = await aboard('rail'), over: string[] = []; let far = 0, tried = 0; a.play.stop(); expect(a.fight.foes.filter((f) => f.alive && !f.gone)).toEqual([]);
  for (const [x, z] of [[0, 0], [CAR.hx - 0.6, 2], [0.6 - CAR.hx, -2], [0, CAR.hz - 0.4]] as const) for (let k = 0; k < 20; k++) for (const how of ['dodge', 'twice', 'run'] as const) {
    const r = goesTo(a, x, z, (k * Math.PI) / 10, how); tried++; far = Math.max(far, r.side); if (r.side > CAR.hx || Math.abs(r.up) > 0.3) over.push(`${how} from ${x.toFixed(2)} ${z.toFixed(1)} to ${k * 18} deg: ${r.side.toFixed(2)} m to the side, ${r.up.toFixed(1)} up, ${r.st}`);
  }
  console.log(`RAIL ${tried} tried, ${far.toFixed(2)} m to the side at most; over it: ${over.join(' | ') || 'none'}`); expect(over).toEqual([]); expect(far, 'and he did get to it').toBeGreaterThan(1);
  // (and at the two ends of the train: on the last car, where he is put back, a dodge went off behind it)
  for (const [car, z] of [[0, CAR.hz - 0.6], [NINE, 0.6 - CAR.hz]] as const) for (let k = 0; k < 20; k++) for (const how of ['dodge', 'twice', 'run'] as const) { const r = goesTo(a, 0, z, (k * Math.PI) / 10, how, car); if (r.side > CAR.hx || Math.abs(r.up) > 0.3) over.push(`car ${car}: ${how} to ${k * 18} deg: ${r.up.toFixed(1)} up, ${r.st}`); }
  expect(over).toEqual([]);
  expect([0, Math.PI].map((yaw) => goesTo(a, 0, 0, yaw, 'leap').side > CAR.hx), 'a leap').toEqual([true, true]); a.train.end();
});
