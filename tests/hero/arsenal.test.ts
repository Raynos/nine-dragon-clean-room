import { expect, it } from 'vitest';
import { Group, Matrix4, Mesh, Vector3 } from 'three/webgpu';
import { SpringCamera } from '../../src/actors/camera';
import { WEAPONS } from '../../src/combat/data';
import { Ordnance } from '../../src/combat/ordnance';
import { create } from '../../src/hero/hero';
import { COURIER } from '../../src/hero/params';
import type { HeroState } from '../../src/hero/state';
import { LongGun } from '../../src/hero/weapons/guns';
import { GUANDAO_TIP } from '../../src/hero/weapons/polearm';
import { Rack, drawnBlade } from '../../src/hero/weapons/rack';
import { crossbow } from '../../src/look/props';
import { ring } from '../combat/ring';

const dt = 1 / 60;
const state = (armed = true): HeroState => ({
  pos: { x: -31, y: 250, z: 41 },
  facing: 1.2,
  vel: { x: 0, y: 0, z: 0 },
  grounded: true,
  mode: 'move',
  armed,
});

for (const tier of ['heroPhone', 'hero'] as const) {
  it(tier + ' seats both palms on the Guandao through each strike and returns it to the back', async () => {
    const { fighter: f } = await ring({ level: 6, stackKit: true });
    f.melee = 'guandao';
    f.ranged = 'firework';
    const h = create(COURIER, 1, tier),
      rack = new Rack(h),
      sword = h.sword!;
    const draw = (st = state(), staged = false) => {
      rack.pose(dt, f, st, staged);
      h.update(dt, st);
      rack.drawOn(f, st, staged);
      h.group.updateMatrixWorld(true);
    };
    draw(state(false));
    const blade = drawnBlade(sword),
      back = h.group.getObjectByName('firework')!;
    expect(sword.visible).toBe(false);
    expect(blade.visible).toBe(true);
    expect(back.visible).toBe(true);
    const cap = blade.localToWorld(new Vector3(0, -0.673, 0));
    const point = blade.localToWorld(new Vector3(0, GUANDAO_TIP, 0.072));
    expect(cap.y).toBeGreaterThan(250);
    expect(point.y - cap.y).toBeGreaterThan(1.8);
    const ready = state();
    ready.hookTarget = { x: 8, y: 2, z: 9 };
    for (let i = 0; i < 16; i++) draw(ready);
    expect(ready.pole?.weight).toBe(1);
    const w = WEAPONS.guandao;
    for (const m of [...w.lights, w.heavy]) {
      let worst = 0;
      for (let t = 0; t < m.end; t += dt) {
        f.act = { move: m, weapon: 'guandao', t, late: 0, yaw: 1.2, lunge: 0, hit: new Set(), arc: m.arc };
        draw();
        const a = blade.worldToLocal(h.sockets.gripR.getWorldPosition(new Vector3()));
        const b = blade.worldToLocal(h.sockets.gripL.getWorldPosition(new Vector3()));
        expect(a.length()).toBeLessThan(0.0001);
        worst = Math.max(worst, Math.hypot(b.x, b.z));
        expect(b.y).toBeLessThan(-0.2);
      }
      expect(worst, m.id).toBeLessThan(0.045);
    }
    f.act = null;
    const talk = state(false);
    draw(talk, true);
    expect(h.anim.swordInHand).toBe(false);
    expect((h as unknown as { st: HeroState }).st.pole).toBeUndefined();
    expect(blade.visible || back.visible).toBe(false);
    expect(drawnBlade(sword)).toBe(sword);
    f.melee = 'jian';
    f.ranged = 'crossbow';
    draw(ready);
    expect(ready.pole).toBeUndefined();
    expect(sword.visible).toBe(true);
    expect(back.visible || blade.visible).toBe(false);
  });
}

it('removes first person arms during dialogue and restores the selected weapon afterwards', async () => {
  const { fight, fighter: f } = await ring({ level: 6, stackKit: true });
  const arms = new Group(), bow = new Mesh(), o = new Ordnance(arms, bow), cam = new SpringCamera(fight.phys);
  arms.add(bow);
  f.drawn = 'ranged';
  f.fp = f.sights = 1;
  for (const weapon of ['crossbow', 'firework', 'rail-rifle'] as const) {
    f.ranged = weapon;
    for (const game of [true, false, false, true]) {
      o.draw(dt, f, cam, [], game);
      expect(arms.visible).toBe(game);
      expect(bow.visible).toBe(weapon === 'crossbow');
      expect(f.fp).toBe(1);
    }
  }
});

it('fits all three bow mechanisms and both hands in a single first-person mesh', () => {
  for (const type of ['tram', 'arc', 'company'] as const) {
    const bow = crossbow({ type });
    expect(bow.children).toHaveLength(0);
    const g = bow.geometry;
    expect(g.getIndex()!.count / 3).toBeLessThan(6000);
    expect(g.getAttribute('position').array.every(Number.isFinite)).toBe(true);
    g.computeBoundingBox();
    expect(g.boundingBox!.min.x).toBeLessThan(-.26);
    expect(g.boundingBox!.max.x).toBeGreaterThan(.26);
    g.dispose();
  }
});

it('returns the bow to the sight line after firing and rolling it to reload', async () => {
  const { fight, fighter: f } = await ring({ level: 6, stackKit: true });
  const arms = new Group(), bow = crossbow(), o = new Ordnance(arms, bow), cam = new SpringCamera(fight.phys);
  arms.add(bow);
  f.drawn = 'ranged';
  f.ranged = 'crossbow';
  f.sights = f.fp = 1;
  const draw = () => o.draw(dt, f, cam, []);
  draw();
  const raised = arms.position.clone(), pitch = bow.rotation.x;
  o.record({ type: 'fire', weapon: 'crossbow', charged: true, from: cam.eye, to: new Vector3(1, 2, 3) });
  draw();
  expect(bow.rotation.x).toBeGreaterThan(pitch);
  f.reloading = WEAPONS.crossbow.reload / 2;
  draw();
  expect(bow.rotation.z).toBeLessThan(-.4);
  f.reloading = 0;
  for (let i = 0; i < 60; ++i) draw();
  expect(bow.rotation.x).toBeCloseTo(pitch, 5);
  expect(bow.rotation.z).toBeCloseTo(0);
  expect(arms.position.distanceTo(raised)).toBeLessThan(.00001);
  bow.geometry.dispose();
});

it('keeps the two sights on the optical axis through a tilted camera and rolls the support hand on a reload', async () => {
  const { fight, fighter: f } = await ring({ level: 6, stackKit: true });
  const crossbow = new Mesh(),
    arms = new Group(),
    o = new Ordnance(arms, crossbow),
    cam = new SpringCamera(fight.phys);
  Object.assign(cam.eye, { x: -120, y: 177, z: 44 });
  cam.yaw = 2;
  cam.pitch = -0.26;
  o.draw(dt, f, cam, []);
  expect(o.light.visible).toBe(false);
  for (const id of ['firework', 'rail-rifle'] as const) {
    f.ranged = id;
    f.fp = f.sights = f.charge = 1;
    f.reloading = 0;
    o.draw(dt, f, cam, []);
    const gun = arms.getObjectByName(id) as LongGun;
    const sight = gun.localToWorld(new Vector3(0, id === 'firework' ? 0.128 : 0.104, -0.051));
    const axis = sight.sub(cam.eye).applyQuaternion(arms.quaternion.clone().invert());
    expect(Math.hypot(axis.x, axis.y)).toBeLessThan(0.001);
    expect(axis.z).toBeLessThan(-0.4);
    expect(crossbow.visible).toBe(false);
    expect(gun.lamp.visible).toBe(true);
    const grip = gun.support!.position.clone();
    f.reloading = WEAPONS[id].reload / 2;
    f.charge = f.sights = 0;
    o.draw(dt, f, cam, []);
    expect(gun.support!.position.z - grip.z).toBeGreaterThan(0.18);
    expect(gun.lamp.visible).toBe(false);
    expect(gun.support!.getWorldPosition(new Vector3()).y).toBeLessThan(cam.eye.y);
  }
  o.dress({ coat: 0x555555 });
  expect(arms.children.length).toBe(0);
  f.ranged = 'crossbow';
  o.draw(dt, f, cam, []);
  expect(crossbow.visible).toBe(true);
});

it('a rail trace stops at the simulated contact and a chrysanthemum clears the shared light pool', async () => {
  const { fight, fighter: f } = await ring({ level: 6, stackKit: true });
  const o = new Ordnance(new Group(), new Mesh()),
    cam = new SpringCamera(fight.phys);
  const to = new Vector3(1, 3, -8);
  o.record({ type: 'fire', weapon: 'rail-rifle', charged: true, from: cam.eye, to });
  for (let i = 0; i < 7; i++) o.draw(dt, f, cam, []);
  const beam = new Matrix4();
  // The ion ring and muzzle share this draw. Check the span from bore to
  // impact independently of which spark happened to be submitted first.
  const from = new Vector3().copy(cam.eye);
  let traces = 0;
  for (let i = 0; i < o.light.count; i++) {
    o.light.getMatrixAt(i, beam);
    // Skip the short curling filaments surrounding the core.
    if (new Vector3().setFromMatrixColumn(beam, 2).length() < from.distanceTo(to) * 0.5) continue;
    expect(new Vector3(0, 0, -0.5).applyMatrix4(beam).distanceTo(from)).toBeLessThan(0.0001);
    expect(new Vector3(0, 0, 0.5).applyMatrix4(beam).distanceTo(to)).toBeLessThan(0.0001);
    traces++;
  }
  expect(traces).toBeGreaterThan(0);
  o.record({ type: 'blast', weapon: 'firework', at: to, radius: 3.6, charged: true });
  for (let i = 0; i < 3; i++) o.draw(dt, f, cam, []);
  expect(o.light.visible).toBe(true);
  expect(o.light.count).toBeGreaterThan(100);
  expect(o.light.count).toBeLessThanOrEqual(o.light.instanceMatrix.count);
  for (let i = 0; i < 45; i++) o.draw(dt, f, cam, []);
  expect(o.light.count).toBe(0);
  expect(o.light.visible).toBe(false);
});
