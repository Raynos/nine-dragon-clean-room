// Being hit (P4): three reactions by the share of his health a blow takes, and a hold for the two it is between only.
import { describe, expect, it } from 'vitest';
import type { Tell } from '../../src/combat/events';
import { fallWay, HURT, reactionTo } from '../../src/combat/hurt';
import type { Techniques } from '../../src/combat/skills';
import type { Foe } from '../../src/foes/foe';
import { M } from '../../src/metrics';
import { ring, type Ring } from './ring';

/** a foe who only stands there, `d` metres in front (or to the side), and a blow of his that takes `share` of the hero's health */
const stands = (r: Ring, x: number, z: number): Foe => { const p = r.hero.pos, f = r.fight.spawn('cleaver_boy', 1, { x: p.x + x, y: p.y, z: p.z + z }); f.wake = () => {}; return f; };
const tellOf = (r: Ring, f: Foe): Tell => ({ id: r.fight.nextId(), foe: f, attack: f.kind.attacks[0], t0: r.fight.time - 0.5, strikeAt: r.fight.time, at: { ...f.pos }, yaw: 0, spot: null, to: null, locked: true, struck: true, cancelled: false, done: true, flying: 0 });
const strike = (r: Ring, f: Foe, share: number, knock = 0): boolean => {
  const h = r.hero.pos, x = h.x - f.pos.x, z = h.z - f.pos.z, l = Math.hypot(x, z);
  return r.fighter.hurt(tellOf(r, f), (share * r.fighter.maxHp) / (100 / 6), { x: x / l, y: 0, z: z / l }, knock, false);
};
const how = (r: Ring) => r.of('hurt').at(-1)!.how;
/** Nine Dragons is charged */ const full = (r: Ring): void => { (r.fighter as unknown as { arts: Techniques }).arts.charge = 1; };

describe('three reactions', () => {
  it('goes by the share of his full health: under 9.5%, from there on, from 22% on', () => {
    expect([1, 9.4, 9.5, 21.9, 22, 90].map((n) => reactionTo(n, 100))).toEqual(['flinch', 'flinch', 'stagger', 'stagger', 'down', 'down']);
  });

  it('a flinch leaves him everything: he walks on, and the cut he is in still lands', async () => {
    const r = await ring(), f = stands(r, 0, -1.8);
    r.hand.tap('attack'); r.run(0.05);
    const act = r.fighter.act; expect(act).not.toBeNull();
    expect(strike(r, f, 0.06)).toBe(true); expect(how(r)).toBe('flinch');
    expect(r.fighter.act).toBe(act);
    expect(r.run(0.4, () => r.of('hit').length > 0)).toBe(true);
    const r2 = await ring(), g = stands(r2, 6, 0), z = r2.hero.pos.z;
    r2.hand.move = { x: 0, y: 1 }; r2.run(0.3); strike(r2, g, 0.06); r2.run(0.3);
    expect(z - r2.hero.pos.z).toBeGreaterThan(2);
  });

  it('a shove hardly hurts and moves him all the same, and his cut still lands', async () => {
    const r = await ring(), f = stands(r, 0, -1.8), z = r.hero.pos.z;
    r.hand.tap('attack'); r.run(0.05); const act = r.fighter.act;
    strike(r, f, 0.06, 9); expect(how(r)).toBe('flinch'); expect(r.fighter.act).toBe(act);
    r.run(0.4); expect(r.hero.pos.z - z).toBeGreaterThan(0.8);
  });

  it('a stagger takes his hands and feet from him for a quarter of a second, and ends the cut', async () => {
    const r = await ring(), f = stands(r, 0, -1.8);
    r.hand.tap('attack'); r.run(0.05);
    strike(r, f, 0.15); expect(how(r)).toBe('stagger'); expect(r.fighter.act).toBeNull();
    while (r.fight.frozen) r.tick();
    const t = r.fight.time; r.hand.press('attack');
    expect(r.run(0.6, () => r.fighter.act !== null)).toBe(true);
    expect(r.fight.time - t).toBeGreaterThan(HURT.stagger - 0.03); expect(r.fight.time - t).toBeLessThan(HURT.stagger + 0.05);
  });

  it('once Nine Dragons has begun, no blow stops or moves him: it costs its health, and the shockwave goes out', async () => {
    for (const [share, after] of [[0.06, 0.05], [0.15, 0.05], [0.15, 0.3], [0.3, 0.05], [0.3, 0.3]] as const) {
      const r = await ring({ level: 5 }), f = stands(r, 0, -1.8), { x, z } = r.hero.pos; full(r);
      r.hand.tap('ultimate'); r.run(after); const { act, hp } = r.fighter; expect(act?.move.id).toBe('nine dragons');
      expect(strike(r, f, share, 9)).toBe(true); expect(r.fighter.hp).toBeLessThan(hp); expect(how(r)).toBe('flinch'); expect(r.fighter.act).toBe(act); expect(r.fighter.floored).toBeNull();
      expect(r.run(0.6, () => r.of('hit').some((e) => e.hit.move === 'nine dragons'))).toBe(true); expect(Math.hypot(r.hero.pos.x - x, r.hero.pos.z - z)).toBeLessThan(0.3);
      /* (and as soon as it is over, a blow is a blow again) */ expect(r.run(2, () => !r.fighter.act)).toBe(true); r.run(0.6); strike(r, f, 0.3); expect(how(r)).toBe('down');
    }
  });

  it('a blow that kills him ends Nine Dragons too', async () => {
    const r = await ring({ level: 5 }), f = stands(r, 0, -1.8); full(r); r.hand.tap('ultimate'); r.run(0.05); r.fighter.hp = 1;
    strike(r, f, 0.3); expect(r.fighter.alive).toBe(false); r.run(0.8); expect(r.of('hit')).toHaveLength(0);
  });

  it('from 22% on he is on his back for 1.2 s, and nothing he presses changes that but the roll', async () => {
    const r = await ring(), f = stands(r, 0, -1.8);
    strike(r, f, 0.25); expect(how(r)).toBe('down'); expect(r.fighter.floored?.way).toBe('back');
    while (r.fight.frozen) r.tick();
    const t = r.fight.time;
    r.hand.move = { x: 1, y: 0 };
    expect(r.run(2, () => { r.hand.tap('attack'); r.hand.tap('jump'); return !r.fighter.floored; })).toBe(true);
    expect(r.fight.time - t).toBeCloseTo(HURT.down, 1); expect(r.of('swing').every((e) => e.t - t > HURT.down - 0.03)).toBe(true); expect(r.hero.grounded).toBe(true);
  });

  it('he can roll out from 0.42 s on and not before, and a press a little early is kept', async () => {
    const r = await ring(), f = stands(r, 0, -1.8);
    strike(r, f, 0.25); while (r.fight.frozen) r.tick();
    const t = r.fight.time; r.hand.move = { x: 1, y: 0 };
    r.run(0.05); r.hand.tap('dodge'); r.run(0.2); expect(r.hero.st).toBe('move'); // too early by far: forgotten
    r.run(0.05); r.hand.tap('dodge');
    expect(r.run(0.5, () => r.hero.st === 'dodge')).toBe(true);
    expect(r.fight.time - t).toBeGreaterThan(HURT.roll - 0.02); expect(r.fight.time - t).toBeLessThan(HURT.roll + 0.05);
    r.tick(); expect(r.fighter.floored).toBeNull();
  });

  it('lying down he is hurt again but not knocked down again; and the hold of a ledge or rope is not knocked out of his hands', async () => {
    const r = await ring(), f = stands(r, 0, -1.8);
    strike(r, f, 0.25); while (r.fight.frozen) r.tick();
    r.run(0.7); const t = r.fighter.floored!.t, hp = r.fighter.hp;
    expect(strike(r, f, 0.25)).toBe(true); expect(how(r)).toBe('stagger'); expect(r.fighter.hp).toBeLessThan(hp); expect(r.fighter.floored!.t).toBe(t);
    const up = await ring(), g = stands(up, 0, -1.8);
    up.hero.st = 'zip'; strike(up, g, 0.3); expect(how(up)).toBe('stagger');
  });

  it('the place itself hurts him the same three ways, and says so in words of its own', async () => {
    const r = await ring(), full = r.fighter.maxHp;
    expect(r.fighter.scathe('row', 1 / 3, { x: 1, y: 0, z: 0 }, 0)).toBe(true);
    expect(r.fighter.hp).toBe(full - Math.round(full / 3)); expect(r.fighter.floored).not.toBeNull();
    expect(r.of('scathed')[0]).toMatchObject({ what: 'row', how: 'down', dx: 1 }); expect(r.of('hurt')).toHaveLength(0);
    expect(r.fighter.scathe('row', 1 / 3, { x: 1, y: 0, z: 0 }, 0)).toBe(false); // (mercy: the same half second as after a blow)
    r.run(2); r.fighter.scathe('steam', 1, { x: 0, y: 0, z: 0 }, 0);
    expect(r.fighter.down).toBe(true); expect(r.of('hero_down')[0].tell).toBeNull();
  });

  it('falls the way it went', () => {
    // (facing +z)
    expect([fallWay(0, 0, -1), fallWay(0, 0, 1), fallWay(0, 1, 0), fallWay(0, -1, 0)]).toEqual(['back', 'front', 'left', 'right']);
  });
});

describe('the hold', () => {
  it('his blow holds him and the one he hits; the third walks on', async () => {
    const r = await ring(), hit = stands(r, 0, -1.8), third = r.fight.spawn('cleaver_boy', 1, { x: 9, y: r.hero.pos.y, z: r.hero.pos.z });
    third.wake(); r.run(0.6);
    r.hand.tap('heavy'); expect(r.run(1, () => r.of('hit').length > 0)).toBe(true);
    const me = { ...r.hero.pos }, him = { ...hit.pos }, that = { ...third.pos }, a = r.fighter.act!.t, clock = r.fight.time;
    let n = 0;
    while (r.fight.frozen) { expect(r.fight.holds(hit)).toBe(true); expect(r.fight.holds(third)).toBe(false); r.tick(); n++; }
    expect(n).toBe(r.of('hit')[0].hit.stop); expect(n).toBeGreaterThan(5);
    expect(r.hero.pos).toEqual(me); expect(hit.pos).toEqual(him); expect(r.fighter.act!.t).toBe(a);
    expect(Math.hypot(third.pos.x - that.x, third.pos.z - that.z)).toBeGreaterThan(0.1);
    expect(r.fight.time - clock).toBeCloseTo(n * M.tick, 6);
  });

  it('a held foe\'s own blow comes as much later as he was held, so its warning is never shorter', async () => {
    const r = await ring(), f = r.fight.spawn('cleaver_boy', 1, { x: 0, y: r.hero.pos.y, z: r.hero.pos.z - 1.6 });
    f.wake(); expect(r.run(6, () => !!f.act && !f.act.tell.struck)).toBe(true);
    const tell = f.act!.tell, left = tell.strikeAt - r.fight.time;
    r.fight.freeze(9, f); for (let i = 0; i < 9; i++) r.tick();
    expect(tell.strikeAt - r.fight.time).toBeCloseTo(left, 6);
    // (what it was like without: the clock runs on for the others, so his blow would have come 0.15 s sooner)
    expect(r.fight.time).toBeGreaterThan(0);
  });

  it('held by his own blow he can still dodge somebody else\'s, and only then', async () => {
    for (const other of [true, false]) {
      const r = await ring(), hit = stands(r, 0, -1.8), third = stands(r, 2, 0);
      r.hand.tap('attack'); expect(r.run(1, () => r.of('hit').length > 0)).toBe(true);
      expect(r.fight.holds(hit)).toBe(true);
      if (other) r.fight.director.tells.push({ ...tellOf(r, third), struck: false, done: false, strikeAt: r.fight.time + 0.2 });
      r.hand.move = { x: 0, y: -1 }; r.hand.tap('dodge'); r.tick();
      expect(r.hero.st === 'dodge').toBe(other);
    }
  });
});
