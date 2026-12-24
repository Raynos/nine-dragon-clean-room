// P30: a prompt comes only when he has not found the move in six seconds, and never twice.
import { beforeAll, describe, expect, it } from 'vitest';
import { Physics } from '../src/core/physics';
import { Place } from '../src/core/place';
import { CodePad } from '../src/move/climb-bot';
import { climbHints } from '../src/move/climb-hints';
import { Climber } from '../src/move/climber';
import { buildClimbYard, type Yard } from '../src/move/yard';
import { BOOK } from '../src/moves/school';
import { firstHints } from '../src/play/first-hints';
import { swordHints } from '../src/play/sword-hints';
import { FAILS, FIND, Hints, STANDS, toldOn, type Hint } from '../src/play/hints';
import { car } from './move/deck-rig';

const shelf = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };
const one = (o: Partial<Hint> = {}): Hint => ({ id: 'a', way: 'jump', say: 'Jump', can: () => true, did: () => false, ...o });
/** seconds until it is up; -1: never */
const until = (h: Hints, secs: number): number => { for (let t = 1 / 60; t <= secs; t += 1 / 60) { h.tick(1 / 60); if (h.now) return t; } return -1; };

describe('when a prompt comes', () => {
  it('after six seconds, once, whatever he does and however often he comes back', () => {
    const s = shelf(), h = new Hints([one()], toldOn(s)), t = until(h, 20);
    expect(t).toBeGreaterThanOrEqual(FIND); expect(t).toBeLessThan(FIND + 0.3);
    for (let i = 0; i < 60 * (STANDS + 1); i++) h.tick(1 / 60);
    expect(h.now).toBe(null); expect(until(h, 60)).toBe(-1);
    expect(until(new Hints([one()], toldOn(s)), 60)).toBe(-1);
  });
  it('at once when he has failed twice where it would have helped, and that was the once', () => {
    const s = shelf(); let fails = 0, near = true; const h = new Hints([one({ fails: () => fails, can: () => near })], toldOn(s));
    expect(until(h, 1)).toBe(-1); fails = FAILS - 1; expect(until(h, 1)).toBe(-1);
    near = false; fails = FAILS; expect(until(h, 3)).toBe(-1); // (not before there is a chance for it)
    near = true; expect(until(h, 1)).toBeLessThan(0.3); expect(until(h, 1)).toBeGreaterThan(0);
    near = false; for (let i = 0; i < 60 * (STANDS + 1); i++) h.tick(1 / 60);
    near = true; fails = 9; expect(h.now).toBe(null); expect(until(h, 60)).toBe(-1); expect(until(new Hints([one({ fails: () => 9 })], toldOn(s)), 60)).toBe(-1);
  });
  it('not at all once he has found it, now or the last time he played', () => {
    const s = shelf(); let did = false; const h = new Hints([one({ did: () => did })], toldOn(s));
    expect(until(h, 5)).toBe(-1); did = true; h.tick(1 / 60); did = false;
    expect(until(h, 60)).toBe(-1); expect(until(new Hints([one()], toldOn(s)), 60)).toBe(-1);
  });
  it('goes the moment he does it', () => { let did = false; const h = new Hints([one({ did: () => did })], toldOn(null)); until(h, 9); expect(h.now?.id).toBe('a'); did = true; h.tick(1 / 60); expect(h.now).toBe(null); });
  it('somebody who only passes by again and again is left alone', () => { let t = 0; const h = new Hints([one({ can: () => t % 6 < 2 })], toldOn(null)); let up = false; for (; t < 90; t += 1 / 60) { h.tick(1 / 60); up ||= !!h.now; } expect(up).toBe(false); });
  it('of the hatch: at once and for as long as he stands under it, else every 15 s, until he is on the roof, also for whoever has seen it before', () => {
    const s = shelf(), hero = { pos: { x: 0, y: 0.05, z: 3.4 }, vel: { x: 0, y: 0, z: 0 }, grounded: true, hook: null, st: 'run' }, fight = { hero, fighter: { alive: true, act: null, parrying: 0 }, foes: [], on() {} } as never;
    toldOn(s).shown('jump'); toldOn(s).shown('walk'); const h = new Hints(firstHints(fight, { part: () => 'car' }), toldOn(s)), runs = (secs: number): void => { for (let t = 0; t < secs; t += 1 / 60) h.tick(1 / 60); };
    runs(14); expect(h.now).toBe(null); runs(2); expect(h.now?.id).toBe('jump'); runs(STANDS); expect(h.now).toBe(null); // (far from it: after 15 s, and again)
    runs(20); expect(h.now?.id).toBe('jump'); runs(STANDS); expect(h.now).toBe(null);
    hero.pos.z = -3; runs(0.3); expect(h.now?.id).toBe('jump'); runs(60); expect(h.now?.id).toBe('jump'); // (under it: at once, and it stays)
    hero.grounded = false; hero.pos.y = 2.4; hero.vel.y = 3; runs(0.4); hero.grounded = true; hero.pos.y = 0.05; hero.vel.y = 0; runs(1); expect(h.now?.id).toBe('jump'); // (he missed the edge)
    hero.pos.y = 2.95; runs(0.1); expect(h.now).toBe(null); hero.pos.y = 0.05; expect(until(h, 40)).toBe(-1);
  });
  it('in the city: how to walk and to look round on his first steps, and under the hatch how to jump, wherever the car hangs', () => {
    let part = 'square', yaw = 0; const at = { x: 40, y: 250, z: 80 }, hero = { pos: { ...at }, vel: { x: 0, y: 0, z: 0 }, grounded: true, hook: null, st: 'run' }, h = new Hints(firstHints({ hero, fighter: { alive: true, act: null, parrying: 0 }, foes: [], on() {} } as never, { part: () => part as never, hatch: () => ({ x: -9, y: 251, z: 23 }), yaw: () => yaw }), toldOn(null)), runs = (secs: number): void => { for (let t = 0; t < secs; t += 1 / 60) h.tick(1 / 60); };
    at.x = hero.pos.x += 9; yaw = 2; runs(0.1); runs(7); expect(h.now?.id, 'put there, he has not walked').toBe('walk'); hero.vel.x = 4; for (let i = 0; i < 20; i++) { hero.pos.x += 4 / 60; runs(1 / 60); } hero.vel.x = 0; runs(0.1); expect(h.now).toBe(null); runs(5); expect(h.now?.id).toBe('look'); for (let i = 0; i < 50; i++) { yaw += 0.02; runs(0.02); } expect(h.now).toBe(null);
    part = 'car'; Object.assign(hero.pos, { x: -9, y: 249, z: 31 }); runs(1); expect(h.now).toBe(null); hero.pos.z = 23.5; runs(0.3); expect(h.now?.id).toBe('jump'); hero.pos.y = 251.9; runs(0.1); expect(h.now).toBe(null);
  });
  it('of the hook over the gap: as soon as it would catch, until he has flown on it, and not only looked at the ring', () => {
    let near = false; const hero = { pos: { x: 0, y: 3, z: 0 }, vel: { x: 0, y: 0, z: 0 }, grounded: true, hook: null as object | null, st: 'move' }, h = new Hints(firstHints({ hero, fighter: { alive: true, act: null, parrying: 0 }, foes: [], on() {} } as never, { part: () => 'gap', hooks: () => near }), toldOn(null)), runs = (secs: number): void => { for (let t = 0; t < secs; t += 1 / 60) h.tick(1 / 60); };
    runs(9); expect(h.now).toBe(null); near = true; hero.hook = {}; runs(0.3); expect(h.now?.id).toBe('hook'); near = false; hero.hook = null; runs(2); expect(h.now).toBe(null);
    near = true; hero.hook = {}; runs(0.3); expect(h.now?.id).toBe('hook'); hero.st = 'zip'; runs(0.05); expect(h.now).toBe(null); hero.st = 'move'; expect(until(h, 40)).toBe(-1);
  });
  it('of the brake handle: each time he stands at it, until it has gone over, and not when he only steps away', () => {
    let part = 'gap', at = false; const hero = { pos: { x: 0, y: 3, z: 0 }, vel: { x: 0, y: 0, z: 0 }, grounded: true, hook: null, st: 'move' }, h = new Hints(firstHints({ hero, fighter: { alive: true, act: null, parrying: 0 }, foes: [], on() {} } as never, { part: () => part as never, hooks: () => false, handle: () => at }), toldOn(null)), runs = (secs: number): void => { for (let t = 0; t < secs; t += 1 / 60) h.tick(1 / 60); };
    for (let i = 0; i < 4; i++) { at = true; runs(0.3); expect(h.now?.id, `time ${i + 1}`).toBe('handle'); at = false; runs(2); expect(h.now).toBe(null); }
    at = true; runs(30); expect(h.now?.id).toBe('handle'); part = 'over'; at = false; runs(0.05); expect(h.now).toBe(null); part = 'gap'; at = true; runs(9); expect(h.now).toBe(null);
  });
  it('one at a time', () => { const h = new Hints([one(), one({ id: 'b' })], toldOn(null)); until(h, 9); expect(h.now?.id).toBe('a'); for (let i = 0; i < 60 * STANDS + 60 && h.now?.id === 'a'; i++) h.tick(1 / 60); until(h, 9); expect(h.now?.id).toBe('b'); });
});

describe('the climb', () => {
  let place: Place, yard: Yard;
  beforeAll(async () => { yard = buildClimbYard(); place = new Place(await Physics.create(), yard.geo); });
  const at = (id: string, o: { facing?: number; to?: { x: number; y: number; z: number } } = {}) => {
    const s = yard.stations.find((x) => x.id === id)!, hero = new Climber(place, o.to ?? s.at, o.facing ?? s.facing, yard.catches), pad = new CodePad(), look = { yaw: s.facing + Math.PI, pitch: 0 }, c = climbHints(hero, () => 0), hints = new Hints(c.hints, toldOn(null)), up: string[] = [];
    hero.umbrella = true; hero.onMove = c.heard;
    return { hero, pad, look, hints, up, run(secs: number, act: () => void = () => {}) { for (let t = 0; t < secs; t += 1 / 60) { act(); pad.now += 1 / 60; hero.tick(pad, look); place.phys.step(); c.tick(); hints.tick(1 / 60); if (hints.now && up.at(-1) !== hints.now.id) up.push(hints.now.id); } } };
  };
  it('he who stands still is told to walk, then to look, and nothing twice', () => { const r = at('foot'); r.run(60); expect(r.up.slice(0, 2)).toEqual(['walk', 'look']); expect(new Set(r.up).size).toBe(r.up.length); });
  it('he who plays it is told nothing', () => {
    const r = at('foot'); r.run(8, () => { r.pad.world(0, -1, r.look); r.pad.press('dodge'); if (r.hero.pos.z < 17.4) r.pad.press('jump'); });
    expect(r.up.filter((x) => x !== 'look')).toEqual([]); for (const id of ['walk', 'run', 'jump', 'wall-run']) expect(r.hints.open, id).not.toContain(id);
  });
  it('he who stands at the brink is told of the umbrella, and he who has none is not', () => {
    for (const has of [true, false]) {
      const r = at('drop60'); r.hero.umbrella = has;
      r.run(9, () => { r.pad.world(Math.sin(r.hero.facing) * 0.4, Math.cos(r.hero.facing) * 0.4, r.look); }); r.pad.move.x = r.pad.move.y = 0; expect(r.hero.pos.y).toBeGreaterThan(59);
      r.run(90); expect(r.up.filter((x) => x === 'glide')).toHaveLength(has ? 1 : 0); expect(r.up).toContain('jump-twice');
    }
  });
  it('no name of a prompt is a lesson\'s: both are kept in one list', () => {
    const ids = [...BOOK.lessons, ...BOOK.forms].map((l) => l.id); for (const h of climbHints(at('foot').hero, () => 0).hints) expect(ids).not.toContain(h.id);
  });
});

describe('the sword', () => {
  const fightOn = async (plays: boolean) => {
    const c = await car({ hero: 5, level: 4, seed: 1, guards: 10 }), hints = new Hints(swordHints(c.fight), toldOn(null)), up: string[] = [], swung = new Set<string>();
    c.fight.on((e) => { if (e.type === 'swing') swung.add(e.move); });
    if (plays) c.ring.play(undefined, 1, { ranged: false, hook: false, heavy: true });
    c.ring.run(75, () => { c.guards.tick(); c.fight.fighter.hp = c.fight.fighter.maxHp; hints.tick(1 / 60); if (hints.now && up.at(-1) !== hints.now.id) up.push(hints.now.id); return false; });
    if (process.env.SAY) console.log(plays, up, hints.open, [...swung]);
    return { up, open: hints.open, swung };
  };
  it('he who only stands there is told to cut, to parry and to dodge, each once', async () => {
    const { up } = await fightOn(false);
    for (const id of ['cut', 'parry', 'dodge']) expect(up.filter((x) => x === id), id).toHaveLength(1);
  }, 60000);
  it('he who fights is told nothing of what he does', async () => {
    const { up, open, swung } = await fightOn(true);
    expect(up).toEqual([]);
    expect(open).not.toContain('cut');
    // (noticed if, and only if, he did it: a counter is no heavy blow)
    expect(open).toContain('heavy');
    expect(!open.includes('finish')).toBe(swung.has('finisher'));
  }, 60000);
});
