import { Box3, Color } from 'three/webgpu';
import { expect, it } from 'vitest';
import { FoeBody, type Shown } from '../../src/combat/bodies';
import { GANG, type GangKind } from '../../src/hero/gang';
import { create } from '../../src/hero/hero';
import { ring } from './ring';

function actor(kind: GangKind, tier: 'npc' | 'npcPhone') {
  const role = GANG[kind][0];
  const h = create(role.params, role.seed, tier, { outfit: role.outfit, oneBody: true });
  return new FoeBody(kind, h, h.rig.m.H);
}

it.each(['npc', 'npcPhone'] as const)('a parried Red Mask breaks off his own face, then settles on the floor (%s)', async tier => {
  const r = await ring({ level: 5 });
  const [f] = r.face(['red_mask'], 2.2);
  const b = actor('red_mask', tier), mask = b.mask!, shell = b.hero.mask!;
  const hero = r.hero.pos, eye = { ...hero, y: hero.y + 1.65 };
  const view: Shown = { hero, eye, flash: 0, flashColor: new Color(), flashStrength: 0, frame: 0, seen: true, now: 0 };
  const frame = () => { view.frame++; view.now += 1 / 60; b.show(f, 1 / 60, view); };
  const range = shell.geometry.drawRange;
  b.give(f);
  for (let i = 0; i < 5; i++) frame();
  expect(mask.group.visible).toBe(false);
  expect(range.count).toBe(Infinity);
  expect(shell.start).toBeGreaterThan(0);
  expect(shell.start).toBeLessThan(shell.geometry.index!.count);
  f.maskCracked = true;
  frame();
  expect(mask.group.visible).toBe(true);
  expect(range.count).toBe(shell.start);
  const pieces = mask.group.children;
  expect(pieces).toHaveLength(6);
  const start = pieces.map(p => p.position.clone());
  // The scoring on the lacquer follows a moving head until the pieces tear loose.
  f.pos.x += .3;
  frame();
  mask.tick(.11);
  pieces.forEach((p, i) => expect(p.position.x - start[i].x).toBeCloseTo(.3, 1));
  mask.tick(.19);
  expect(pieces[0].position.distanceTo(pieces[1].position)).toBeGreaterThan(.19);
  mask.tick(2.5);
  const landed = pieces.map(p => p.position.clone());
  f.pos.z += 1.2;
  frame();
  mask.tick(.17);
  pieces.forEach((p, i) => {
    expect(p.position.equals(landed[i])).toBe(true);
    const bottom = new Box3().setFromObject(p, true).min.y;
    expect(bottom).toBeCloseTo(f.pos.y, 2);
  });

  // Reloading after the break must neither replay it nor keep the shards.
  b.free();
  b.give(f);
  for (let i = 0; i < 4; i++) frame();
  expect(mask.group.visible).toBe(false);
  expect(range.count).toBe(shell.start);
  b.free();
  f.maskCracked = false;
  b.give(f);
  frame();
  expect(mask.group.visible).toBe(false);
  expect(range.count).toBe(Infinity);
});

it('other painted fighters keep their masks without a fragment pool', () => {
  const b = actor('painted_knife', 'npcPhone');
  expect(b.hero.mask).toBeTruthy();
  expect(b.mask).toBeNull();
});
