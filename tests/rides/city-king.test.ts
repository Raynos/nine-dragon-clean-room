// The Rail King on the roofs of the city's 6:10 (src/rides/city-king.ts), with the real bodies and somebody who fights as the ordinary player does: the train goes to and fro under them,
// the arms of the signals come down before it, he bows to every one of them, and he yields. Thrown off, Tao stands before him again, and the King keeps his wounds.
import { expect, it } from 'vitest';
import { Bot, ORDINARY, type Skill } from '../../src/combat/bot';
import { Fight } from '../../src/combat/fight';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { Rides } from '../../src/core/rides';
import { M } from '../../src/metrics';
import { Climber } from '../../src/move/climber';
import { CityKing, type KingEvent, RIDE } from '../../src/rides/city-king';
import { CityTrain, TRACK } from '../../src/rides/city-train';
import { blows, KING } from '../../src/rides/king';
import { NINE } from '../../src/rides/train';

async function meets(seed: string, level = 3, skill: Skill = ORDINARY) {
  const place = new Place(await Physics.create(), { solids: [{ tone: 'floor', x: 0, y: TRACK.y - 0.55, z: TRACK.z, hx: 260, hy: 0.5, hz: 4 }], anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: TRACK.y + 6, z: TRACK.z } }), rides = new Rides(place.phys, []);
  const hero = new Climber(place, { x: 0, y: TRACK.y + 8, z: TRACK.z }, 0), heard: KingEvent[] = []; let train: CityTrain | null = null, king: CityKing | null = null;
  const fight: Fight = new Fight({ place, hero, level, seed, nav: { nearest: () => null, path: () => null, lineClear: () => false }, aboard: () => !!train?.aboard, moved: () => { rides.tick(hero); train?.moved(); king?.tick(); } });
  train = new CityTrain(place.phys, rides, fight); const p = train.roofs.point(NINE, 0, 0); hero.teleport(p, 0); train.ride.aboard = NINE;
  king = new CityKing(train, fight, level, (e) => heard.push(e)); const stands = (): void => { const m = king!.mine; hero.teleport(m.at, m.facing); train!.ride.aboard = NINE; }; stands();
  const bot = new Bot(fight, skill, seed, { ranged: false, hook: false, heavy: true }), { hand, look } = bot; look.yaw = king.mine.facing + Math.PI; let seen: unknown = null, react = 0.45, n = 0; const slid = new WeakSet<object>();
  const stick = (x: number, z: number): void => { const s = Math.sin(look.yaw), c = Math.cos(look.yaw); hand.move.x = c * x - s * z; hand.move.y = -s * x - c * z; };
  const run = (secs: number, o: { ducks?: boolean; each?: () => boolean | void } = {}): number => { let t = 0; for (; t < secs; t += M.tick) {
    const due = king!.passing.due(hero.pos), { foe } = king!; if (due && due.beam !== seen) { seen = due.beam; n++; react = 0.32 + 0.3 * Math.abs((Math.sin(n * 12.9898) * 43758.5453) % 1); } bot.think();
    const tell = fight.director.tells.find((q) => q.foe === foe && !q.struck && q.attack.mul > 0);
    if (tell && tell.strikeAt - fight.time < 0.42 && hero.grounded && hero.st === 'move' && !slid.has(tell)) { const x = foe.pos.x - hero.pos.x, z = foe.pos.z - hero.pos.z, d = Math.hypot(x, z) || 1; stick(x / d, z / d); hand.tap('dodge'); slid.add(tell); }
    else if (o.ducks !== false && due && due.t < react && !king!.passing.low && hero.grounded) { stick(king!.way === 'west' ? -1 : 1, 0); hand.release('attack'); hand.tap('dodge'); }
    fight.tick(hand, look); if (o.each?.()) break;
  } return t; };
  /** as the page has it: off the roof is a fall, and after it he is on it again, before the King */
  let gone = 0; const rises = (): void => {
    if (!hero.dead && hero.pos.y < king!.mine.at.y - 2.5) hero.die(9); const lost = fight.fighter.down && !hero.dead; if (!lost && !hero.dead) { gone = 0; return; } if ((gone += M.tick) < 0.5) return;
    fight.fighter.revive(); hero.revive(king!.mine.at, king!.mine.facing, fight.fighter.maxHp); train!.ride.aboard = NINE; if (lost) king!.again();
  };
  return { place, hero, fight, train, king, heard, run, stands, rises };
}
it('goes to and fro with the two of them until he yields, and he has bowed to every arm', async () => {
  for (const seed of ['one', 'two', 'three']) {
    const o = await meets(seed), { king, train, fight, heard, run } = o; king.begins(); let off = 0, most = 0;
    const t = run(420, { each: () => { if (!king.yielded) { most = Math.max(most, train.v); const { foe } = king; if (!train.roofs.nearest(foe.pos)) off++; } o.rises(); return king.yielded; } });
    expect(king.yielded).toBe(true); expect(off).toBe(0); expect(t).toBeGreaterThan(35); expect(t).toBeLessThan(120); expect(heard.filter((e) => e.type === 'ducked').length).toBeGreaterThan(1); expect(most).toBeLessThan(5.5); expect(king.share).toBeLessThanOrEqual(KING.least.third + 0.01); king.end(); expect(fight.foes.length).toBe(0);
  }
}, 110_000);
it('lets no arm down in the first third, nor so near before him that he could not see it, and strikes whoever stands under one', async () => {
  const o = await meets('arms'), { king, train, fight, hero, heard, run } = o; king.begins(); run(6); expect(heard.some((e) => e.type === 'arm')).toBe(false); king.foe.hp = king.foe.maxHp * 0.6; let near = Infinity; const was = new Set<number>();
  run(14, { ducks: false, each: () => { fight.fighter.hp = fight.fighter.maxHp; king.foe.hp = Math.max(king.foe.hp, king.foe.maxHp * 0.5); for (const a of king.arms) if (a.down && !was.has(a.x)) { was.add(a.x); near = Math.min(near, Math.abs(a.x - hero.pos.x)); } o.rises(); return heard.some((e) => e.type === 'struck'); } });
  expect(was.size).toBeGreaterThan(0); expect(near / train.v).toBeGreaterThan(3); expect(heard.some((e) => e.type === 'struck')).toBe(true);
}, 60_000);
it('keeps his wounds when Tao falls, is a little kinder after it, and goes back with nothing left of him on the train', async () => {
  const o = await meets('falls'), { king, fight, hero, heard, run } = o, before = fight.foes.length; king.begins(); run(1); king.foe.hp = Math.round(king.foe.maxHp * 0.8); run(0.2); hero.die(9); run(1, { each: () => { o.rises(); } });
  expect(king.falls).toBe(1); expect(heard.at(-1)!.type).toBe('again'); expect(king.share).toBeCloseTo(0.8, 1); expect(king.mind.easy).toBe(1); expect(Math.hypot(hero.pos.x - king.foe.pos.x, hero.pos.z - king.foe.pos.z)).toBeLessThan(8); expect(fight.foes.length).toBe(before);
  const had = fight.moves; king.end(); expect(fight.moves).not.toBe(had); expect(fight.foes.length).toBe(before - 1);
}, 60_000);
it('his first bite in the city leaves room for a second mistake, and each try after it is easier; the ride keeps its own measure', () => {
  const bite = (n: number): number => blows(3, n, RIDE.eases)[0]!.mul / blows(3)[0]!.mul; expect(bite(0)).toBeCloseTo(0.78, 5); expect(bite(1)).toBeLessThan(bite(0)); expect(bite(2)).toBeLessThan(bite(1)); expect(KING.eases.bite[0]).toBe(1);
});
