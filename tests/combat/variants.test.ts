import { expect, it } from 'vitest';
import { VARIANTS, rewardOf, variantKind, type VariantId } from '../../src/foes/variants';
import { KINDS } from '../../src/foes/data';
import { ring } from './ring';

it('the authored visitors keep their body, name, counter and complete attack chains', () => {
  for (const id of Object.keys(VARIANTS) as VariantId[]) {
    const k = variantKind(id);
    expect(k.id).toBe(VARIANTS[id].kind);
    expect(k.name).toBe(VARIANTS[id].name);
    expect(k.rare).toBeUndefined();
    expect(k.asks.length).toBeGreaterThan(20);
    for (const a of k.attacks) {
      if (a.then) expect(k.attacks.map((x) => x.id)).toContain(a.then);
      expect(a.wind).toBeGreaterThanOrEqual(a.strike === 'leap' ? 0.7 : 0.5);
    }
  }
});

it('Mei’s collector leads with the hook and leaves room to parry it', async () => {
  const r = await ring();
  const f = r.fight.spawn('cleaver_boy', 1, { x: 0, y: 50, z: -3 }, { variant: 'collector', rare: true });
  expect(f.rank).toBe('common');
  f.wake();
  expect(r.run(4, () => !!f.act && f.act.tell.strikeAt - r.fight.time < 0.14)).toBe(true);
  expect(f.act?.a.id).toBe('hook');
  r.hand.tap('parry'); r.run(0.4);
  expect(r.of('parry')).toHaveLength(1);
  expect(r.fighter.counter).toBeGreaterThan(0);
});

it('Red Thread can be grounded by cutting the taut line without hitting her', async () => {
  for (const early of [true, false]) {
    const r = await ring();
    const f = r.fight.spawn('rope_dart', 2, { x: 0, y: 50, z: -9 }, { variant: 'red_thread' });
    f.wake();
    expect(f.rank).toBe('rare');
    expect(rewardOf(f.variant)).toBe('braided-grip');
    r.run(2, () => !!f.act && (early || f.act.tell.locked));
    expect(f.act?.a.sever).toBe(true);
    r.hand.tap('attack'); r.run(1.8);
    expect(f.hp).toBe(f.maxHp);
    expect(r.of('sever')).toHaveLength(early ? 0 : 1);
    expect(r.of('hurt')).toHaveLength(early ? 1 : 0);
    if (!early) expect(f.st).toBe('stagger');
  }
});

it('the Switch House gatekeeper traces the rail before charging it', async () => {
  const r = await ring();
  const f = r.fight.spawn('visor_blade', 2, { x: 0, y: 50, z: -7 }, { variant: 'dimming_sun' });
  f.wake(); r.run(3, () => !!f.act?.tell.locked);
  expect(f.rank).toBe('elite');
  expect(f.act?.a.id).toBe('live_rail');
  expect(f.act!.tell.to!.z).toBeGreaterThan(0);
  r.hand.move.x = 1; r.hand.tap('dodge'); r.run(1.4);
  expect(r.of('hurt')).toHaveLength(0);
});

it('the Porter sends the trolley down its lane and stays clear of the rails himself', async () => {
  for (const dodge of [false, true]) {
    const r = await ring({ level: 2 });
    const f = r.fight.spawn('cleaver_boy', 2, { x: 0, y: 50, z: -6.5 }, { variant: 'night_porter' });
    f.wake();
    expect(r.run(4, () => f.act?.a.id === 'trolley' && f.act.tell.locked)).toBe(true);
    const start = { ...f.pos };
    expect(r.of('tell').map((e) => e.tell.attack.id)).toEqual(['whistle', 'trolley']);
    if (dodge) { r.hand.move.x = 1; r.hand.tap('dodge'); }
    r.run(1.4);
    expect(r.of('hurt')).toHaveLength(dodge ? 0 : 1);
    expect(Math.hypot(f.pos.x - start.x, f.pos.z - start.z)).toBeLessThan(0.5);
  }
});

it('the floor surge lands on the promised mark and a late jump clears it', async () => {
  for (const jump of [false, true]) {
    const r = await ring({ level: 3 });
    const f = r.fight.spawn('rope_dart', 3, { x: 0, y: 50, z: -8 }, { variant: 'glass_eel' });
    f.wake(); r.run(3, () => !!f.act?.tell.locked);
    const t = f.act!.tell, target = { ...t.spot! };
    expect(t.attack.id).toBe('ripple');
    r.run(1, () => t.strikeAt - r.fight.time < 0.22);
    if (jump) r.hand.tap('jump');
    r.run(0.4);
    expect(t.spot).toEqual(target);
    expect(r.of('hurt')).toHaveLength(jump ? 0 : 1);
  }
});

it('venting a frosted line cuts off the discharge and opens the gunner once', async () => {
  const r = await ring({ level: 6 });
  const f = r.fight.spawn('visor_gunner', 6, { x: 0, y: 50, z: -7 }, { variant: 'blue_rupture' });
  expect(f.vent()).toBe(false);
  f.wake(); r.run(4, () => !!f.act?.tell.locked);
  expect(f.vent()).toBe(true);
  expect(f.vent()).toBe(false);
  r.run(2.5);
  expect(f.st).toBe('stagger'); expect(f.soft).toBeGreaterThan(1);
  expect(r.of('hurt')).toHaveLength(0);
});

it('closes the bypass on the discharge frame, while Blue Rupture is still recovering', async () => {
  const r = await ring({ level: 6 });
  const f = r.fight.spawn('visor_gunner', 6, { x: 0, y: 50, z: -7 }, { variant: 'blue_rupture' });
  f.wake();
  expect(r.run(4, () => f.act?.a.id === 'freeze' && f.act.tell.locked)).toBe(true);
  const t = f.act!.tell;
  expect(f.canVent).toBe(true);
  expect(r.run(2, () => t.struck)).toBe(true);
  expect(f.act?.tell).toBe(t);
  expect(f.canVent).toBe(false);
  expect(f.vent()).toBe(false);
  expect(r.of('sever')).toHaveLength(0);
  expect(r.of('hurt')).toHaveLength(1);
});

it('breaking the mirror exposes Pale Sister and removing her cannot leave a stray drone', async () => {
  for (const breakIt of [false, true]) {
    const r = await ring({ level: 5 });
    const f = r.fight.spawn('painted_knife', 5, { x: 0, y: 50, z: -6 }, { variant: 'pale_sister' });
    f.wake(); f.wake();
    expect(r.fight.foes).toHaveLength(2);
    const drone = f.mirror!;
    expect(drone.variant).toBe('drone');
    if (breakIt) {
      drone.hit({ amount: drone.maxHp, poise: 2, heavy: true, knock: 0, dx: 0, dz: 1 });
      expect(f.mirror).toBeNull(); expect(f.st).toBe('stagger');
      expect(f.soft).toBeGreaterThan(1);
    }
    r.fight.remove(f); r.run(1.5);
    expect(r.fight.foes).toHaveLength(0);
  }
});

it('lets the Courier parry the Bell Runner’s actual landing', async () => {
  const r = await ring({ level: 4 });
  const f = r.fight.spawn('painted_knife', 4, { x: 0, y: 50, z: -5.6 }, { variant: 'bell_runner' });
  f.wake();
  expect(r.run(3, () => f.act?.a.id === 'bell')).toBe(true);
  const t = f.act!.tell;
  expect(t.spot).toBeTruthy();
  expect(r.run(2, () => t.strikeAt - r.fight.time <= .065)).toBe(true);
  r.hand.tap('parry');
  expect(r.run(.35, () => r.of('parry').some((e) => e.tell === t && e.precise))).toBe(true);
  expect(r.of('hurt')).toHaveLength(0);
});

it.each(['cleaver_boy', 'painted_knife', 'visor_blade', 'hopper'] as const)('%s street rare has a distinct tell and counter', async (kind) => {
  const r = await ring({ level: 5 });
  const base = KINDS[kind], identity = base.rare!;
  const f = r.fight.spawn(kind, 5, { x: 0, y: 50, z: -3.05 }, { rare: true });
  expect(f.rank).toBe('rare');
  expect(f.name).toBe(identity.name);
  expect(f.kind.tint).not.toBe(base.tint);
  expect(f.kind.asks).toBe(identity.asks);
  f.wake();
  expect(r.run(3.7, () => r.of('tell').some((e) => e.tell.attack === identity.move))).toBe(true);
  expect(base.attacks.some((a) => a.id === identity.move.id)).toBe(false);
});
