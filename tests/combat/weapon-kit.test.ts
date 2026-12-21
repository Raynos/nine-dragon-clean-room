import { expect, it } from 'vitest';
import { WEAPONS } from '../../src/combat/data';
import { Kit } from '../../src/combat/kit';
import { Progress } from '../../src/game/progress';
import { Thumbs, thumbLayout } from '../../src/ui/thumbs';
import { ring, type Ring } from './ring';

function tap(r: Ring, action: Parameters<Ring['hand']['tap']>[0], seconds = .1): void {
  r.hand.tap(action);
  r.run(seconds);
}

/** The target holds its ground so projectile timing and cover can be measured. */
function dummy(r: Ring, x: number, z: number, y = 50) {
  const foe = r.fight.spawn('cleaver_boy', 6, { x, y, z });
  foe.wake = () => {};
  return foe;
}

it('unlocks the six Stack weapons in order and cycles the blades and ranged weapons using ordinary controls', async () => {
  const progress = new Progress(undefined, true);
  expect(progress.gain(4000).map((level) => level.weapon)).toEqual([
    'Arc crossbow', 'Butterfly swords', 'Guandao', 'Firework launcher', 'Rail rifle',
  ]);
  const r = await ring({ level: 3, stackKit: true });
  tap(r, 'nextMelee');
  expect(r.fighter.weapon.id).toBe('butterfly');
  tap(r, 'nextMelee');
  expect(r.fighter.weapon.id).toBe('jian');
  r.fighter.grow(4, 0);
  tap(r, 'nextMelee');
  tap(r, 'nextMelee');
  expect(r.fighter.weapon.id).toBe('guandao');

  const kit = new Kit(r.fight), layout = thumbLayout(390, 844, { top: 0, left: 0, right: 0, bottom: 0 });
  const thumbs = new Thumbs({
    set: (action, held) => held ? r.hand.press(action) : r.hand.release(action),
    setTouchMove: () => {},
    addTouchLook: () => {},
  }, layout);
  tap(r, 'nextRanged', .3);
  expect(r.fighter.weapon.id).toBe('crossbow');
  expect(kit.now().shown).not.toContain('nextRanged');
  r.fighter.grow(6, 0);
  thumbs.show(kit.now().shown);
  const b = layout.buttons.nextRanged;
  thumbs.down(1, b.x, b.y);
  thumbs.up(1);
  r.run(.1);
  expect(r.fighter.weapon.id).toBe('firework');
  tap(r, 'nextRanged');
  expect(r.fighter.weapon.id).toBe('rail-rifle');
  tap(r, 'nextRanged');
  expect(r.fighter.weapon.id).toBe('crossbow');
  tap(r, 'holster');
  expect(r.fighter.weapon.id).toBe('guandao');

  const classic = await ring({ level: 3 });
  expect(classic.fighter.has('butterfly')).toBe(false);
  classic.fighter.grow(6, 0);
  expect(classic.fighter.has('butterfly')).toBe(true);
  expect(classic.fighter.has('guandao')).toBe(false);
  tap(classic, 'nextRanged');
  tap(classic, 'nextRanged');
  expect(classic.fighter.weapon.id).toBe('crossbow');
});

it('the Guandao reaches beyond the sword and cuts a broad arc only with elbow room', async () => {
  for (const cramped of [false, true]) {
    const r = await ring({ level: 4, stackKit: true, boxes: cramped ? [{ x: 1.54, y: 51, z: 0, hx: .15, hy: 1, hz: 3 }] : [] });
    tap(r, 'nextMelee'); tap(r, 'nextMelee');
    const center = dummy(r, 0, -4.5), wing = dummy(r, -3.3, -1.8);
    r.hand.move.y = 1;
    tap(r, 'heavy', .1);
    r.hand.move.y = 0;
    r.run(1.1);
    expect(r.of('swing')[0]).toMatchObject({ weapon: 'guandao', move: 'guandao-sweep' });
    const hits = r.of('hit').map((e) => e.hit.foe);
    expect(hits).toContain(center);
    expect(hits.includes(wing)).toBe(!cramped);
    expect(r.of('clang')).toHaveLength(cramped ? 1 : 0);
  }
});

it('lobs real shells and blasts a group on impact without reaching through a wall', async () => {
  const r = await ring({ level: 5, stackKit: true, boxes: [{ x: 1.1, y: 51, z: -8, hx: .12, hy: 2, hz: 3 }] });
  const center = dummy(r, 0, -8), wing = dummy(r, -1.55, -8), protectedFoe = dummy(r, 1.62, -8);
  tap(r, 'nextRanged', .3); tap(r, 'nextRanged', .2);
  tap(r, 'aim', 1);
  r.look.pitch = -.055;
  tap(r, 'fire', .09);
  expect(r.of('fire').at(-1)).toMatchObject({ weapon: 'firework', charged: true });
  const shot = r.fight.shots.live.at(-1)!;
  expect(shot.weapon).toBe('firework');
  expect(r.of('blast')).toHaveLength(0);
  const loft = shot.d.y;
  r.run(.1);
  expect(shot.d.y).toBeLessThan(loft);
  r.run(1);
  expect(r.of('blast')).toHaveLength(1);
  expect(r.of('blast')[0].radius).toBe(WEAPONS.firework.blast.chargedRadius);
  expect(r.of('hit').map((e) => e.hit.foe)).toEqual(expect.arrayContaining([center, wing]));
  expect(protectedFoe.hp).toBe(protectedFoe.maxHp);
});

it('the rail rifle hits immediately, charges through a second target, and stops at cover', async () => {
  const r = await ring({ level: 6, stackKit: true, boxes: [{ x: 0, y: 51, z: -18, hx: 2, hy: 2, hz: .14 }] });
  const near = dummy(r, 0, -8), second = dummy(r, 0, -12), covered = dummy(r, 0, -20);
  tap(r, 'nextRanged', .3); tap(r, 'nextRanged'); tap(r, 'nextRanged');
  tap(r, 'aim', 1);
  r.look.pitch = -.04;
  tap(r, 'fire', .1);
  expect(r.of('fire').at(-1)).toMatchObject({ weapon: 'rail-rifle', charged: true });
  const hits = r.of('hit');
  expect(hits.map((e) => e.hit.foe)).toEqual([near, second]);
  expect(hits[0].t).toBe(r.of('fire').at(-1)!.t);
  expect(hits[0].hit.amount).toBeGreaterThan(hits[1].hit.amount);
  expect(covered.hp).toBe(covered.maxHp);
  expect(r.fighter.ammo).toBe(3);
  // Keep shooting at a new opening; the wall also truncates the displayed ray.
  r.run(3);
  r.look.yaw = -.065;
  tap(r, 'fire', .25);
  expect(r.of('fire').at(-1)!.to.z).toBeCloseTo(-17.86, 1);
});

it('switching keeps separate magazines and cancels a pending reload without transferring rounds', async () => {
  const r = await ring({ level: 6, stackKit: true });
  tap(r, 'nextRanged', .3);
  tap(r, 'fire', .3);
  expect(r.fighter.ammo).toBe(7);
  tap(r, 'reload');
  expect(r.fighter.reloading).toBeGreaterThan(0);
  tap(r, 'nextRanged');
  expect(r.fighter.reloading).toBe(0);
  tap(r, 'fire', .3);
  expect(r.fighter.ammo).toBe(2);
  tap(r, 'nextRanged');
  expect(r.fighter.ammo).toBe(4);
  tap(r, 'nextRanged');
  expect(r.fighter.ammo).toBe(7);
  tap(r, 'nextRanged');
  expect(r.fighter.ammo).toBe(2);
});
