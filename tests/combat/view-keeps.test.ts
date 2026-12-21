// An evening of foes: the renderer keeps whatever it once drew, so the fight's picture must lend its parts again.
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import * as THREE from 'three/webgpu';
import { SpringCamera } from '../../src/actors/camera';
import { FightView } from '../../src/combat/view';
import { Devices } from '../../src/combat/devices';
import type { KindId } from '../../src/foes/data';
import { ring } from './ring';

// (the "!" is painted on a canvas, and there is none here)
beforeAll(() => {
  const pen = new Proxy({}, { get: () => () => undefined, set: () => true });
  vi.stubGlobal('innerHeight', 874);
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen, width: 0, height: 0 }) });
});
afterAll(() => { vi.unstubAllGlobals(); });

it('reuses the drone, marked grenade and trolley on a second visit and parks all three on leaving', async () => {
  const r = await ring({ level: 5 }), scene = new THREE.Scene(), devices = new Devices(scene);
  const first = new Set<THREE.Object3D>();
  for (let wave = 0; wave < 2; wave++) {
    const drone = r.fight.spawn('lookout', 5, { x: 2, y: 50, z: -4 }, { variant: 'drone' });
    const porter = r.fight.spawn('cleaver_boy', 2, { x: 0, y: 50, z: -6 }, { variant: 'night_porter' });
    const gun = r.fight.spawn('visor_gunner', 5, { x: 2, y: 50, z: -6 }, { variant: 'grenadier' });
    porter.begin(porter.kind.attacks.find((a) => a.phantom)!, r.fight.time + 1);
    gun.begin(gun.kind.attacks[0], r.fight.time + 1);
    const ts = [porter.act!.tell, gun.act!.tell];
    for (const t of ts) t.locked = true;
    devices.draw([drone], ts, r.fight.time + 0.8);
    expect(scene.children.filter((m) => m.visible).map((m) => m.name).sort()).toEqual(['drone', 'fuse', 'trolley']);
    for (const m of scene.children) first.add(m);
    expect(first.size).toBe(3);
    devices.draw([drone], ts, r.fight.time + 1.28);
    expect(scene.getObjectByName('trolley')!.position.z).toBeCloseTo(-0.12, 1);
    devices.draw([], [], r.fight.time + 4);
    expect(scene.children.some((m) => m.visible)).toBe(false);
    for (const f of [drone, porter, gun]) r.fight.remove(f);
  }
});

it('wave after wave of the same foes is drawn with the same bodies and marks', async () => {
  const r = await ring({ level: 3 }), scene = new THREE.Scene(), cam = new SpringCamera(r.fight.phys);
  const view = new FightView(scene, new THREE.PerspectiveCamera(), r.fight, { wet: [] });
  const drawn = new Set<THREE.Object3D>(), after: number[] = [], kinds: KindId[] = ['cleaver_boy', 'cleaver_boy', 'toll_shooter'];
  let marks = 0;
  for (let wave = 0; wave < 8; wave++) {
    r.face(kinds, 4);
    for (let i = 0; i < 300; i++) {
      r.tick();
      if (i % 3) continue;
      view.draw(0.05, cam);
      scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) { if (!drawn.has(o) && o.renderOrder >= 2 && o.renderOrder <= 5) marks++; drawn.add(o); } });
    }
    for (const f of [...r.fight.foes]) r.fight.remove(f);
    r.fighter.hp = r.fighter.maxHp;
    view.draw(0.05, cam);
    after.push(drawn.size);
  }
  expect(marks, 'there were blows to warn of').toBeGreaterThan(0);
  // (a blow not yet seen, or two at once for the first time, may still add a mark)
  expect(after[7] - after[3], after.join(' ')).toBeLessThan(12);
  console.info('kept', after.join(' '), 'marks', marks);
  expect(after[7], after.join(' ')).toBeLessThan(after[0] * 2);
});
