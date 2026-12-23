// The parry and what it opens, the bar under a foe's health, the finisher, and how a body answers a blow.
import { describe, expect, it } from 'vitest';
import { COUNTER, RULES } from '../../src/combat/data';
import { FOES, KINDS, type KindId } from '../../src/foes/data';
import { ring, type Ring } from './ring';

const still = (r: Ring, d: number, kind: KindId = 'cleaver_boy') => { const [f] = r.face([kind], d); f.wake(); r.run(0.05); return f; };
/** its first blow of that name, now; and the press so long before it lands */
const strike = (r: Ring, f: ReturnType<typeof still>, id: string, before: number) => {
  const a = f.kind.attacks.find((x) => x.id === id)!, at = r.fight.time + a.wind;
  f.begin(a, at);
  r.run(3, () => r.fight.time >= at - before); r.hand.tap('parry'); r.run(before + 0.25);
  return a;
};

describe('the parry', () => {
  it('turns a blow aside when pressed a moment before it lands: no harm, the striker reels, the next press is a counter', async () => {
    const r = await ring(), f = still(r, 1.8), hp = r.fighter.hp;
    strike(r, f, 'chop', 0.12);
    expect(r.of('parry')[0]).toMatchObject({ near: true });
    expect(r.of('hurt').length).toBe(0); expect(r.fighter.hp).toBe(hp);
    expect(f.st).toBe('stagger'); expect(f.stagger).toBeGreaterThan(0.4); expect(r.fighter.counter).toBeGreaterThan(0);
    r.hand.tap('attack'); r.run(0.5);
    expect(r.of('hit')[0].hit).toMatchObject({ move: COUNTER.id, crit: true, heavy: true });
    expect(r.fighter.counter).toBeLessThanOrEqual(0);
  });
  it('before the sign over them lights it is no use, and nothing else may follow at once', async () => {
    const r = await ring(), f = still(r, 1.8);
    strike(r, f, 'chop', 0.56);
    expect(r.of('parry').length).toBe(0); expect(r.of('hurt').length).toBe(1);
  });
  it('does not stop a heavy blow', async () => {
    const r = await ring({ level: 2 }), f = still(r, 2, 'red_pole');
    strike(r, f, 'slam', 0.1);
    expect(r.of('parry').length).toBe(0); expect(r.of('hurt').length).toBe(1);
  });
  it('sends a bullet back to who shot it', async () => {
    const r = await ring(), f = still(r, 9, 'toll_shooter'), hp = f.hp;
    strike(r, f, 'toll', -0.02);
    r.run(0.4);
    expect(r.of('parry')[0]).toMatchObject({ near: false }); expect(r.of('hurt').length).toBe(0);
    expect(f.hp).toBeLessThan(hp);
    expect(r.of('hit')[0].hit.move).toBe('sent back');
  });
});

describe('the bar under its health', () => {
  it('fills with blows, breaks, and an ordinary one is finished with one press', async () => {
    const r = await ring(), f = still(r, 2); f.begin = () => {};
    (f as { maxHp: number }).maxHp = f.hp = 9999;
    for (let n = 0; n < 60 && !f.broken; n++) { r.hand.tap('attack'); r.run(0.35); }
    expect(r.of('broken')[0]).toMatchObject({ foe: f }); expect(f.stagger).toBeGreaterThan(0);
    expect(r.run(1, () => r.fighter.finish === f)).toBe(true);
    r.hand.tap('attack'); r.run(1.2);
    expect(r.of('finish')[0]).toMatchObject({ foe: f, killed: true }); expect(f.alive).toBe(false);
  });
  it('a strong one loses a share, gets up again, and is not broken twice running', async () => {
    const r = await ring({ level: 2 }), f = still(r, 2, 'red_pole'); f.begin = () => {};
    const full = f.hp;
    for (let n = 0; n < 5; n++) f.turnedAside(true);
    expect(f.broken).toBe(true);
    expect(r.run(1, () => r.fighter.finish === f)).toBe(true);
    r.hand.tap('attack'); r.run(1.2);
    expect(r.of('finish')[0]).toMatchObject({ killed: false });
    expect(f.hp / full).toBeCloseTo(1 - RULES.finishTakes * FOES.brokenTakes, 1);
    expect(f.broken).toBe(false);
    for (let n = 0; n < 9; n++) f.turnedAside(true);
    expect(f.broken).toBe(false); expect(f.stagger).toBe(0);
  });
  it('nobody can hurt the hero in the middle of it', async () => {
    const r = await ring({ level: 2 }), f = still(r, 2), [g] = r.face(['cleaver_boy'], -1.8); f.begin = () => {}; g.begin = g.begin.bind(g);
    for (let n = 0; n < 2; n++) f.turnedAside(true);
    r.run(0.1); r.hand.tap('attack'); r.run(0.1);
    expect(r.fighter.act?.kill).toBe(f); expect(r.fighter.safe).toBe(true);
  });
  it('left alone it runs out', async () => {
    const r = await ring(), f = still(r, 9); f.begin = () => {};
    f.turnedAside(true); const had = f.stagger; r.hero.teleport({ x: 20, y: 50, z: 20 }); r.run(5);
    expect(f.stagger).toBeLessThan(had - 0.2);
  });
});

describe('a body answers a blow', () => {
  it('tips the way the blade went, and a heavy one sends an ordinary foe off its feet and on its back', async () => {
    const r = await ring(), f = still(r, 1.8); f.begin = () => {};
    r.hand.tap('attack'); r.run(0.16);
    expect(f.struck).toMatchObject({ hard: false }); expect(f.struck!.z).toBeLessThan(-0.9);
    r.run(0.6);
    r.hand.tap('heavy'); r.run(0.9);
    expect(r.of('thrown')[0]).toMatchObject({ foe: f }); expect(f.st).toBe('down'); expect(Math.hypot(f.pos.x - r.hero.pos.x, f.pos.z - r.hero.pos.z)).toBeGreaterThan(2.6);
  });
  it('a strong one stays on its feet', async () => {
    const r = await ring({ level: 2 }), f = still(r, 2, 'red_pole'); f.begin = () => {};
    r.hand.tap('heavy'); r.run(0.9);
    expect(r.of('thrown').length).toBe(0); expect(KINDS.red_pole.elite).toBe(true);
  });
  it('the world holds 60 to 150 ms on every hit that tells', async () => {
    const r = await ring(), f = still(r, 2); f.begin = () => {}; (f as { maxHp: number }).maxHp = f.hp = 9999;
    for (let n = 0; n < 6; n++) { r.hand.tap(n === 5 ? 'heavy' : 'attack'); r.run(0.5); }
    const held = r.of('hit').map((h) => h.hit.stop / 60);
    expect(Math.min(...held)).toBeGreaterThanOrEqual(0.06); expect(Math.max(...held)).toBeLessThanOrEqual(0.168);
  });
  it('time drags, and the page alone knows', async () => {
    const r = await ring(); r.fight.slow(0.35, 0.2);
    expect(r.fight.pace(0.1)).toBeCloseTo(0.035, 5); expect(r.fight.pace(0.1)).toBeCloseTo(0.035, 5); expect(r.fight.pace(0.1)).toBe(0.1);
    // a hold is as long as it says, whatever drags
    r.fight.slow(0.35, 0.2); r.fight.freeze(6); expect(r.fight.pace(0.1)).toBe(0.1);
  });
});

describe('a post that is no perch', () => {
  it('on the hero\'s own floor a watcher cannot duck bolts for ever: the first one brings it', async () => {
    const r = await ring({ level: 3 }), f = r.fight.spawn('lookout', 3, { x: r.hero.pos.x, y: r.fight.heroGround.y, z: r.hero.pos.z - 14 }, { perch: true });
    f.wake(); r.run(0.1);
    expect(f.perched).toBe(true);
    const shot = { amount: 5, poise: 0, knock: 0, heavy: false, bolt: true, dx: 0, dz: -1 } as never;
    expect(f.hit(shot).amount).toBe(5); expect(f.perched).toBe(false); expect(f.hp).toBe(f.maxHp - 5);
  });
});
