// K14: from the flame alone he finds the way, sees bad air coming, and gets out in time.
import { beforeAll, describe, expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { AIR, Air, Breath, Lamp } from '../../src/drains/air';
import { DrainBot, FORKS, type Seen } from '../../src/drains/bot';
import { type Cue, DrainGame } from '../../src/drains/game';
import { buildDrains, DRAIN_AIR, FORK, GRATE, RAGS, ROOMS, SHAFT, TOP } from '../../src/drains/ground';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';

const built = buildDrains(), air = new Air(DRAIN_AIR), HAND = 1.3, LOOK = { yaw: 0, pitch: 0 };
let place: Place;
beforeAll(async () => { place = new Place(await Physics.create(), built.geo); });

/** Tao with the lamp. `at`: where he starts */
class Walk {
  readonly hero: Climber; readonly pad = new CodePad(); readonly lamp = new Lamp(); readonly breath = new Breath();
  t = 0; blueAt = -1; worst = 1;
  constructor(at: Vec, private readonly speed = 1) { this.hero = new Climber(place, { ...at }, 0, built.catches); }
  get here(): Vec { const p = this.hero.pos; return { x: p.x, y: p.y + HAND, z: p.z }; }
  tick(x: number, z: number): void {
    const { hero, pad, lamp, breath } = this;
    pad.now += M.tick; this.t += M.tick; pad.world(x * this.speed * breath.pace, z * this.speed * breath.pace, LOOK);
    hero.tick(pad, LOOK); place.phys.step();
    const now = air.at(this.here); lamp.tick(M.tick, now); breath.tick(M.tick, now.bad);
    this.worst = Math.min(this.worst, breath.left / AIR.breath); if (this.blueAt < 0 && lamp.blue > 0.5) this.blueAt = this.t;
  }
  /** walks there, until `stop` says so. True if he arrived */
  to(x: number, z: number, stop = () => false, most = 40): boolean {
    for (const end = this.t + most; this.t < end;) {
      const dx = x - this.hero.pos.x, dz = z - this.hero.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.4) return true; if (stop()) return false;
      const k = Math.min(1, d / 1.5); this.tick((dx / d) * k, (dz / d) * k);
    }
    throw new Error(`stuck at ${this.hero.pos.x.toFixed(1)}, ${this.hero.pos.z.toFixed(1)}, on the way to ${x}, ${z}`);
  }
  stand(secs: number): void { for (const end = this.t + secs; this.t < end;) this.tick(0, 0); }
}
const mid = (r: { x0: number; x1: number; z0: number; z1: number }) => ({ x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 });

/** he plays by the flame, or by something less, until he is at the shaft */
function byTheFlame(read: (lamp: Lamp) => Seen, secs = 170): { hero: Climber; game: DrainGame; bot: DrainBot; cues: Cue[]; least: number } {
  const hero = new Climber(place, { x: 0, y: TOP + 0.05, z: 2 }, 0, built.catches), game = new DrainGame(hero, (at, facing) => hero.teleport(at, facing)), bot: DrainBot = new DrainBot(game, () => read(game.lamp)), cues: Cue[] = []; let least = 1;
  for (let t = 0; t < secs && hero.pos.x < SHAFT.x0 - 4; t += M.tick) { bot.think(LOOK); hero.tick(game.hands(bot.pad), LOOK); game.tick(M.tick, bot.hands); place.phys.step(); cues.push(...game.cues.splice(0)); least = Math.min(least, game.breath.left / AIR.breath); }
  return { hero, game, bot, cues, least };
}

describe('the flame', () => {
  it('shows the way at both forks to somebody who looks at nothing else', () => {
    const { hero, bot, cues, least } = byTheFlame((l) => ({ ...l.lean, tall: l.tall }));
    expect(bot.wrong).toEqual([]); expect(cues).toEqual(['blows']); expect(least).toBe(1);
    expect(hero.pos.x).toBeGreaterThan(ROOMS.head.x0);
  });
  it('and the lean does it: a flame that leans the other way sends him wrong, and shrinking still turns him round before it is blue', () => {
    const { hero, bot, cues, least } = byTheFlame((l) => ({ x: -l.lean.x, z: -l.lean.z, tall: l.tall }));
    expect(bot.wrong).toContain('west'); expect(bot.wrong.length).toBeGreaterThan(1);
    expect(cues).toEqual(['blows']); expect(least).toBe(1);
    expect(hero.pos.x).toBeGreaterThan(ROOMS.head.x0);
  });
  it('and somebody who heeds neither runs out of breath, and stands again where the air was good, with the lamp lit', () => {
    const hero = new Climber(place, { x: 0, y: TOP + 0.05, z: 7 }, 0, built.catches), game = new DrainGame(hero, (at, facing) => hero.teleport(at, facing)), pad = new CodePad(), cues: Cue[] = [];
    for (let t = 0; t < 30 && !cues.includes('fell'); t += M.tick) { pad.now += M.tick; pad.world(-1, 0, LOOK); hero.tick(game.hands(pad), LOOK); game.tick(M.tick, { held: () => false, hit: () => false }); place.phys.step(); cues.push(...game.cues.splice(0)); }
    expect(cues[0]).toBe('blue'); expect(cues.filter((c) => c === 'cough').length).toBeGreaterThan(2); expect(cues.at(-1)).toBe('fell');
    expect(air.at({ ...hero.pos, y: hero.pos.y + HAND }).bad).toBeLessThan(AIR.shrinks); expect(game.lamp.lit).toBe(true); expect(game.breath.left).toBe(AIR.breath);
  });
  it('leans at least 30 degrees at each fork, and not at all in a dead end', () => {
    for (const { stand } of FORKS) { const h = air.at({ x: stand[0], y: TOP + HAND, z: stand[1] }); expect(Math.hypot(h.x, h.z) * AIR.lean * 180 / Math.PI).toBeGreaterThan(30); }
    for (const r of [ROOMS.wrong1, ROOMS.north, ROOMS.pit]) { const c = mid(r), h = air.at({ ...c, y: r.floor + HAND }); expect(Math.hypot(h.x, h.z)).toBeLessThan(0.05); }
  });
  for (const [name, door, end] of <[string, [number, number], [number, number]][]>[['the first wrong tunnel', [-6, 7], [-32, 7]], ['the north one', [8, 57], [8, 87]], ['the pit', [1.5, 51], [-31, 51]]]) {
    it(`says so early in ${name}: at a run it has shrunk by a quarter at least a second before it is blue`, () => {
      const walk = new Walk({ x: door[0], y: TOP + 0.05, z: door[1] }); let small = -1;
      walk.to(...end, () => { if (small < 0 && walk.lamp.tall < 0.75) small = walk.t; return walk.blueAt >= 0; });
      expect(small).toBeGreaterThan(0);
      expect(walk.blueAt - small).toBeGreaterThan(1);
    });
    it(`and even from the far end of ${name}, he gets out with breath left if he turns two seconds after the blue`, () => {
      const walk = new Walk({ x: door[0], y: TOP + 0.05, z: door[1] });
      walk.to(...end, () => walk.blueAt >= 0 && walk.t > walk.blueAt + 2); walk.to(...door);
      expect(walk.worst).toBeGreaterThan(0.3);
      const stays = new Walk({ x: door[0], y: TOP + 0.05, z: door[1] }); stays.to(...end); stays.stand(10);
      expect(stays.breath.gone).toBe(true);
    });
  }
  it('stands up and leans away from the grating, before he has to choose; he says so once', () => {
    const at = { ...GRATE.stand, y: TOP + 0.05 }, h = air.at({ ...at, y: TOP + HAND }); expect(h.bad).toBe(0);
    // out of the wall, and hardly along it
    expect(h.x * AIR.lean * 180 / Math.PI).toBeGreaterThan(30); expect(Math.abs(h.z)).toBeLessThan(0.05);
    // and a few steps on it burns straight
    expect(Math.hypot(air.at({ x: 0, y: TOP + HAND, z: -11 }).x, air.at({ x: 0, y: TOP + HAND, z: -11 }).z)).toBeLessThan(0.15);
    // (the button counts from when it is pressed after its words are there)
    const hero = new Climber(place, at, 0, built.catches), game = new DrainGame(hero, () => {}), cues: Cue[] = []; expect(game.goal).toContain('grating');
    for (let t = 0; t < 6; t += M.tick) { hero.tick(new CodePad(), LOOK); game.tick(M.tick, { held: () => t > 0.5, hit: () => false }); place.phys.step(); cues.push(...game.cues.splice(0)); }
    expect(cues).toEqual(['air']); expect(game.goal).toBe('Walk into the wind.');
    // at the first fork he says once more where it comes from, and never again
    const there = new Climber(place, { x: FORK.x, y: TOP + 0.05, z: FORK.z }, 0, built.catches), fork = new DrainGame(there, () => {}), said: Cue[] = [];
    for (let t = 0; t < 3; t += M.tick) { there.tick(new CodePad(), LOOK); fork.tick(M.tick, { held: () => false, hit: () => false }); place.phys.step(); said.push(...fork.cues.splice(0)); }
    expect(said).toEqual(['blows']);
  });
  it('dust falls before every wrong mouth and before no good one', () => {
    for (const [x, z] of [[-4.2, 7], [2.8, 51], [8, 55.2]]) expect(air.sinks({ x, y: TOP + 1, z }), `${x}, ${z}`).toBeGreaterThan(0.6);
    // (farther in it hangs)
    for (const [x, z] of [[-9, 7], [-25, 7], [8, 60], [8, 80], [-3, 51], [4.2, 7], [6, 7], [13, 51], [15, 51], [0, 3.6]]) expect(air.sinks({ x, y: TOP + 1, z }), `${x}, ${z}`).toBe(0);
  });
  it('and the cloth at each mouth says the same: blown out of the good one, hanging at the wrong ones', () => {
    // (the way out of a tunnel into the room before it)
    const OUT: Record<string, readonly [number, number, boolean]> = { '-5.7': [1, 0, false], '5.7': [-1, 0, true], '1.3': [1, 0, false], '14.7': [-1, 0, true], north: [0, -1, false] };
    for (const { at, long, across } of RAGS) {
      if (across === 'y') continue;
      const [x, z, good] = OUT[at.z > 56 ? 'north' : String(at.x)], h = air.at({ ...at, y: at.y - long / 2 });
      if (good) expect(h.x * x + h.z * z, `cloth at ${at.x}, ${at.z}`).toBeGreaterThan(0.6); else expect(Math.hypot(h.x, h.z), `cloth at ${at.x}, ${at.z}`).toBeLessThan(0.02);
    }
  });
  it('slows him and makes him cough while it is blue, and lets him run again in good air', () => {
    const b = new Breath(); expect(b.pace).toBe(1);
    let coughs = 0, slowest = 1; for (let t = 0; t < 6; t += M.tick) { b.tick(M.tick, 0.8); if (b.coughs) coughs++; slowest = Math.min(slowest, b.pace); }
    expect(coughs).toBe(3); expect(slowest).toBeLessThan(0.35);
    for (let t = 0; t < 3; t += M.tick) { b.tick(M.tick, 0); expect(b.coughs).toBe(false); }
    expect(b.pace).toBe(1);
  });
  it('the air is louder with every step towards where it comes from, and hardly heard at the end of a wrong tunnel', () => {
    const loud = ([x, z]: readonly number[]) => air.roar({ x, y: TOP + 1, z }), way = [[0, 6.6], [9.5, 7.2], [9.5, 30], [8, 50], [20, 51], [38, 51]].map(loud);
    for (let i = 1; i < way.length; i++) expect(way[i]).toBeGreaterThan(way[i - 1]);
    for (const r of [ROOMS.wrong1, ROOMS.north, ROOMS.pit]) expect(loud([r === ROOMS.north ? 8 : r.x0 + 2, r === ROOMS.north ? r.z1 - 2 : 7])).toBeLessThan(0.12);
  });
  it('is yellow at the way in to the pit, blue half way down, and goes out on the floor', () => {
    const show = (x: number, y: number) => { const l = new Lamp(); for (let t = 0; t < 4; t += M.tick) l.tick(M.tick, air.at({ x, y: y + HAND, z: 51 })); return l; };
    expect(show(1, TOP)).toMatchObject({ lit: true, blue: expect.closeTo(0, 2) });
    const half = show(-13, TOP - 1.5); expect(half.lit).toBe(true); expect(half.blue).toBeGreaterThan(0.9);
    expect(show(-25, ROOMS.pit.floor).lit).toBe(false);
  });
  it('goes out under falling water, and lights again only in good air, after five quiet seconds', () => {
    const lamp = new Lamp(), wet = air.at({ x: 20.7, y: TOP + HAND, z: 51.5 }), dry = air.at({ x: 25, y: TOP + HAND, z: 51 }), bad = air.at({ x: 8, y: TOP + HAND, z: 85 });
    expect(wet.wet).toBe(true); lamp.tick(M.tick, wet); expect(lamp.lit).toBe(false);
    for (let t = 0; t < 4.9; t += M.tick) lamp.tick(M.tick, dry);
    expect(lamp.canLight(dry)).toBe(false);
    for (let t = 0; t < 0.2; t += M.tick) lamp.tick(M.tick, dry);
    expect(lamp.canLight(bad)).toBe(false); expect(lamp.canLight(wet)).toBe(false); expect(lamp.canLight(dry)).toBe(true);
    expect(lamp.canLight(dry, false)).toBe(false); expect(lamp.canLight(dry)).toBe(false);
  });
});
