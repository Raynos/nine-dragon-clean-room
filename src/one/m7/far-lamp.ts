// Bo's lamp: one window far off over the roofs that comes on when Fei's thumb moves. Nobody says a word about it.
import * as THREE from 'three/webgpu';
import type { Game } from '../../../pages/one/types';
import { painted } from '../../look/terrace/furnish';
import { FRAMED } from './where';

/** Where it is, and how big (m): over Tao's shoulder in the picture of his line, which is the next one after her phone */
export const WINDOW = { at: [-36.4, 10.1, 100], wide: 1.5, high: 1.9, bar: 0.12 } as const;
export function farLamp(game: Game): { on(): void; stop(): void } | null {
  if (!painted()) return null; const [x, y, z] = WINDOW.at, light = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(0xffb45a).multiplyScalar(2.2), fog: false }), m = new THREE.Group(), { wide, high, bar } = WINDOW, pane = new THREE.PlaneGeometry((wide - bar) / 2, (high - bar) / 2);
  for (const u of [-1, 1]) for (const v of [-1, 1]) { const one = new THREE.Mesh(pane, light); one.position.set((u * (wide + bar)) / 4, (v * (high + bar)) / 4, 0); one.frustumCulled = false; m.add(one); }
  // (drawn from the start, too small to be seen: made when it comes on, it came too late)
  game.scene.add(m); m.position.set(x, y, z); { const eye = FRAMED.to(0, 1.5, 18); m.lookAt(eye.x, eye.y, eye.z); } m.scale.setScalar(0.0001);
  return { on() { m.scale.setScalar(1); }, stop() { game.scene.remove(m); pane.dispose(); light.dispose(); } };
}
