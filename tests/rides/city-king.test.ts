// The Rail King on the roofs of the city's 6:10 (src/rides/city-king.ts), with the real bodies and somebody who fights as the ordinary player does: the train goes to and fro under them,
// the arms of the signals come down before it, he bows to every one of them, and he yields. Thrown off, Tao stands before him again, and the King keeps his wounds.
import { expect, it } from 'vitest';
import { Bot, ORDINARY, type Skill } from '../../src/combat/bot';
import { Fight } from '../../src/combat/fight';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { Rng } from '../../src/core/rng';
import { Rides } from '../../src/core/rides';
import { M } from '../../src/metrics';
import { Climber } from '../../src/move/climber';
import { CityKing, type KingEvent, RIDE } from '../../src/rides/city-king';
import { CityTrain, TRACK } from '../../src/rides/city-train';
import { blows, KING } from '../../src/rides/king';
import { NINE } from '../../src/rides/train';
import { byKeys, PAGED } from '../foes/by-keys';
import type { Ring } from '../combat/ring';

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
  const bite = (n: number): number => blows(3, n, RIDE.eases)[0]!.mul / blows(3)[0]!.mul; expect(bite(0)).toBeCloseTo(0.5, 5); expect(bite(1)).toBeLessThan(bite(0)); expect(bite(2)).toBeLessThan(bite(1)); expect(KING.eases.bite[0]).toBe(1);
});
interface Try { left: number; secs: number; /** how often he swung, and what each hit took, in hundredths of his health */ swings: number; hits: string }
/** Up to four tries by the hand that misses one sign in three and is late (tests/foes/by-keys.ts), as the walk does them: whole again before each, and the King keeps his wounds. What is left of him after each, and how long it took */
async function tries(seed: number, level = 2): Promise<Try[]> {
  const o = await meets(`hand ${seed}`, level), { king, fight, hero, train } = o, bot = new Bot(fight, ORDINARY, 'none', { ranged: false, hook: false, heavy: false }), { hand, look } = bot, ring = { hand, look, hero, fight } as unknown as Ring, out: Try[] = [], rng = new Rng(`arms ${seed}`); let hits = ''; fight.on((e) => { if (e.type === 'hurt') hits += e.amount > fight.fighter.maxHp * 0.02 ? ` ${Math.round(e.amount / fight.fighter.maxHp * 100)}` : ''; });
  king.begins(); while (out.length < 4 && !king.yielded) {
    o.stands(); if (out.length) { fight.fighter.revive(); hero.revive(king.mine.at, king.mine.facing, fight.fighter.maxHp); train.ride.aboard = NINE; king.again(); } fight.fighter.hp = fight.fighter.maxHp; look.yaw = king.mine.facing + Math.PI; hits = ''; const swung = king.mind.swings;
    const keys = byKeys(ring, king.foe, PAGED, seed * 10 + out.length); let t = 0, seen: unknown = null, at = Infinity;
    for (; t < 150 && !king.yielded && !fight.fighter.down && !hero.dead; t += M.tick) { const due = king.due; if (due === null) { seen = null; at = Infinity; } else if (!seen) { seen = 1; at = rng.chance(PAGED.miss) ? Infinity : t + PAGED.react + PAGED.lag!; } hand.now = fight.time; keys(); if (t >= at) { at = Infinity; hand.tap('dodge'); } fight.tick(hand, look); if (hero.pos.y < king.mine.at.y - 2.5) { hits += ' fell'; hero.die(9); } }
    out.push({ left: king.yielded ? 0 : Math.round(king.share * 100), secs: Math.round(t), swings: king.mind.swings - swung, hits });
  }
  return out;
}
it('a new player beats him in two tries as a rule: a hand that misses one sign in three has him half beaten at the first', async () => {
  const all: Awaited<ReturnType<typeof tries>>[] = [], n = Number(process.env.MANY ?? 9), from = Number(process.env.FROM ?? 1); for (let i = 0; i < n; i++) all.push(await tries(from + i));
  const first = all.filter((x) => x[0]!.left === 0).length, by = (k: number): number => all.filter((x) => x.length <= k && x.at(-1)!.left === 0).length, left = all.reduce((q, x) => q + x[0]!.left, 0) / n;
  if (process.env.SAY) console.log('KING', `first ${first}, second ${by(2)}, third ${by(3)} of ${n}; left after the first ${left.toFixed(0)}`, all.map((x) => x.map((q) => `${q.left} in ${q.secs}s (${q.hits.trim()} of ${q.swings})`).join(' ')).join(' | '));
  expect(by(3)).toBe(n); expect(by(2)).toBeGreaterThanOrEqual(Math.floor(n * 0.75)); expect(first).toBeGreaterThan(0); expect(first).toBeLessThan(n * 0.8);
  /* (he fights in every try, and not in the first only) */ for (const x of all) for (const q of x) if (q.secs > 20) expect(q.swings).toBeGreaterThan(1);
}, 170_000);
it('swings again when Tao fell while he was in the middle of a swing, and one fall is counted once', async () => {
  const o = await meets('mid'), { king, fight, run } = o; king.begins(); run(20, { each: () => { fight.fighter.hp = fight.fighter.maxHp; return !!king.foe.act && !king.foe.act.tell.struck; } }); expect(king.foe.act).toBeTruthy();
  o.stands(); king.again(); king.again(); expect(king.falls).toBe(1); const { swings } = king.mind; run(20, { each: () => { fight.fighter.hp = fight.fighter.maxHp; return king.mind.swings > swings; } }); expect(king.mind.swings).toBeGreaterThan(swings); king.end();
}, 60_000);
