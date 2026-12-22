// The five fights of missions 1 to 5 beside one another (src/duel, src/rides, src/one): who knows it, who is new to it, who is clumsy, and who only knows
// one button. Ten to thirty of each, three tries each. It prints a table: won at which try, seconds of a try, health left, lost at the first try.
import { Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import type { Cue, Playing } from '../../pages/one/types';
import { Mover } from '../../src/actors/mover';
import { Hand, ORDINARY, type Skill } from '../../src/combat/bot';
import { Fight } from '../../src/combat/fight';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import type { Ride } from '../../src/core/rides';
import { Rng } from '../../src/core/rng';
import { DuelBot, type Style } from '../../src/duel/bots';
import { OneOnOne, roofOf } from '../../src/duel/one';
import { open, type Bout } from '../../src/kit/bout';
import { Keeper, Step, bouts } from '../../src/kit/bouts/stands';
import { block } from '../../src/kit/grey';
import { M } from '../../src/metrics';
import { CABLE_CAR } from '../../src/move/cars';
import { Deck } from '../../src/move/deck';
import { mission } from '../../src/one/m4';
import { HALL, WuFight } from '../../src/one/m5-wu';
import { Rider, Run } from '../../src/rides/run';
import { fights, isNew, learns, stands, WAYS } from './kang-stair';
import { Bare } from './m4-bare';
import { masher, ordinary, type Hands, type Plays } from './m4-player';

interface One { won: boolean; tries: number; t: number[]; hp: number }
type Try = (n: number) => Promise<{ won: boolean; t: number; hp: number }>;
const TRIES = 3, LONG = 200, SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], THREE = [1, 2, 3];
/** ten swing too much for whoever is new or clumsy: thirty of them, and twenty where thirty would take longer than two minutes */
const MANY = Array.from({ length: 30 }, (_, i) => i + 1), TWENTY = MANY.slice(0, 20);
const mid = (a: number[]): number => [...a].sort((x, y) => x - y)[a.length >> 1] ?? 0;
async function tries(one: Try, most = TRIES): Promise<One> {
  const t: number[] = []; let last = { won: false, t: 0, hp: 0 }, n = 0;
  for (; n < most && !last.won; n++) { last = await one(n); t.push(Math.round(last.t)); }
  return { won: last.won, tries: n, t, hp: last.hp };
}
function row(boss: string, who: string, all: One[]): One[] {
  const won = all.filter((a) => a.won), at = (n: number) => won.filter((a) => a.tries === n).length, t = all.flatMap((a) => a.t);
  console.log(`BOSS ${boss} | ${who} | of ${all.length}: won 1st ${at(1)}, 2nd ${at(2)}, 3rd ${at(3)}, never ${all.length - won.length} | s of the try he won ${mid(won.map((a) => a.t.at(-1)!))}, any try ${Math.min(...t)} to ${Math.max(...t)} | health left ${mid(won.map((a) => Math.round(a.hp * 100)))} | lost the first ${all.length - at(1)}`);
  return all;
}
const share = (f: Fight): number => Math.max(0, f.fighter.hp) / f.fighter.maxHp;

// ---------------------------------------------------------------- Zhen (nobody loses it: it ends as the two blades lock)
const zhen = (style: Style, seed: number): Try => async () => {
  const { hx, hz } = CABLE_CAR, y = 40, phys = await Physics.create(), spawn = { x: 0, y: y + M.bodySkin, z: 4 };
  const place = new Place(phys, { solids: [{ tone: 'floor', x: 0, y: y - 0.5, z: 0, hx, hy: 0.5, hz }], anchors: [], updrafts: [], labels: [], spawn });
  const pose = { x: 0, y, z: 0, yaw: 0, rot: { x: 0, y: 0, z: 0, w: 1 } }, car = { pose, prev: pose }, deck = new Deck({ cars: [car], spec: { car: { hx, hz } } } as unknown as Ride, 0, 0, hx, hz);
  const hero = new Mover(place, spawn), fight = new Fight({ place, hero, nav: deck, level: 1, seed }), one = new OneOnOne(fight, 'first', roofOf(deck, new Object3D(), 0)), bot = new DuelBot(fight, one.foe, style, seed);
  bot.home = () => ({ x: 0, z: 0 }); let t = 0, least = 1;
  for (; t < LONG && !one.over; t += M.tick) { bot.think(); fight.tick(bot.hand, bot.look); one.tick(); least = Math.min(least, share(fight)); if (hero.pos.y < y - 1.5) hero.teleport(spawn, Math.PI); }
  return { won: one.over, t, hp: least };
};

// ---------------------------------------------------------------- the Rail King (a fall off the train is a lost try, and what was taken off him stays off)
/** what hit him, over all: the King's blade, and what goes by over the roof */
const HIT = { blade: 0, over: 0 };
const king = (skill: Skill, forgets: number, seed: number): Try => {
  let run: Run | null = null, rider: Rider;
  return async () => {
    if (!run) { run = await Run.open({ line: { crossings: 3, power: true }, against: 'blade', level: 2, seed: `king ${seed}` }); rider = new Rider(run, skill, `rider ${seed}`); rider.forgets = forgets; run.onTurn = (by) => { rider.look.yaw += by; }; run.fight.on((e) => { if (e.type === 'hurt') HIT.blade++; }); run.passing.on((e) => { if (e.type === 'struck') HIT.over++; }); }
    const fell = run.falls, from = run.time;
    while (run.falls === fell && !run.king!.yielded && !run.arrived && run.time - from < 260) { rider.think(); run.tick(rider.hand, rider.look); }
    return { won: run.king!.yielded, t: run.time - from, hp: share(run.fight) };
  };
};

// ---------------------------------------------------------------- Madam Rain (she begins at the stage he has reached)
const rain = (hands: () => Hands, seed: number): Try => {
  let g: Bare | null = null; const rng = new Rng(seed);
  return async (n) => {
    if (!g) { g = await Bare.open('hall'); for (let i = 0; i < seed * 7; i++) g.fight.rng.next(); } else g.clean();
    const p = (await mission.starts.rain({ game: g, place: g, fresh: true, tries: n, other: () => null } as unknown as Cue)) as unknown as Plays & Playing, does = hands(); let t = 0, is: string = 'on';
    for (; t < LONG && is === 'on'; t += M.tick) { const r = p.rain!(); if (r && !r.beaten) does(g, r, p, rng); else { g.hand.move.y = 0; g.hand.release('parry'); } g.tick(p); is = p.tick(M.tick); if (g.lost) is = 'lost'; }
    const hp = share(g.fight); p.stop(); return { won: is === 'done', t, hp };
  };
};
/** new to it: for so long (s) he does what has always worked, and then he has seen what it is about */
const first = (secs: number, wrong: Hands, then: Hands): Hands => { let t = 0; return (g, r, p, rng) => ((t += M.tick) < secs ? wrong : then)(g, r, p, rng); };
/** clumsy: of the blows an ordinary player would stop, he lets so many through, with his blade down */
const dull = (lets: number, does: Hands): Hands => { let of: unknown = null, lost = false; return (g, r, p, rng) => { const act = r.f.act; if (act && act !== of) { of = act; lost = rng.next() < lets; } if (act && lost && !act.tell.struck) { g.hand.move.x = g.hand.move.y = 0; g.hand.release('parry'); return; } does(g, r, p, rng); }; };

// ---------------------------------------------------------------- Foreman Wu
const hall = { id: 'wu', level: 5, yard: () => ({ solids: [block(-6, 6, -1, 0, -54, -10, 'floor'), block(-6, -4.4, 0, 4, -54, -14), block(4.4, 6, 0, 4, -54, -14), block(-6, 6, 0, 4, -54.4, -54), block(-6, 6, 0, 4, -14.4, -14)], spawn: { x: 0, y: 0, z: -17 }, facing: Math.PI }) } as unknown as Bout;
/** `heeds`: so many of her blows he sees coming; `late` (s) to see that she is open; `blind`: so long (s) he only walks up and strikes */
const wu = (o: { heeds: number; late: number; blind?: number; only?: boolean }, seed: number): Try => async (n) => {
  const s = await open(hall, seed * 10 + n), hand = new Hand(), look = { yaw: 0, pitch: 0 }, w = new WuFight(s.fight, { tries: n }), rng = new Rng(seed * 10 + n), seen = new Map<object, { how: 'miss' | 'parry' | 'dodge'; at: number }>(), p = s.hero.pos;
  let t = 0, since = -1, side = 1, next = 0, spot = 1.15;
  const to = (x: number, z: number, near = 0.18): boolean => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), c = Math.cos(look.yaw), q = Math.sin(look.yaw); hand.move.x = hand.move.y = 0; if (d < near) return true; hand.move.x = (c * dx - q * dz) / d; hand.move.y = (-q * dx - c * dz) / d; return false; };
  const blind = (): void => { look.yaw = 0; if (to(0, w.frontZ + 1.1) && t > next) { hand.tap('attack'); next = t + 0.25; } };
  const sees = (): void => {
    const act = w.foe.act; look.yaw = Math.atan2(p.x - w.aims.x, p.z - w.aims.z); hand.move.x = hand.move.y = 0; since = w.open ? (since < 0 ? t : since) : -1;
    if (act && !act.tell.struck) {
      let q = seen.get(act); if (!q) seen.set(act, (q = { how: rng.next() > o.heeds ? 'miss' : rng.next() < 0.35 ? 'parry' : 'dodge', at: rng.range(0.1, 0.24) })); const left = act.tell.strikeAt - s.fight.time;
      if (q.how !== 'miss' && left < q.at) { if (q.how === 'parry') hand.tap('parry'); else { side = p.x > 1 ? -1 : p.x < -1 ? 1 : side; hand.move.x = side; hand.tap('dodge'); } q.how = 'miss'; return; }
    }
    if (w.behind.state !== 'off' && p.z > w.behind.at.z - 1.1) { to(p.x, w.behind.at.z - 1.6); return; }
    if (w.moving) { to(0, w.frontZ + 2); return; }
    const there = to(w.stage === 1 ? HALL.handle.x - 0.3 : p.x, w.frontZ + spot);
    if (there && t > next && (w.stage === 1 || (since >= 0 && t - since > o.late))) { hand.tap('attack'); next = t + 0.45; spot = rng.range(0.95, 1.5); }
  };
  for (; w.state === 'on' && t < LONG; t += M.tick) { hand.now += M.tick; if (o.only || (n === 0 && t < (o.blind ?? 0))) blind(); else sees(); s.fight.tick(hand, look); w.tick(); }
  const won = w.state === 'won', hp = share(s.fight); w.stop(); return { won, t, hp };
};

// ---------------------------------------------------------------- the exchange on the step (M6): no boss, but of her six blows he may miss one, and from the third try on two; one more, and he begins it again
/** `stops`: so many of her blows he stops; `blind`: so many tries he only cuts at her */
const MOST = 12;
async function step(o: { stops: number; blind: number }, seed: number): Promise<One> {
  const s = await open({ ...bouts.find((b) => b.id === 'step')!, level: 1 } as unknown as Bout, seed), g = new Step(s), k = new Keeper(g, s, 'well'), hand = k as unknown as { how: string }, rng = new Rng(seed), t: number[] = []; let now = 0, from = 0, lost = 0, seen: unknown = null, how = 'well';
  for (; !g.ended && lost < MOST; now += M.tick) {
    const act = g.her.foe.act; if (act && act !== seen) { seen = act; how = rng.next() < o.stops ? 'well' : 'mashes'; }
    hand.how = lost < o.blind ? 'mashes' : how; k.think(); s.fight.tick(k.hand, k.look); g.tick(); if (g.lostTries > lost) { lost = g.lostTries; t.push(Math.round(now - from)); from = now; }
  }
  if (g.ended) t.push(Math.round(now - from)); return { won: g.ended === 'done', tries: t.length, t, hp: share(s.fight) };
}
// ---------------------------------------------------------------- Kang
const kang = (way: (seed: number, n: number) => Parameters<typeof fights>[0], seed: number): Try => async (n) => { const r = await fights(way(seed * 10 + n, n), { tries: n, cap: LONG }); return { won: r.is === 'done', t: r.t, hp: r.hp }; };

const all = async (boss: string, who: string, of: (seed: number) => Try, seeds = SEEDS, most = TRIES): Promise<One[]> => { const out: One[] = []; for (const s of seeds) out.push(await tries(of(s), most)); return row(boss, who, out); };
/** what the lead asks for somebody new: he has won by the third try, and no try is longer than three minutes */
/** of those who are new nine in ten win by the third try, and half by the second; of the clumsy seven in ten by the third; and no try is longer than three minutes */
const part = (a: One[], by: number): number => a.filter((x) => x.won && x.tries <= by).length / a.length;
const fair = (n: One[], clumsy: One[]): void => { expect(part(n, 3), 'new, won within three tries').toBeGreaterThanOrEqual(0.9); expect(part(n, 2), 'new, won within two').toBeGreaterThanOrEqual(0.5); expect(part(clumsy, 3), 'clumsy, won within three').toBeGreaterThanOrEqual(0.7); expect(Math.max(...n.flatMap((x) => x.t)), 'the longest try (s)').toBeLessThan(180); };
const SHARP: Skill = { ...ORDINARY, heed: 0.95, heedHard: 0.9, heedNew: 0.9, misread: 0.03 }, DULL: Skill = { ...ORDINARY, heed: 0.5, heedHard: 0.4, heedNew: 0.3, misread: 0.25 }, NONE: Skill = { ...ORDINARY, heed: 0, heedHard: 0, heedNew: 0, parry: 0 };

describe('five bosses', () => {
  it('the exchange on the step', async () => {
    const plays = async (who: string, stops: number, blind = 1, seeds = SEEDS): Promise<One[]> => { const out: One[] = []; for (const s of seeds) out.push(await step({ stops, blind }, s)); console.log(`BOSS Step M6 | ${who} | tries until he is through: ${out.map((a) => (a.won ? a.tries : `more than ${MOST}`)).join(', ')} | s in all, the middle one ${mid(out.map((a) => a.t.reduce((x, y) => x + y, 0)))}`); return out; };
    const knows = await plays('knows it', 1, 0); const nine = await plays('new, stops nine in ten', 0.9, 1, MANY), four = await plays('new, stops four in five', 0.8, 1, MANY); const c = await plays('clumsy, stops two in three', 0.65, 1, MANY); const cuts = await plays('only cuts', 0, 99);
    expect(knows.every((a) => a.tries === 1)).toBe(true); expect(cuts.some((a) => a.won)).toBe(false);
    // (one blow missed is forgiven, two from the third try on)
    for (const some of [nine, four]) expect(part(some, 3)).toBeGreaterThanOrEqual(0.9); expect(part(c, 3)).toBeGreaterThanOrEqual(0.7);
  }, 1_200_000);
  it('Zhen', async () => {
    await all('Zhen M1', 'knows it', (s) => zhen('learns', s)); const n = await all('Zhen M1', 'new', (s) => zhen('person', s), MANY); const c = await all('Zhen M1', 'clumsy', (s) => zhen('middling', s), MANY);
    for (const w of ['front', 'round', 'any', 'late', 'still'] as const) await all('Zhen M1', `only: ${w}`, (s) => zhen(w, s), THREE, 1);
    fair(n, c);
  }, 1_200_000);
  it('the Rail King', async () => {
    await all('King M2', 'knows it', (s) => king(SHARP, 0.02, s)); console.log('BOSS King M2 hits', JSON.stringify(HIT)); const n = await all('King M2', 'new', (s) => king(ORDINARY, 0.2, s), TWENTY); console.log('BOSS King M2 hits', JSON.stringify(HIT)); const c = await all('King M2', 'clumsy', (s) => king(DULL, 0.35, s), TWENTY); console.log('BOSS King M2 hits', JSON.stringify(HIT)); await all('King M2', 'only cuts, never ducks', (s) => king(NONE, 1, s), THREE);
    fair(n, c);
  }, 1_200_000);
  it('Kang', async () => {
    await all('Kang M3', 'knows it', (s) => kang(() => stands(0.2 + 0.03 * s), s)); const n = await all('Kang M3', 'new', (s) => kang(isNew, s), MANY); const c = await all('Kang M3', 'clumsy', (s) => kang((seed, n) => learns(2, n > 0, new Rng(seed)), s), MANY);
    for (const w of ['cuts without a pause', 'dodge right, cut', 'dashes past him', 'holds it up and walks']) await all('Kang M3', `only: ${w}`, (s) => kang(() => WAYS[w], s), [1], 1);
    fair(n, c);
  }, 1_200_000);
  it('Madam Rain', async () => {
    await all('Rain M4', 'knows it', (s) => rain(ordinary, s)); const n = await all('Rain M4', 'new', (s) => rain(() => first(20, masher, ordinary()), s), MANY); const c = await all('Rain M4', 'clumsy', (s) => rain(() => first(20, masher, dull(0.35, ordinary())), s), MANY); await all('Rain M4', 'only cuts', (s) => rain(() => masher, s), THREE);
    fair(n, c);
  }, 1_200_000);
  it('Foreman Wu', async () => {
    await all('Wu M5', 'knows it', (s) => wu({ heeds: 0.95, late: 0.15 }, s)); const n = await all('Wu M5', 'new', (s) => wu({ heeds: 0.65, late: 0.45, blind: 20 }, s), MANY); const c = await all('Wu M5', 'clumsy', (s) => wu({ heeds: 0.4, late: 0.8, blind: 20 }, s), MANY); await all('Wu M5', 'only cuts', (s) => wu({ heeds: 0, late: 0, only: true }, s), THREE);
    fair(n, c);
  }, 1_200_000);
});
