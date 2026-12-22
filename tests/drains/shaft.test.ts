// K14: down the forty-metre shaft by the real mover, a rope at each of four rings, and then twenty-eight people at once.
import { beforeAll, describe, expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { DrainBot } from '../../src/drains/bot';
import { Descent, DOWN } from '../../src/drains/down';
import { type Cue, DrainGame } from '../../src/drains/game';
import { BOTTOM, buildDrains, RINGS, SHAFT, TOP } from '../../src/drains/ground';
import { M } from '../../src/metrics';
import { Climber } from '../../src/move/climber';

const built = buildDrains(), LOOK = { yaw: Math.PI / 2, pitch: 0 };
let place: Place;
beforeAll(async () => { place = new Place(await Physics.create(), built.geo); });

describe('the shaft', () => {
  it('is forty metres deep, and no slip from the rungs kills', () => {
    expect(TOP - BOTTOM).toBe(40);
    const hero = new Climber(place, built.stations[3].at, 0, built.catches);
    for (const h of built.catches!.holds!) expect(hero.catches.badSlips(h)).toEqual([]);
  });
  it('a bot goes all the way: by the flame, down the rungs, four ropes, and out of the way of those who come', () => {
    const hero = new Climber(place, built.stations[0].at, built.stations[0].facing, built.catches), game = new DrainGame(hero, (at, facing) => hero.teleport(at, facing)), bot = new DrainBot(game, () => ({ ...game.lamp.lean, tall: game.lamp.tall }));
    const cues: Cue[] = []; let t = 0, most = 0, tied = 0, apart = 99;
    for (; t < 400 && !bot.done; t += M.tick) {
      bot.think(LOOK); hero.tick(game.hands(bot.pad), LOOK); game.tick(M.tick, bot.hands); place.phys.step(); cues.push(...game.cues.splice(0));
      if (game.tied.size === 4 && !tied) tied = t;
      most = Math.max(most, game.people.hanging);
      if (game.people.running) for (const p of game.people.people) if (p.phase !== 'waits' && p.phase !== 'through') apart = Math.min(apart, Math.hypot(p.pos.x - hero.pos.x, p.pos.y - hero.pos.y, p.pos.z - hero.pos.z));
      if (process.env.SAY && Math.abs(t % 5) < M.tick / 2) console.log(`${t.toFixed(0)} s ${bot.doing}: ${hero.st} ${hero.pos.x.toFixed(1)} ${hero.pos.y.toFixed(1)} ${hero.pos.z.toFixed(1)}, tied ${game.tied.size}, hanging ${game.people.hanging}, through ${game.people.through}`);
    }
    expect(cues.filter((c) => c === 'tied')).toHaveLength(RINGS.length);
    expect(cues).not.toContain('fell'); expect(hero.dead).toBe(false);
    expect(most).toBe(28); expect(game.people.through).toBe(28);
    expect(hero.pos.y).toBeLessThan(BOTTOM + 1);
    // nobody walks through him where he stands and watches
    expect(apart).toBeGreaterThan(0.7);
  });
});

describe('those who come down', () => {
  const run = (each: (d: Descent, t: number) => void): Descent => { const d = new Descent(); d.start(); for (let t = 0; t < 200 && d.through < 28; t += M.tick) { d.tick(M.tick); each(d, t); } return d; };
  it('hang there all at once for a while, and never climb into each other', () => {
    let all = 0, near = 99;
    const d = run((x) => {
      if (x.hanging === 28) all += M.tick;
      const on = x.people.filter((p) => p.hangs && !p.sling).map((p) => p.pos.y).sort((a, b) => a - b);
      for (let i = 1; i < on.length; i++) near = Math.min(near, on[i] - on[i - 1]);
    });
    expect(d.through).toBe(28); expect(all).toBeGreaterThan(2); expect(near).toBeGreaterThan(DOWN.gap * 0.7);
  });
  it('move without a jump: the one drawing them would take a step of four metres for a new place', () => {
    const was = new Map<number, { x: number; y: number; z: number }>(); let most = 0;
    run((d) => { for (const p of d.people) { const w = was.get(p.n); if (w && p.phase !== 'waits') most = Math.max(most, Math.hypot(p.pos.x - w.x, p.pos.y - w.y, p.pos.z - w.z)); was.set(p.n, { ...p.pos }); } });
    expect(most).toBeLessThan(0.35);
  });
  it('do not brush past him who stands and watches at the foot', () => {
    const at = built.stations.find((s) => s.id === 'foot')!.at; let near = 99;
    run((d) => { for (const p of d.people) if (p.pos.y < BOTTOM + 2) near = Math.min(near, Math.hypot(p.pos.x - at.x, p.pos.z - at.z)); });
    expect(near).toBeGreaterThan(1.2);
  });
  it('get down inside the shaft and out by the iron door, not through its walls', () => {
    run((d) => { for (const p of d.people) if (p.phase === 'hangs') { expect(p.pos.x).toBeGreaterThan(SHAFT.x0); expect(p.pos.x).toBeLessThan(SHAFT.x1); } });
  });
});
