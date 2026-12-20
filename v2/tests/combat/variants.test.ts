import { expect, it } from 'vitest';
import { VARIANTS, rewardOf, variantKind, type VariantId } from '../../src/foes/variants';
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
