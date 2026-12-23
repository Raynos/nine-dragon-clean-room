// Mission 7 with nobody looking, as far as it is built: from Mrs Fong's book over the two slabs and down to drone seven, on the page's own runner.
import { Jib, JIB } from '../../src/one/m7/jib';
import { offTheEdge } from '../../pages/one/edge';
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Beat, Cue, Game, Playing } from '../../pages/one/types';
import { Bot, ORDINARY } from '../../src/combat/bot';
import { Fight } from '../../src/combat/fight';
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import type { Nav } from '../../src/foes/nav';
import { Digger } from '../../src/kit/bouts/heap';
import { Carrier } from '../../src/kit/carry';
import { KitPad } from '../../src/kit/pad';
import { Ways } from '../../src/kit/ways';
import { M } from '../../src/metrics';
import { ROOFS } from '../../src/one/m7/roofs';
import { mission } from '../../src/one/m7';
import { M7 } from '../../src/one/m7/beats';
import { AT, GREEN } from '../../src/one/m7/forty';
import { heapIn } from '../../src/one/m7/inside';
import { car, PASSING, PLANK, STOPS } from '../../src/one/m7/lift';
import { rideIn, STAND } from '../../src/one/m7/ride';
import { NOD, slabs } from '../../src/one/m7/slabs';
import { Run } from '../../src/one/run';
import { City, Visit } from '../../src/zone/visit';

/** a place's game as the page has it, without a picture (pages/one/game.ts) */
async function open(id: string) {
  const is = mission.places[id]; if (!('build' in is)) throw new Error(id); const p = await is.build({ gone: 0, speed: 0, to: 0 }), phys = await Physics.create(), { start } = p.marks, spawn = { ...start.at };
  const place = new Place(phys, { solids: p.ground.solids, anchors: [], updrafts: [], labels: [], spawn }), hero = new Carrier(place, spawn, start.facing), ways = new Ways(phys); hero.umbrella = false; ways.look(p.box); /* (as the page does. Without it no foot has ground, and whoever comes is out at once) */
  const g = { id, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), extras: new Set(), marks: p.marks, hero, moves: null as (() => void) | null, aboard: null as (() => boolean) | null, hand: new KitPad(), look: { yaw: 0, pitch: -0.1 }, line: null, cam: { yaw: 0, pitch: 0, cut() {}, shake() {}, shot: {} },
    put(m: string | { at: Vec; facing: number }) { const to = typeof m === 'string' ? p.marks[m] : m; hero.teleport(to.at, to.facing); }, talk: (): Playing => { let t = 0; return { hands: 'none', tick: (dt) => ((t += dt) > 0.5 ? 'done' : 'on'), stop() {} }; }, stop() {}, cue() {}, sound() {}, chose: () => null, mark: () => true, light: {} };
  const fight = new Fight({ place, hero, level: 7, seed: `m7 ${id}`, nav: ways as Nav, moved: () => g.moves?.(), aboard: () => !!g.aboard?.() }); hero.vital = { get hp() { return fight.fighter.hp; }, set hp(v: number) { fight.fighter.hp = v; }, get max() { return fight.fighter.maxHp; } } as Carrier['vital']; fight.fighter.drawn = 'melee';
  const game = Object.assign(g, { fight }); await mission.opened?.(game as unknown as Game); return game;
}
type Bare = Awaited<ReturnType<typeof open>>;

it('has the steps of the story in their order', () => { expect(M7.flatMap((b) => ('step' in b ? [b.step] : []))).toEqual(['lift', 'knocking', 'missing', 'fei', 'faces', 'forty', 'glide', 'knock']); });

it('goes from the book over the slabs down to the drone', { timeout: 60_000 }, async () => {
  const visit = new Visit(new City(null), null), games: Bare[] = [], NONE = new KitPad(); let on: { id: string; g: Bare; p: Playing; dig: Digger | null; t: number } | null = null, least = Infinity;
  const starts = Object.fromEntries(M7.map((b) => [b.id, async (c: { place: Bare }) => { const p = await (mission.starts[b.id] as Beat)({ ...c, game: c.place } as unknown as Cue); on = { id: b.id, g: c.place, p, dig: null, t: 0 }; return p; }]));
  const run = new Run('m7', M7, { visit, starts: starts as never, places: Object.fromEntries(Object.keys(mission.places).map((id) => [id, async () => { const g = await open(id); games.push(g); return g as never; }])) }); run.on((e) => { if (e.type === 'broken') throw e.error; }); run.begin();
  const times: Record<string, number> = {};
  for (let t = 0; t < 400 && run.beat.id !== 'roll-call'; t += M.tick) {
    if (run.phase !== 'on') { await new Promise((r) => setTimeout(r)); run.tick(M.tick); continue; }
    const now = on!, { g, p } = now, { hero } = g; let hand = g.hand; let { look } = g; hand.now += M.tick; hand.move.x = hand.move.y = 0; now.t += M.tick; times[now.id] = now.t;
    const h = heapIn(g as unknown as Game), to = (p as { to?: Vec }).to;
    if (h) { now.dig ??= new Digger(h, { fight: g.fight, hero, place: g.fight.place }, 'well'); now.dig.think(); g.hand = hand = now.dig.hand; look = now.dig.look; }
    // (round by the steps, as the marks on the map lead him)
    else if (now.id === 'book') { const low = hero.pos.z > 16.8 && Math.abs(hero.pos.x - 5) > 0.4, up = !low && hero.pos.z > 11; hand.to(hero.pos, low || up ? 5 : to!.x, low ? 18 : up ? 10.6 : to!.z, look, 1); }
    else if (now.id === 'slabs') { const use = p.use?.(); if (use?.word === 'Take hold') use.press(); else if (use) { if (Math.abs(now.t % 0.05) < M.tick) use.press(); } else if (slabs.next === 0 && p.hands === 'walk') hand.to(hero.pos, to!.x, to!.z, look, 1); }
    else if (to) hand.to(hero.pos, to.x, to.z, look, 1);
    g.fight.tick((p.hands ?? 'all') === 'none' ? NONE : hand, look); for (const e of [...g.extras] as { tick?(dt: number): void }[]) e.tick?.(M.tick); if (g.id === 'gap') least = Math.min(least, hero.pos.y); run.tick(M.tick);
    if (now.t > 200) { const { x, y, z } = hero.pos; throw new Error(`${now.id}: still at ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}`); }
  }

  expect(run.beat.id).toBe('roll-call'); expect(least, 'nobody falls through the hill').toBeGreaterThan(-0.3); expect(slabs.next).toBe(2); expect(NOD.every).toBeGreaterThan(NOD.at + NOD.give);
});

/** how long each of them has stood up there (s): whoever is out as soon as he comes was never fought */
class Lived { readonly by = new Map<{ kind: { id: unknown }; alive: boolean }, number>(); see(up: readonly { kind: { id: unknown }; alive: boolean }[]): void { for (const f of up) this.by.set(f, (this.by.get(f) ?? 0) + (f.alive ? M.tick : 0)); } get least(): number { return Math.min(...this.by.values()); } get says(): string { return [...this.by].map(([f, s]) => `${String(f.kind.id)} ${s.toFixed(1)} s`).join(', '); } }

it('goes from the plank onto the roof, counts the forty, holds the two with the hooks, and is at the second bridge', { timeout: 60_000 }, async () => {
  const g = await open('lift'), { hero, fight } = g, p = await (mission.starts.faces as Beat)({ game: g, fresh: true, tries: 0 } as unknown as Cue), ride = rideIn(g as unknown as Game)!, bot = new Bot(fight, ORDINARY, 7, { ranged: false, hook: false, heavy: true }); let t = 0, on = 0, least = 9, state = 'on', got = 0; const lived = new Lived();
  for (; t < 150 && state === 'on'; t += M.tick) {
    const { hand } = g; let { look } = g, own = false; hand.now += M.tick; hand.move.x = hand.move.y = 0;
    if (!ride.aboard) { look = { yaw: Math.PI, pitch: 0 }; hand.to(hero.pos, 0, -1.6, look, 1); if (hero.grounded && hero.pos.z > PLANK.z1 - 0.5) hand.tap('jump'); }
    else if (!ride.up.length) { on ||= t; const left = STAND.map((s, i) => ({ s, i })).filter(({ i }) => !ride.seen.has(i)).sort((a, b) => Math.hypot(a.s.at[0] - hero.pos.x, a.s.at[1] - hero.pos.z) - Math.hypot(b.s.at[0] - hero.pos.x, b.s.at[1] - hero.pos.z))[0]; if (left) hand.to(hero.pos, left.s.at[0] * 0.8, left.s.at[1] * 0.7, look, 1); got = ride.seen.size; }
    else { own = true; bot.think(); }
    fight.tick(own ? bot.hand : hand, own ? bot.look : look); for (const e of [...g.extras] as { tick?(dt: number): void }[]) e.tick?.(M.tick); state = p.tick(M.tick); if (ride.aboard) least = Math.min(least, hero.pos.y);
    lived.see(ride.up); if (hero.pos.y < -8) { hero.teleport({ x: 2.4, y: 0.05, z: 1 }); }
  }
  expect(lived.least, lived.says).toBeGreaterThan(1); if (process.env.SAY) process.stdout.write(`RIDE ${lived.says}; aboard ${on.toFixed(1)} s, counted ${got}, ${ride.up.length} came, over at ${t.toFixed(1)} s, car at ${car.up.toFixed(1)}, hp ${(fight.fighter.hp / fight.fighter.maxHp).toFixed(2)}, lowest ${least.toFixed(1)}\n`);
  expect(state).toBe('done'); expect(on).toBeGreaterThan(0); expect(got).toBeGreaterThan(20); expect(ride.up.length).toBe(2); expect(car.up).toBeCloseTo(STOPS[1], 0);
});

it.each([true, false])('holds the drone and the third hook man between the second bridge and the third, behind a shut gate, whether he can throw or not (%s)', { timeout: 60_000 }, async (throws) => {
  const g = await open('lift'), { hero, fight } = g, p = await (mission.starts.drone as Beat)({ game: g, fresh: true, tries: 0 } as unknown as Cue), ride = rideIn(g as unknown as Game)!, bot = new Bot(fight, ORDINARY, 11, { ranged: throws, hook: throws, heavy: true }); let t = 0, state = 'on', least = 9; const came = new Set<string>(), lived = new Lived();
  expect(car.up).toBeCloseTo(STOPS[1], 1); const wall = PASSING.filter((b) => b.y - b.hy < STOPS[1] && b.y + b.hy > STOPS[1] + 2 && b.hz < 0.2); expect(wall.length, 'a gate as wide as the bridge').toBe(1); expect(wall[0]!.hx).toBeGreaterThanOrEqual(4);
  for (; t < 150 && state === 'on'; t += M.tick) {
    bot.think(); fight.tick(bot.hand, bot.look); for (const e of [...g.extras] as { tick?(dt: number): void }[]) e.tick?.(M.tick); state = p.tick(M.tick); least = Math.min(least, hero.pos.y); for (const f of ride.up) came.add(f.kind.id as string);
    lived.see(ride.up); if (hero.pos.y < -8) hero.teleport({ x: 2.4, y: 0.05, z: 1 });
  }
  expect(lived.least, lived.says).toBeGreaterThan(0.5); if (process.env.SAY) process.stdout.write(`RIDE 2: ${lived.says}, over at ${t.toFixed(1)} s, marked ${ride.roof.marked}, car at ${car.up.toFixed(1)}, hp ${(fight.fighter.hp / fight.fighter.maxHp).toFixed(2)}, lowest ${least.toFixed(1)}\n`);
  expect(state).toBe('done'); expect([...came].sort()).toEqual(['hookman', 'watcher']); expect(car.up).toBeCloseTo(STOPS[2], 0);
});

it.each([['guards', 142, 172, ['baton', 'shield']], ['winchman', 172, 207, ['winchman']]] as const)('gets past the %s, from %d m up to %d m', { timeout: 60_000 }, async (id, from, to, who) => {
  const g = await open('lift'), { hero, fight } = g, p = await (mission.starts[id] as Beat)({ game: g, fresh: true, tries: 0 } as unknown as Cue), ride = rideIn(g as unknown as Game)!, bot = new Bot(fight, ORDINARY, 5, { ranged: true, hook: true, heavy: true }); let t = 0, state = 'on', least = 9, stood = 0; const came = new Set<string>(), lived = new Lived();
  expect(car.up).toBeCloseTo(from, 1);
  for (; t < 170 && state === 'on'; t += M.tick) {
    const was = car.up; bot.think(); fight.tick(bot.hand, bot.look); for (const e of [...g.extras] as { tick?(dt: number): void }[]) e.tick?.(M.tick); state = p.tick(M.tick); least = Math.min(least, hero.pos.y); if (car.up - was < 0.0001) stood += M.tick; for (const f of ride.up) came.add(f.kind.id as string);
    lived.see(ride.up); if (hero.pos.y < -8) hero.teleport({ x: 2.4, y: 0.05, z: 1 });
  }
  expect(lived.least, lived.says).toBeGreaterThan(1); if (process.env.SAY) process.stdout.write(`RIDE ${id}: ${lived.says}, ${ride.up.length} came, over at ${t.toFixed(1)} s, car stood ${stood.toFixed(1)} s, at ${car.up.toFixed(1)}, hp ${(fight.fighter.hp / fight.fighter.maxHp).toFixed(2)}, lowest ${least.toFixed(1)}\n`);
  expect(state).toBe('done'); for (const k of who) expect([...came]).toContain(k); expect(car.up).toBeCloseTo(to, 0);
});

it('stands still when the winchman gets to the brake, brings two more, and goes on once they are beaten', { timeout: 60_000 }, async () => {
  const g = await open('lift'), { hero, fight } = g, p = await (mission.starts.winchman as Beat)({ game: g, fresh: true, tries: 0 } as unknown as Cue), ride = rideIn(g as unknown as Game)!, bot = new Bot(fight, ORDINARY, 5, { ranged: true, hook: true, heavy: true }); let t = 0, state = 'on', stood = 0, held = -1; const came = new Set<object>();
  for (; t < 170 && state === 'on'; t += M.tick) {
    // (he keeps out of the man's way, over in the far corner, until the car stands)
    const was = car.up, boss = ride.up[0]; if (held < 0) { hero.teleport(boss && boss.pos.x > 0 ? { x: -3.4, y: 0.02, z: -2.6 } : { x: 3.2, y: 0.02, z: -2.6 }); g.hand.now += M.tick; g.hand.move.x = g.hand.move.y = 0; fight.fighter.hp = fight.fighter.maxHp; fight.tick(g.hand, g.look); } else { bot.think(); fight.tick(bot.hand, bot.look); }
    for (const e of [...g.extras] as { tick?(dt: number): void }[]) e.tick?.(M.tick); state = p.tick(M.tick); for (const f of ride.up) came.add(f); if (car.up - was < 0.0001 && car.up < STOPS[3] - 1) { stood += M.tick; if (held < 0 && stood > 0.5) held = t; } if (hero.pos.y < -8) hero.teleport({ x: 2.4, y: 0.05, z: 1 });
  }
  if (process.env.SAY) process.stdout.write(`RIDE brake: pulled at ${held.toFixed(1)} s, car stood ${stood.toFixed(1)} s, ${came.size} came, over at ${t.toFixed(1)} s, ${state}\n`);
  expect(held).toBeGreaterThan(0); expect(came.size).toBe(3); expect(state).toBe('done'); expect(car.up).toBeCloseTo(STOPS[3], 0);
});

it('reads the log in the changing room, talks to the old man, and gets out by the hoist, on foot and without a gap in the floor', { timeout: 60_000 }, async () => {
  const g = await open('room'), { hero, fight } = g, p = (await (mission.starts.forty as Beat)({ game: g, fresh: true, tries: 0 } as unknown as Cue)) as Playing & { to: Vec | null; todo: { text: string } | null }, says: string[] = [], NONE = new KitPad(); let t = 0, state = 'on', least = 9;
  for (; t < 60 && state === 'on'; t += M.tick) {
    const { hand, look } = g, { to } = p, a = p.use?.() ?? null; if (p.todo && says.at(-1) !== p.todo.text) says.push(p.todo.text); hand.now += M.tick; hand.move.x = hand.move.y = 0;
    if (a) a.press(); else if (to && (p.hands ?? 'all') !== 'none') hand.to(hero.pos, to.x, to.z, look, 1);
    fight.tick((p.hands ?? 'all') === 'none' ? NONE : hand, look); for (const e of [...g.extras] as { tick?(dt: number): void }[]) e.tick?.(M.tick); state = p.tick(M.tick); least = Math.min(least, hero.pos.y);
  }
  if (process.env.SAY) process.stdout.write(`RIDE room: ${says.join(', ')}; out after ${t.toFixed(1)} s, lowest ${least.toFixed(2)}\n`);
  expect(state).toBe('done'); expect(says).toEqual(["Read the lifts' log", 'Talk to the old man', 'Get out by the hoist']); expect(least).toBeGreaterThan(-0.1); expect(hero.pos.y, 'he stands on the floor').toBeLessThan(0.1);
});

it('comes down over the three roofs under the umbrella, one after the other, and to the door with the hat', { timeout: 60_000 }, async () => {
  const g = await open('roofs'), { hero, fight, hand, look } = g, p = (await (mission.starts.glide as Beat)({ game: g, fresh: true, tries: 0 } as unknown as Cue)) as Playing & { to: Vec }, down: string[] = []; let deaths = 0, t = 0, state = 'on', back = 0, was = hero.pos.y, hit = 0, still = 0;
  for (; t < 90 && state === 'on'; t += M.tick) {
    const { to } = p, edge = hero.grounded && ROOFS.findIndex((r) => Math.abs(hero.pos.y - r.y) < 0.5 && Math.hypot(hero.pos.x - r.x, hero.pos.z - r.z) < 9); hand.now += M.tick; hand.move.x = hand.move.y = 0; hand.to(hero.pos, to.x, to.z, look, 1);
    if (typeof edge === 'number' && edge >= 0) { const say = `${edge + 1} at ${t.toFixed(1)}`; if (down.length <= edge) { down.push(say); hit = Math.max(hit, Math.abs(was)); } }
    // (at an edge he stops: from there it takes a jump, and in the air the same key, held)
    still = hero.grounded && Math.hypot(hero.vel.x, hero.vel.z) < 1 ? still + M.tick : 0; if (hero.st === 'move' && (!hero.grounded ? hero.vel.y < 1 : still > 0.3)) hand.press('jump'); else hand.release('jump');
    was = hero.vel.y; const y = hero.pos.y; fight.tick(hand, look); /* (nor does the page take it for a fall to his death) */ if (offTheEdge(hero, 0, -26)) deaths++; state = p.tick(M.tick); if (hero.pos.y > y + 5) back++;
  }
  if (process.env.SAY) process.stdout.write(`RIDE glide: roofs ${down.join(', ')}; done after ${t.toFixed(1)} s, ${back} times back, hardest landing ${hit.toFixed(1)} m/s, health ${(fight.fighter.hp / fight.fighter.maxHp).toFixed(2)}, he is at ${[hero.pos.x, hero.pos.y, hero.pos.z].map((v) => v.toFixed(1)).join(' ')}\n`);
  expect(deaths).toBe(0); expect(state).toBe('done'); expect(down).toHaveLength(3); expect(fight.fighter.hp).toBe(fight.fighter.maxHp);
});

/** plays a beat on foot as a player would: goes where it sends him, presses what it offers */
async function onFoot(id: string, beat: string, most = 60): Promise<{ says: string[]; t: number; state: string; counts: string[]; words: string[] }> {
  const g = Object.assign(await open(id), { count: () => 611, click: () => 612 }), { hero, fight, hand, look } = g, NONE = new KitPad(), says: string[] = [], counts: string[] = [], words: string[] = []; let t = 0, state = 'on';
  const p = (await (mission.starts[beat] as Beat)({ game: g, fresh: true, tries: 0 } as unknown as Cue)) as Playing & { to: Vec | null; todo: { text: string } | null };
  for (; t < most && state === 'on'; t += M.tick) {
    const { to } = p, a = p.use?.() ?? null, none = (p.hands ?? 'all') === 'none'; if (p.todo && says.at(-1) !== p.todo.text) says.push(p.todo.text); if (p.count && counts.at(-1) !== p.count) counts.push(p.count); hand.now += M.tick; hand.move.x = hand.move.y = 0;
    if (a) { words.push(a.word); a.press(); } else if (to && !none) hand.to(hero.pos, to.x, to.z, look, 1);
    fight.tick(none ? NONE : hand, look); for (const e of [...g.extras] as { tick?(dt: number): void }[]) e.tick?.(M.tick); state = p.tick(M.tick);
  }
  if (process.env.SAY) process.stdout.write(`RIDE ${beat}: ${says.join(', ')}; pressed ${JSON.stringify(words)}; ${counts.at(0)} to ${counts.at(-1)}; ${state} after ${t.toFixed(1)} s, at ${[hero.pos.x, hero.pos.y, hero.pos.z].map((v) => v.toFixed(1)).join(' ')}\n`); p.stop(); return { says, t, state, counts, words };
}
it('counts the street, and then one more, on a button without a word', { timeout: 60_000 }, async () => { const r = await onFoot('gap', 'roll-call'); expect(r.state).toBe('done'); expect(r.words).toEqual(['']); expect(r.counts.at(-1)).toBe('Red Door 612'); expect(r.counts).toContain('Red Door 611'); });
it('goes to Fei by the screen, and then the box of tickets comes and goes', { timeout: 60_000 }, async () => { const r = await onFoot('gap', 'good-news'); expect(r.state).toBe('done'); expect(r.t).toBeGreaterThan(7); expect(r.says).toEqual(['Find her under the screen']); });
it('knocks at the door without a house, opens it himself, and goes through it to the table', { timeout: 60_000 }, async () => { const r = await onFoot('evening', 'frame'); expect(r.state).toBe('done'); expect(r.words).toEqual(['Knock', 'Open']); expect(r.says).toEqual(['Go to the red door', 'Go to the table']); });

it('nobody of the forty stands in Gao, in the woman in green or in one another', () => {
  const at = [...AT.map((s) => s.at), [GREEN.x, GREEN.z] as const, [-1.6, -1.3] as const]; let least = 9;
  at.forEach((a, i) => at.slice(i + 1).forEach((b) => { least = Math.min(least, Math.hypot(a[0] - b[0], a[1] - b[1])); })); expect(least).toBeGreaterThan(.3); for (const a of AT) expect(Math.hypot(a.at[0] - GREEN.x, a.at[1] - GREEN.z)).toBeGreaterThan(.55);
});

it('swings the jib low over the roof only after a bell, takes whoever stands there once, and sinks away beside the car', () => {
  const arm = new Jib(), DT = 1 / 60, men = [[-2, 1.5], [0, -2.5], [2, 2], [-3.8, -2.8], [3, 0]].map(([x, z]) => ({ x: x!, y: 0, z: z! })), hits = men.map(() => 0); let bell = -1, first = -1, t = 0;
  for (; t < JIB.first + 12; t += DT) {
    const says = arm.tick(DT, true); if (says === 'bell' && bell < 0) bell = t;
    men.forEach((p, i) => { const d = arm.touches(p, 1.7, i); if (!d) return; if (first < 0) first = t; hits[i]!++; arm.took(i); expect(Math.hypot(d.x, d.z)).toBeCloseTo(1, 5); });
  }
  expect(bell).toBeGreaterThan(4); expect(first - bell).toBeGreaterThan(JIB.warns); expect(hits).toEqual([1, 1, 1, 1, 1]);
  // (lying flat or over it nobody is hit, and nobody once the fight is over)
  const low = new Jib(); let any = 0; for (let k = 0; k < 900; k++) { low.tick(DT, true); if (low.touches({ x: -2, y: 0, z: 1 }, 0.5, 'low') || low.touches({ x: -2, y: 1.4, z: 1 }, 1.7, 'over')) any++; } expect(any).toBe(0);
  const calm = new Jib(); for (let k = 0; k < 900; k++) { calm.tick(DT, false); expect(calm.does).toBe('rests'); }
});

it('counts a slide as under the beam for 0.6 s from its beginning, and nothing else', () => {
  // (measured with straight slides of 3.2 to 6 m: away from the beam 172 of 192 were caught at 0.3 s, 93 at 0.6 s; whoever goes on running before it is still caught up with)
  const arm = new Jib(), DT = 1 / 60; expect(arm.under(-1, DT)).toBe(false); expect(arm.under(0, DT)).toBe(true); let s = 0; while (arm.under(-1, DT)) s += DT; expect(s).toBeGreaterThan(0.55); expect(s).toBeLessThan(0.62);
  // (in the middle of a slide it does not begin anew)
  expect(arm.under(0.2, DT)).toBe(false);
});
