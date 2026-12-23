// The luggage boy himself: thirteen, thin, in a jacket somebody has grown out of, and a brown case in his right hand. While he waits it stands beside him, and he looks at
// whoever comes near.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { angDiff } from '../../core/rng';
import type { RivalLook } from '../../life/chase';
import { layLuggage, LUGGAGE } from '../../look/catalogue/luggage';
import { Standing } from '../../one/standing';
import { plain } from '../../zone/shops/stand';
import type { GangRole } from '../../hero/gang';
import { partsOf } from '../../yard/parts';

const BOY: GangRole = { seed: 5311, params: { height: 1.45, build: -0.75, muscle: -0.3, sex: 0, age: 13, skin: 0.42, headScale: 1.12 }, outfit: plain([0.05, 0.1, 0.2], { trousers: [0.075, 0.065, 0.05], hair: { col: [0.02, 0.017, 0.015], style: 'short' } }) };
/** m: further off nobody sees him; and from so near he looks at whoever comes; rad/s that he turns */
const FAR = 90, NEAR = 7, TURN = 9;
export async function boyLook(him: () => Vec): Promise<RivalLook> {
  const group = new THREE.Group(), s = new Standing(group, BOY, { x: 0, z: 0, facing: 0 }, { parts: await partsOf(BOY), holds: true }), { mesh } = await layLuggage([{ name: 'suitcase', at: [0, 0, 0], paint: LUGGAGE.suitcase.paints[0]!, dirt: 0.5 }]), [wide, high, deep] = LUGGAGE.suitcase.size, UP = new THREE.Vector3();
  // (it lies flat in the list of things: here it stands on its long edge, the handle up, and its length goes the way he goes)
  const held = new THREE.Group(), stood = new THREE.Group(); stood.rotation.set(-Math.PI / 2, 0, 0); stood.position.set(0, deep / 2, high / 2); stood.add(mesh); const turned = new THREE.Group(); turned.rotation.y = Math.PI / 2; turned.add(stood); held.add(turned); group.add(held); group.name = 'the luggage boy'; void wide;
  let facing: number | null = null; const hand = s.body.sockets.gripR;
  s.looks = () => { const p = him(); return Math.hypot(p.x - s.pos.x, p.z - s.pos.z) < NEAR ? p : null; };
  return {
    group,
    put(at, way, speed, dt, runs) {
      const p = him(); group.visible = Math.hypot(p.x - at.x, p.z - at.z) < FAR; if (!group.visible) { facing = way; return; }
      const off = angDiff((facing ??= way), way); facing += Math.sign(off) * Math.min(Math.abs(off), TURN * dt); Object.assign(s.pos, at); s.facing = facing; s.st.vel = runs ? { x: Math.sin(way) * speed, y: 0, z: Math.cos(way) * speed } : { x: 0, y: 0, z: 0 }; s.draw(dt);
      if (runs) { hand.updateWorldMatrix(true, false); hand.getWorldPosition(UP); held.position.set(UP.x, UP.y - deep - 0.03, UP.z); } else held.position.set(at.x - Math.cos(facing) * 0.42, at.y, at.z + Math.sin(facing) * 0.42);
      held.rotation.y = facing;
    },
    stop() { s.stop(); group.removeFromParent(); mesh.geometry.dispose(); },
  };
}
