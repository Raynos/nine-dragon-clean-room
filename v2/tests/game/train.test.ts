// The monorail of the hand-built city: it goes the whole line and touches nothing of the places, and the quest that
// rides it is played through from the Station by somebody who knows only what the screen shows.
import RAPIER from '@dimforge/rapier3d-compat';
import { describe, expect, it } from 'vitest';
import { G_PLATFORM, G_WORLD, groups } from '../../src/core/physics';
import { fromCar } from '../../src/core/rides';
import { M } from '../../src/metrics';
import { MAIN } from '../../src/quests/main';
import { testSave } from '../../src/game/state';
import { LINE_ID } from '../../src/world/open-rides';
import { beginSunny } from './sunny';

describe('the train', () => {
  it('goes from end to end and back and touches nothing', async () => {
    const s = await beginSunny(1), phys = s.game.fight.phys, ride = s.rides.get(LINE_ID), bad = new Map<string, string>(), at = new Set<string>();
    // (the beam's top is the floor's height: from a hand above it, to the roof)
    const shape = new RAPIER.Cuboid(1.55, 1.65, 4.5), far = 400;
    let dir = 0, turns = 0, was = ride.s;
    for (let n = 0; n < 400 * 60 && turns < 2; n++) {
      ride.tick(s.hero);
      if (ride.at !== null) at.add(ride.spec.stops[ride.at].id);
      const d = Math.sign(ride.s - was); was = ride.s;
      if (d && d !== dir) { if (dir) turns++; dir = d; }
      if (n % 3) continue;
      for (const { pose } of ride.cars) {
        const c = fromCar(pose, { x: 0, y: 1.8, z: 0 });
        phys.world.intersectionsWithShape(c, pose.rot, shape, (hit) => { const t = hit.translation(), k = [t.x, t.y, t.z].map((v) => v.toFixed(1)).join(); if (!bad.has(k)) bad.set(k, `${k} meets a car at ${[c.x, c.y, c.z].map((v) => v.toFixed(1)).join()}`); return bad.size < far; }, undefined, groups(G_PLATFORM, G_WORLD));
      }
    }
    expect([...bad.values()]).toEqual([]);
    expect([...at]).toHaveLength(4);
    expect(turns).toBe(2);
  }, 90_000);
});

describe('a train that goes by', () => {
  it('comes to a fight beside the line, once: everybody looks up, and the first blow on who looks tells', async () => {
    await beginSunny(1);
    const s = await beginSunny(2, { save: testSave('doors-that-stick')! }), g = s.game, looks: number[] = [], yard = { x: -2, y: 262.1, z: -138 };
    g.on((e) => { if (e.type === 'startle' && e.secs) looks.push(g.time); });
    s.hero.teleport(yard);
    const boys = [-5, 5].map((z) => g.fight.spawn('cleaver_boy', 1, { x: -6, y: 262, z: yard.z + z }, { den: 'test', rare: false })), calm = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };
    let gaped = 0, struck = 0, t = 0;
    for (; t < 40 && gaped < 2; t += M.tick) {
      for (const b of boys) if (b.alive && !b.awake) b.wake();
      g.fight.fighter.hp = 100;
      g.tick(calm, s.bot.look);
      gaped = boys.filter((b) => b.gaping).length;
    }
    expect(gaped, 'boys who look up').toBe(2); expect(looks).toHaveLength(1);
    expect(g.passing.look).not.toBeNull();
    boys[0].hit({ amount: 5, poise: 0, knock: 0, heavy: false, dx: 1, dz: 0 } as never);
    expect(boys[0].st).toBe('stagger'); expect(boys[1].gaping).not.toBeNull();
    for (let k = 0; k < 2 / M.tick; k++) { g.fight.fighter.hp = 100; g.tick(calm, s.bot.look); struck += boys[1].gaping ? M.tick : 0; }
    expect(struck).toBeLessThan(1.2); expect(looks).toHaveLength(1);
    console.info(`the train came after ${t.toFixed(0)} s`);
  }, 180_000);
});

describe.each([
  // (the rent collector is the first fight that is meant to be lost now and then: 4 times in 15 by this player)
  { quest: 'every-lantern-leans', name: 'the third quest', rides: 8, secs: 420 },
  { quest: 'the-nineteenth-step', name: 'the fourth quest', rides: 20, secs: 420 },
])('$name', ({ quest, rides, secs }) => {
  it.each(['one', 'two', 'three'])('is played through, train and all (%s)', async (seed) => {
    await beginSunny(1); // (the city stands before the save is made, as on the page)
    const s = await beginSunny(seed, { save: testSave(quest)! }), g = s.game, log: string[] = [];
    let rode = 0, downs = 0, swing = 0, door = -1, yaw = s.cam.yaw;
    g.on((e) => {
      if (e.type === 'step') log.push(`${g.time.toFixed(0)} s ${e.step.text}`);
      if (e.type === 'step_done') log.push(`${g.time.toFixed(0)} s done: ${e.step.text}`);
      if (e.type === 'down') { downs++; log.push(`${g.time.toFixed(0)} s down`); }
    });
    while (g.time < secs && !g.log.isDone(quest)) {
      s.tick();
      // (aboard nobody touches the camera: it looks out over the city, turns without a jerk, and has the way out in sight when the doors open)
      if (g.riding && g.trainIn === null) { rode += M.tick; swing = Math.max(swing, Math.abs(Math.atan2(Math.sin(s.cam.yaw - yaw), Math.cos(s.cam.yaw - yaw)))); }
      const r = s.rides.carrying, stop = r && r.at !== null && r.at === r.off ? r.spec.stops[r.at] : null;
      if (stop && door < 0) { const a = s.rides.get(LINE_ID).cars[r!.aboard ?? 0].pose.yaw, side = stop.doors![0] === 0 ? 1 : -1; door = -Math.sin(s.cam.yaw) * side * Math.cos(a) + Math.cos(s.cam.yaw) * side * Math.sin(a); }
      yaw = s.cam.yaw;
    }
    const h = s.hero.pos, all = [...log, `${g.time.toFixed(0)} s at ${h.x.toFixed(0)}, ${h.y.toFixed(0)}, ${h.z.toFixed(0)}; rode ${rode.toFixed(0)} s; lost ${JSON.stringify(s.bot.lost)}`].join('\n');
    console.info(all);
    expect(g.log.isDone(quest), all).toBe(true);
    expect(s.bot.lost, all).toEqual([]);
    expect(rode, all).toBeGreaterThan(rides);
    expect(downs, all).toBeLessThan(2);
    expect(swing, 'the camera turns at most this much in one tick').toBeLessThan(0.12);
    expect(door, 'looks to the door it leaves by').toBeGreaterThan(0.2);
  }, 120_000);
});

describe('the fifth quest', () => {
  it.each(['one', 'two', 'three'])('is played through, down the stair and into the court (%s)', async (seed) => {
    await beginSunny(1);
    const s = await beginSunny(seed, { save: testSave('weighing-the-kitchen')! }), g = s.game, log: string[] = [], step = (n: string): void => { const h = s.hero.pos; log.push(`${g.time.toFixed(0)} s ${n} at ${h.x.toFixed(0)}, ${h.y.toFixed(0)}, ${h.z.toFixed(0)}`); };
    let downs = 0, glided = 0, early = 0;
    g.on((e) => { if (e.type === 'step') step(e.step.text); if (e.type === 'down') { downs++; step('down'); } });
    while (g.time < 300 && !g.log.isDone('weighing-the-kitchen')) { s.tick(); if (s.hero.st === 'glide') glided += M.tick; if (g.fight.fighting && g.log.tracked()?.step.goal.do === 'go') early += M.tick; }
    step(`end, glided ${glided.toFixed(1)} s`);
    const all = [...log, `lost ${JSON.stringify(s.bot.lost)}`].join('\n');
    console.info(all);
    expect(g.log.isDone('weighing-the-kitchen'), all).toBe(true);
    expect(glided, all).toBeGreaterThan(1.5); expect(early, 'a fight on the way to the quest\'s own').toBe(0);
    expect(s.bot.lost, all).toEqual([]);
    expect(downs, all).toBeLessThan(2);
  }, 120_000);
});

describe.each([
  // Dragon Vein, and home again: up the Well on its steam, the train from West Market, and the last scene over the rim
  { quest: 'rats-go-up', secs: 260, fights: 2 }, { quest: 'the-plumb-line', secs: 90, fights: 0 }, { quest: 'everyone-looks-up', secs: 260, fights: 0 },
])('$quest', ({ quest, secs, fights }) => {
  it.each(['one', 'two'])('is played through, and nobody fights who the story did not send (%s)', async (seed) => {
    await beginSunny(1);
    const s = await beginSunny(seed, { save: testSave(quest)! }), g = s.game, dens = new Set<string>(), log: string[] = [];
    let downs = 0, since = g.time, longest = 0;
    g.on((e) => { if (e.type === 'step') { log.push(`${g.time.toFixed(0)} s ${e.step.text}`); longest = Math.max(longest, g.time - since); since = g.time; } if (e.type === 'down') { downs++; log.push('down'); } });
    while (g.time < secs && !g.log.isDone(quest)) { s.tick(); if (g.fight.fighting) for (const f of g.fight.foes) if (f.awake && f.den) dens.add(f.den); }
    const h = s.hero.pos, all = [...log, `${g.time.toFixed(0)} s at ${h.x.toFixed(0)}, ${h.y.toFixed(0)}, ${h.z.toFixed(0)}; ${[...dens].join()}; lost ${JSON.stringify(s.bot.lost)}`].join('\n');
    expect(g.log.isDone(quest), all).toBe(true);
    expect(s.bot.lost, all).toEqual([]);
    expect(dens.size, all).toBe(fights);
    // (one took 70 s once: the whole way up the Well on foot, and nothing on it)
    expect(longest, all).toBeLessThan(45);
    expect(downs, all).toBeLessThan(2);
  }, 120_000);
});

describe('the stair below the train', () => {
  it('is free of Visors until the quest has brought them; then nobody up in the garden comes down where he can only stand and look', async () => {
    await beginSunny(1);
    for (const [quest, there] of [['the-nineteenth-step', false], ['weighing-the-kitchen', true]] as const) {
      const s = await beginSunny(1, { save: testSave(quest)! }), g = s.game, calm = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false, peek: () => false } as never;
      s.hero.teleport({ x: -42, y: 251.8, z: 214 });
      const up = new Set<string>();
      for (let k = 0; k < 25 / M.tick; k++) {
        g.fight.fighter.hp = 100; g.tick(calm, s.bot.look);
        for (const f of g.fight.foes) if (f.alive && f.pos.y > 251.5 && f.pos.x < -47 && !f.perched && f.grounded) up.add(`${f.kind.id} ${f.st}`);
      }
      expect(g.fight.foes.some((f) => f.den?.startsWith('eighteen-steps:')), quest).toBe(there);
      expect([...up]).toEqual([]);
    }
  }, 90_000);
});

describe('a train that came the other way', () => {
  it('turns at the platform for who waits for it, and is soon there', async () => {
    await beginSunny(1);
    for (const ahead of [true, false]) {
      const s = await beginSunny(3, { save: testSave('the-nineteenth-step')! }), g = s.game, r = s.rides.get(LINE_ID), run = r as unknown as { s: number; at: number | null; to: number | null; dir: number; stopS: number[] };
      // it comes in from the far end, to go back the way that came before; or it has just left that way
      run.s = run.stopS[2] + (ahead ? 6 : -6); run.at = null; run.to = ahead ? 2 : 1; run.dir = -1; r.v = 2;
      const stops: string[] = []; let boarded = 0, waited = 0;
      while (g.time < 90 && !g.atStop && stops.length < 1) { s.tick(); if (g.trainIn !== null && !g.riding) waited += M.tick; if (g.riding && r.at === null && r.to !== null) { boarded ||= g.time; stops.push(r.spec.stops[r.to].id); expect(g.astray).toBe(false); } }
      while (g.time < 90 && !stops.length) { s.tick(); if (g.riding && r.at === null && r.to !== null) { boarded ||= g.time; stops.push(r.spec.stops[r.to].id); expect(g.astray).toBe(false); } }
      console.info(`aboard after ${boarded.toFixed(0)} s, ${waited.toFixed(0)} s of them on the platform, to ${stops}`);
      expect(stops).toEqual(['Eighteen Steps']); expect(waited).toBeLessThan(20); // (the worst there is: it left as they came)
    }
  }, 90_000);
  it('tells who is aboard one going the wrong way, and turns at the next stop', async () => {
    await beginSunny(1);
    const s = await beginSunny(4, { save: testSave('the-nineteenth-step')! }), g = s.game, r = s.rides.get(LINE_ID), run = r as unknown as { dir: number }, seen: string[] = [];
    while (g.time < 90 && !(g.riding && r.at === null && r.v > 3)) s.tick();
    // (as if they had got in before they were sent)
    const back = r as unknown as { to: number }; back.to = 1; run.dir = -1; r.v = 0;
    let told = false;
    for (let k = 0; k < 90 / M.tick && !g.log.live().every((l) => l.step.goal.do !== 'ride'); k++) { s.tick(); told ||= g.astray; const at = r.at === null ? null : r.spec.stops[r.at].id; if (at && seen[seen.length - 1] !== at) seen.push(at); }
    expect(told).toBe(true); expect(seen).toEqual(['Dragon Gate Square', 'West Market', 'Eighteen Steps']);
  }, 90_000);
});

describe('the race down the stair', () => {
  it('has a Visor ahead all the way, close enough to want him, who gets there first unless the hero flies', async () => {
    await beginSunny(1);
    const s = await beginSunny(5, { save: testSave('the-nineteenth-step')! }), g = s.game, gaps: number[] = [], racing = (): boolean => !!g.log.tracked()?.step.text.startsWith('Race the Visors');
    while (g.time < 120 && !racing()) s.tick();
    const t = g.time;
    while (g.time < t + 30 && racing()) {
      s.tick();
      const h = s.hero.pos, them = g.fight.foes.filter((f) => f.race || f.first).map((f) => Math.hypot(f.pos.x - h.x, f.pos.z - h.z)); if (them.length) gaps.push(Math.min(...them));
    }
    console.info(`race: ${(g.time - t).toFixed(1)} s, nearest ${Math.min(...gaps).toFixed(1)} m, furthest ${Math.max(...gaps).toFixed(1)}, at the end ${gaps[gaps.length - 1].toFixed(1)}`);
    expect(gaps.length).toBeGreaterThan(60); expect(Math.max(...gaps)).toBeLessThan(24); expect(gaps[gaps.length - 1]).toBeLessThan(9);
    expect(g.fight.dens.of('eighteen-steps:heart').some((f) => f.first)).toBe(true);
  }, 180_000);
});

it.each([0, 1, 2, 3])('stands in the tower\'s hole when the hero first comes into Train Street, and then goes over them (it was at stop %i)', async (stop) => {
  await beginSunny(1);
  const save = testSave('covered-road')!, at = (text: string): number => MAIN[0].steps.findIndex((x) => x.text === text);
  save.quests.on['covered-road'] = at('See what Auntie Seven sells'); save.spot.at = { x: 88, y: 262, z: -27 };
  const s = await beginSunny(`first ${stop}`, { save }), g = s.game, r = s.rides.get(LINE_ID);
  // (wherever it is when they are done with the fight)
  (r as unknown as { s: number }).s = (r as unknown as { stopS: number[] }).stopS[stop]; r.at = stop; r.to = null;
  let first: number | null = null, over = Infinity, stood = -1;
  for (let i = 0; i < 60 * 60 && over > 12; i++) {
    s.bot.hand.now += M.tick; s.bot.think(); g.tick(s.bot.hand, s.bot.look);
    if (g.street !== 'train-street') continue;
    first ??= g.time; if (g.time === first) stood = Math.hypot(r.cars[1].pose.x - 31, r.cars[1].pose.z + 171);
    over = Math.min(over, ...r.cars.map((c) => Math.hypot(c.pose.x - s.hero.pos.x, c.pose.z - s.hero.pos.z)));
  }
  expect([stood < 1, over < 12], `${stood.toFixed(0)} m from its stop, ${over.toFixed(0)} m from the hero at the nearest`).toEqual([true, true]);
}, 120000);
