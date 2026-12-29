import { expect, it } from 'vitest';
import { Arc, FULL_DRAW, MAGAZINE, STRING_DRAW } from '../../src/bow/arc';
import { conducts, hostile } from '../../src/bow/current';
import { WEAPONS } from '../../src/combat/data';
import type { BoxCol } from '../../src/core/physics';
import type { KindId } from '../../src/foes/data';
import { BARE } from '../../src/game/items';
import { box } from '../bot';
import { ring, type Ring } from '../combat/ring';

async function armed(boxes: BoxCol[] = []) {
  const r = await ring({ level: 6, wet: () => true, boxes }), rack = { rounds: MAGAZINE };
  const f = r.fighter, arc = f.arc = new Arc(r.fight, rack, () => {});
  f.worn = { ...BARE, fit: 'arc' };
  r.hand.tap('holster'); r.run(.27);
  expect(f.drawn).toBe('ranged');
  return { r, rack, f, arc };
}

function at(r: Ring, x: number, z: number, kind: KindId = 'cleaver_boy') {
  const foe = r.fight.spawn(kind, 6, { x, y: 50, z });
  foe.wake();
  foe.hold(5);
  return foe;
}

it('requires the smith fitting even above the arena level, and never cycles to a launcher', async () => {
  const r = await ring({ level: 20 }), f = r.fighter;
  f.arc = new Arc(r.fight, { rounds: MAGAZINE }, () => {});
  for (const fit of [undefined, 'runner', 'guard'] as const) {
    f.worn = { ...BARE, fit };
    r.hand.tap('nextRanged'); r.run(.2);
    r.hand.tap('holster'); r.run(.2);
    expect(f.drawn).toBe('melee');
  }
  f.worn = { ...BARE, fit: 'arc' };
  r.hand.tap('holster'); r.run(.25);
  r.hand.tap('nextRanged'); r.run(.25);
  expect(f.weapon.id).toBe('crossbow');
  r.hand.tap('holster'); r.run(.1);
  expect(f.weapon.id).toBe('jian');
});

it('toggles sights independently of a precise tap and spends only on a real shot', async () => {
  const { r, f, rack } = await armed();
  r.hand.tap('aim'); r.run(.8);
  expect([f.sights, f.charge, f.ammo]).toEqual([1, 0, MAGAZINE]);
  r.hand.tap('fire'); r.run(.25);
  expect(r.of('fire')).toHaveLength(1);
  expect(r.of('fire')[0]).toMatchObject({ weapon: 'crossbow', charged: false, from: f.eye, to: { x: 0, y: f.eye.y, z: -WEAPONS.crossbow.range } });
  expect(rack.rounds).toBe(MAGAZINE - 1);
  r.hand.tap('aim'); r.run(.2);
  expect(f.sights).toBe(0);
  r.hand.press('fire'); r.run(1.2);
  expect(r.of('charged')).toHaveLength(1);
  expect(r.of('fire')).toHaveLength(1);
  r.hand.tap('holster'); r.tick(); r.hand.release('fire'); r.run(.3);
  expect(r.of('fire')).toHaveLength(1);
  expect([f.drawn, f.sights, f.fp, f.charge]).toEqual(['melee', 0, 0, 0]);
});

it('arcs from the actual impact to both sides of a wet crowd and caps even the named coil', async () => {
  const { r, f } = await armed();
  f.worn = { ...f.worn, perks: ['glass-eel'] };
  const first = at(r, 0, -8), left = at(r, -2.2, -8), right = at(r, 2, -8), fourth = at(r, 5, -8);
  r.hand.press('fire'); r.run(.7); r.hand.release('fire'); r.run(.4);
  expect(r.of('fire')[0]).toMatchObject({ charged: true });
  expect(r.of('arc')).toHaveLength(2);
  expect(r.of('hit').map(e => e.hit.foe.id)).toEqual([first.id, right.id, left.id]);
  expect(fourth.hp).toBe(fourth.maxHp);
  for (const e of r.of('arc')) {
    expect(e.from.y).toBeCloseTo(50, 0);
    expect(e.from.x).toBeCloseTo(0, 1);
  }
});

it('rejects dry seams and cover in both directions, insulation and non-combatants', async () => {
  const { r, arc } = await armed([box(-1, 50.35, -8, .02, .35, 2)]);
  const first = at(r, 0, -8), dry = at(r, 2, -8), covered = at(r, -2, -8);
  const insulated = at(r, 0, -11, 'visor_gunner'), friend = at(r, 0, -4), host = at(r, 1, -5);
  friend.friend = true;
  host.hold(Infinity);
  arc.wet = p => p.x < .7 || p.x > .9;
  r.hand.press('fire'); r.run(.7);
  expect([hostile(friend), hostile(host), hostile(first)]).toEqual([false, false, true]);
  for (const other of [dry, covered]) {
    expect(conducts(r.fight, arc.wet, first.pos, other.pos)).toBe(false);
    expect(conducts(r.fight, arc.wet, other.pos, first.pos)).toBe(false);
  }
  r.hand.release('fire'); r.run(.3);
  expect(r.of('hit').map(e => e.hit.foe.id)).toEqual([first.id]);
  expect(r.of('arc')).toHaveLength(0);
  for (const untouched of [friend, host, dry, covered, insulated]) expect(untouched.hp).toBe(untouched.maxHp);
});

it('does not start a shot on the far side of thin cover even at point blank', async () => {
  const { r } = await armed([box(0, 51.55, -.17, 2, .2, .01)]);
  const behind = at(r, 0, -2);
  r.hand.tap('fire'); r.run(.3);
  expect(r.of('fire')).toHaveLength(1);
  expect(behind.hp).toBe(behind.maxHp);
});

it('only the original slower string retains partial tension after a dodge and redraw', async () => {
  for (const string of [false, true]) {
    const { r, f, arc } = await armed();
    f.worn = { ...f.worn, ...(string && { perks: ['crossbow-string'] as const }) };
    r.hand.tap('aim'); r.hand.press('fire'); r.run(FULL_DRAW + .05);
    expect(f.charge === 1).toBe(!string);
    if (string) expect(f.charge).toBeCloseTo((FULL_DRAW + .05) / STRING_DRAW, 1);
    r.hand.tap('dodge'); r.tick();
    expect(r.hero.st).toBe('dodge');
    expect([f.drawn, f.fp, f.sights, f.aiming]).toEqual(['melee', 0, 0, false]);
    expect(arc.banked).toBe(string ? .55 : 0);
    r.hand.release('fire'); r.run(.65);
    expect(r.of('fire')).toHaveLength(0);
    r.hand.tap('holster'); r.run(.3);
    r.hand.press('fire'); r.run(.42); r.hand.release('fire'); r.run(.2);
    expect(r.of('fire')[0]).toMatchObject({ charged: string });
    expect(arc.banked).toBe(0);
  }
});

it('interrupts reload without minting bolts, and charges a full reload after returning', async () => {
  const { r, arc, rack, f } = await armed();
  for (let n = 0; n < MAGAZINE; n++) { r.hand.tap('fire'); r.run(.25); }
  expect(r.of('fire')).toHaveLength(MAGAZINE);
  expect(rack.rounds).toBe(0);
  expect(f.reloading).toBeGreaterThan(0);
  arc.restriction = 'Carry the bag with both hands.';
  r.run(2);
  expect([f.drawn, f.reloading, rack.rounds]).toEqual(['melee', 0, 0]);
  const notes: string[] = [];
  arc.notice = text => notes.push(text);
  r.hand.tap('holster'); r.run(.2);
  expect(notes).toEqual([arc.restriction]);
  arc.restriction = '';
  r.hand.tap('holster'); r.run(WEAPONS.crossbow.reload - .1);
  expect(rack.rounds).toBe(0);
  r.run(.2);
  expect(rack.rounds).toBe(MAGAZINE);
});

it('cancels on a conversation, defeat or a lost release without firing a buffered bolt', async () => {
  const { r, f } = await armed();
  r.hand.tap('aim'); r.hand.press('fire'); r.run(.7);
  r.fight.shield = true;
  r.hand.release('fire'); r.run(.2);
  expect([f.drawn, f.fp, f.charge]).toEqual(['melee', 0, 0]);
  r.fight.shield = false;
  r.hand.tap('holster'); r.run(.3);
  r.hand.press('fire'); r.run(.5);
  Object.assign(r.hand, { consumeRelease: () => -1 });
  r.hand.release('fire'); r.run(.3);
  expect(f.charge).toBe(0);
  r.hand.tap('aim'); r.run(.3);
  f.scathe('edge', f.hp * 2, { x: 1, y: 0, z: 0 }, 0, 'down');
  expect([f.alive, f.drawn, f.fp, f.sights]).toEqual([false, 'melee', 0, 0]);
  expect(r.of('fire')).toHaveLength(0);
});
