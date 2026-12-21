// A game kept and taken up again: what was won is there, nothing broken gets in, and they stand on firm ground.
import { describe, expect, it } from 'vitest';
import { Rng } from '../../src/core/rng';
import { CityNav } from '../../src/foes/city-nav';
import { KEY, Keeper, read, settleIn, shapeOf, write, type Loaded } from '../../src/game/save';
import { freshSave, START, testSave, type GameSave } from '../../src/game/state';
import { Stranger } from '../../src/game/stranger';
import { groundOf, known, placeOf } from '../../src/game/where';
import { MAIN } from '../../src/quests/main';
import { CITY } from '../world/town';
import { begin } from './player';

const nav = CityNav.all(CITY.kit.columns);
const loaded = (raw: string | null): Loaded => { const l = read(raw); if (!l || l === 'newer') throw new Error(`not read: ${l}`); return l; };
const shelf = (raw?: string) => { const m = new Map<string, string>(raw ? [[KEY, raw]] : []); return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; };
/** half way through quest 3, with the lantern in hand */
const some = (): GameSave => {
  const s = testSave('every-lantern-leans')!, n = MAIN[2].steps.findIndex((x) => x.takes === 'lantern'), street = placeOf('west-market:smith').split('@')[0];
  Object.assign(s.progress, { level: 3, xp: 40, coins: 77, edge: 1 });
  s.quests.on['every-lantern-leans'] = n; s.quests.carry = ['lantern'];
  s.spot = { at: groundOf(street, nav), on: street }; s.lifts = ['somewhere']; s.seconds = 900;
  return s;
};
const edit = (f: (file: any) => void): string => { const file = JSON.parse(write(some())); f(file); return JSON.stringify(file); };

describe('a kept game', () => {
  it('comes back as it was', () => {
    const s = some(), l = loaded(write(s));
    expect(l.save).toEqual(s);
    expect(l.sure).toBe(true);
    const p = settleIn(l, nav);
    expect(Math.hypot(p.x - s.spot.at.x, p.y - s.spot.at.y, p.z - s.spot.at.z)).toBeLessThan(1.5);
  });
  it('keeps earned XP beyond the level cap', () => {
    const s = some();
    Object.assign(s.progress, { level: 6, xp: 0, bankedXp: 327 });
    expect(loaded(write(s)).save.progress).toEqual(s.progress);
  });
  it('is nothing when there is nothing to read, and a newer build’s is left alone', () => {
    for (const raw of [null, '', '{', 'null', '[]', '"x"', '{"v":1}', '{"v":"1","state":{}}', '{"v":0,"state":{}}', '{"v":1,"state":[]}', '{"v":1,"state":null}']) expect(read(raw), String(raw)).toBe(null);
    const raw = edit((f) => { f.v = 99; }), s = shelf(raw), k = new Keeper(s);
    expect(k.load()).toBe(null);
    expect(k.keep(freshSave())).toBe(false);
    expect(s.m.get(KEY)).toBe(raw);
  });
  it('keeps its step when steps were put in before it or taken out, and begins the quest again when its step is gone', () => {
    const n = some().quests.on['every-lantern-leans'];
    expect(loaded(edit((f) => { f.state.quests.on['every-lantern-leans'] = n + 2; })).save.quests.on['every-lantern-leans']).toBe(n);
    const l = loaded(edit((f) => { f.steps['every-lantern-leans'] = 'A step of long ago'; })).save;
    expect(l.quests.on['every-lantern-leans']).toBe(0);
    expect(l.quests.carry).toEqual([]);
  });
  it('drops what is not in the game and caps the rest', () => {
    const l = loaded(edit((f) => {
      Object.assign(f.state.progress, { level: 99, xp: -5, coins: 1e12, edge: 2.7, lining: 9, buns: -1 });
      f.state.quests.done.push('no-such-quest', 7, 'covered-road'); f.state.quests.on['no-such-quest'] = 3; f.state.quests.on['covered-road'] = 1;
      f.state.quests.flags.push('cheat', null); f.state.quests.carry = ['crowbar', 'crown']; f.state.quests.tracked = 'no-such-quest';
    })).save;
    expect(l.progress).toEqual({ level: 6, xp: 0, coins: 99999, edge: 2, lining: 3, buns: 0 });
    expect(l.quests.done).toEqual(['covered-road', 'doors-that-stick']);
    expect(Object.keys(l.quests.on)).toEqual(['every-lantern-leans']);
    expect(l.quests.flags).not.toContain('cheat');
    expect(l.quests.carry).toEqual(['lantern']);
    expect(l.quests.tracked).toBe(null);
  });
  it('trusts a point only while its District is the same, and finds ground when a street is gone', () => {
    const moved = loaded(edit((f) => { f.shape = 'other'; f.state.spot.at = { x: 0, y: 900, z: 0 }; }));
    expect(moved.sure).toBe(false);
    expect(nav.nearest(settleIn(moved, nav), 2)).toBeTruthy();
    expect(settleIn(moved, nav)).toEqual(groundOf(some().spot.on, nav));
    expect(loaded(edit((f) => { f.state.spot.on = 'west-market/a-street-that-was'; })).save.spot.on).toBe('west-market:heart');
    expect(loaded(edit((f) => { f.state.spot.on = 'nowhere/at-all'; })).save.spot.on).toBe(START);
    // a number no city has: it is not looked for, for that would take for ever
    for (const x of [1e308, -1e12]) expect(settleIn(loaded(edit((f) => { f.state.spot.at.x = x; })), nav)).toEqual(groundOf(some().spot.on, nav));
    // a point in the air over a street that still stands
    const air = loaded(edit((f) => { f.state.spot.at.y += 30; }));
    expect(settleIn(air, nav).y).toBeLessThan(some().spot.at.y + 10);
    expect(shapeOf('west-market:heart')).not.toBe(shapeOf('dragon-vein:heart'));
  });
  it('can be read however it was bent: 400 times, always a game that can be played', () => {
    const rng = new Rng('bent'), junk = [null, -1, 1e308, 0.5, '', 'x', [], {}, [[]], true, { x: 1 }];
    for (let i = 0; i < 400; i++) {
      const raw = edit((f) => {
        for (let k = 0; k < 3; k++) {
          let o = f;
          for (let d = 0; d < 4; d++) { const keys = Object.keys(o), key = keys[Math.floor(rng.range(0, keys.length))]; if (key === undefined) break; if (o[key] && typeof o[key] === 'object' && rng.range(0, 1) < 0.75) o = o[key]; else { if (o !== f || key !== 'v') o[key] = structuredClone(junk[Math.floor(rng.range(0, junk.length))]); break; } }
        }
      }), l = read(raw);
      if (!l) continue;
      if (l === 'newer') throw new Error(raw);
      const { save: s } = l, p = settleIn(l, nav);
      expect(nav.nearest(p, 2), raw).toBeTruthy();
      expect(known(s.spot.on), raw).toBe(true);
      expect(s.progress.level, raw).toBeGreaterThanOrEqual(1);
      for (const [id, n] of Object.entries(s.quests.on)) expect(MAIN.find((q) => q.id === id)!.steps[n], raw).toBeTruthy();
      expect(read(write(s)), raw).toBeTruthy();
    }
  });
  it('is not needed: storage may be full, forbidden or missing', () => {
    const no = (): never => { throw new Error('QuotaExceeded'); }, k = new Keeper({ getItem: no, setItem: no, removeItem: no });
    expect(k.load()).toBe(null); expect(k.keep(freshSave())).toBe(false); k.forget();
    expect(new Keeper(null).load()).toBe(null);
    const s = shelf('{ broken'); expect(new Keeper(s).load()).toBe(null); expect(s.m.get(`${KEY}.bad`)).toBe('{ broken');
  });
  it('is written by itself every twenty seconds, and never by a page that threw it away', () => {
    const s = shelf(), k = new Keeper(s);
    k.tick(19, freshSave); expect(s.m.size).toBe(0);
    k.tick(2, freshSave); expect(s.m.has(KEY)).toBe(true);
    k.forget(true); expect(k.keep(freshSave())).toBe(false); expect(s.m.has(KEY)).toBe(false);
  });
});

describe('a game left and taken up again', () => {
  it('goes on in a new world, to the end of the quest they were in', async () => {
    let raw = '';
    { // in the middle of quest 2, the Golden Carp Boys just beaten
      const p = await begin('one'), g = p.game, s = new Stranger(g, p.city.rides, 'one');
      s.look.yaw = Math.PI / 2;
      for (let n = 0; g.time < 420 && g.log.save.on['doors-that-stick'] !== 3; n++) { if (n % 6 === 0) p.city.near(p.hero.pos); s.think(); g.tick(s.hand, s.look); }
      expect(g.log.save.on['doors-that-stick']).toBe(3);
      raw = write(g.kept());
    }
    const l = loaded(raw), coins = l.save.progress.coins, xp = l.save.progress.xp;
    expect(coins).toBeGreaterThan(0);
    l.save.spot.at = settleIn(l, nav);
    const p = await begin('two', l.save), g = p.game, s = new Stranger(g, p.city.rides, 'two');
    expect(g.progress.save).toMatchObject({ coins, xp });
    for (let n = 0; g.time < 200 && !g.log.isDone('doors-that-stick'); n++) { if (n % 6 === 0) p.city.near(p.hero.pos); s.think(); g.tick(s.hand, s.look); }
    expect(g.log.save.done).toEqual(['covered-road', 'doors-that-stick']);
    expect(g.downs).toBe(0);
  }, 90000);
});
it('keeps a developed kite photograph beside its own save and discards malformed prints', () => {
  const s = shelf(), slot = new Keeper(s,'stack'), other = new Keeper(s,'legacy');
  const jpeg = 'data:image/jpeg;base64,/9j/4AAQ';
  expect(slot.expose(jpeg)).toBe(true);
  expect(other.print).toBeNull();
  expect(slot.print).toBe(jpeg);
  slot.keep(freshSave());
  expect(s.m.get('stack')).not.toContain(jpeg);
  s.setItem('stack.print', jpeg + '" onclick="bad');
  expect(slot.print).toBeNull();
  expect(slot.expose(jpeg + 'x'.repeat(610000))).toBe(false);
  slot.expose(jpeg);
  slot.forget(true);
  expect(slot.print).toBeNull();
  expect(slot.expose(jpeg)).toBe(false);
  expect(new Keeper(null).expose(jpeg)).toBe(false);
});
