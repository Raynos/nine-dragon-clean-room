// Bo's lamp: one window far off over the roofs that comes on when Fei's thumb moves. Nobody says a word about it.
import * as THREE from 'three/webgpu';
import type { Game } from '../../../pages/one/types';
import { painted } from '../../look/terrace/furnish';

/** Where it is, and how big (m): over Tao's shoulder in the picture of his line, which is the next one after her phone */
export const WINDOW = { at: [-36.4, 10.1, 100], wide: 1.5, high: 1.9, bar: 0.12 } as const;
export function farLamp(game: Game): { on(): void; stop(): void } | null {
  if (!painted()) return null; const [x, y, z] = WINDOW.at, light = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(0xffb45a).multiplyScalar(2.2), fog: false }), m = new THREE.Group(), { wide, high, bar } = WINDOW, pane = new THREE.PlaneGeometry((wide - bar) / 2, (high - bar) / 2);
  for (const u of [-1, 1]) for (const v of [-1, 1]) { const one = new THREE.Mesh(pane, light); one.position.set((u * (wide + bar)) / 4, (v * (high + bar)) / 4, 0); one.frustumCulled = false; m.add(one); }
  // (drawn from the start, too small to be seen: made when it comes on, it came too late)
  m.position.set(x, y, z); m.lookAt(0, 1.5, 18); m.scale.setScalar(0.0001); game.scene.add(m);
  return { on() { m.scale.setScalar(1); }, stop() { game.scene.remove(m); pane.dispose(); light.dispose(); } };
}

/** What is seen over his shoulder at the red door, by angles from there: degrees to the right of Bo's window, and up. Two rows of roofs before the house his window is in, each darker than the one behind it */
type Flat = readonly [from: number, to: number, low: number, high: number];
const HOUSE: readonly Flat[] = [[-2.6, 2.9, -8, 8.1], [-2.9, 3.2, 7.9, 8.25], [0.9, 2.2, 8.2, 9.3], [-1.6, -1.52, 8.2, 11.2], [-2, -1.1, 10.4, 10.48], [-1.9, -1.2, 10.9, 10.98]];
const FAR: readonly Flat[] = [[-30, -17, -8, 5.1], [-17, -11.5, -8, 3.3], [-11.5, -5.2, -8, 4.4], [-5.2, -2.2, -8, 2.7], [2.2, 6.4, -8, 3.6], [6.4, 9.8, -8, 5.6], [9.8, 14, -8, 2.9], [14, 21, -8, 4.7], [21, 32, -8, 3.5], [-9.6, -8, 4.4, 5.3], [7, 7.08, 5.6, 7.6], [6.7, 7.4, 7, 7.07], [15.5, 17, 4.7, 5.5], [10.6, 11.4, 2.9, 3.5]];
const NEAR: readonly Flat[] = [[-30, -13, -8, 2.2], [-13, -6.4, -8, 0.9], [-6.4, 1.1, -8, 1.5], [1.1, 7.6, -8, 0.6], [7.6, 16, -8, 1.9], [16, 32, -8, 1.1], [-6.6, 1.3, 1.45, 1.75], [7.4, 16.2, 1.85, 2.15], /* a water tank on its legs, an aerial, a stair hut */ [-5, -2.6, 2.5, 4.1], [-4.8, -4.62, 1.5, 2.6], [-3, -2.82, 1.5, 2.6], [-5.15, -2.45, 4.05, 4.25], [3.1, 3.2, 0.6, 4.3], [2.5, 3.8, 3.8, 3.88], [2.7, 3.6, 3.4, 3.48], [9.6, 12, 1.9, 3.4], [9.4, 12.2, 3.35, 3.55], [-10.5, -10.4, 0.9, 3.2]];
/** the small lights far off: warm ones and one of the cold kind. All weaker and smaller than Bo's, which is the one that counts */
const LIGHTS: readonly (readonly [at: number, up: number, much: number, cold?: 1])[] = [[-9.3, 3.4, 0.55], [-6.1, 3.3, 0.42], [-10.6, 2.1, 0.34, 1], [7.6, 4.3, 0.42, 1], [8.7, 2.9, 0.3], [4.1, 2.2, 0.24], [-14.6, 2.4, 0.4], [17.8, 3.3, 0.4], [-1.9, 2.6, 0.12], [1.7, 5.4, 0.1]];
export const SHADES = { house: [0.018, 0.026, 0.055], far: [0.012, 0.017, 0.036], near: [0.005, 0.007, 0.015] } as const;
export function farRoofs(): THREE.Mesh {
  const pos: number[] = [], col: number[] = [], eye = { x: 0, y: 1.5, z: 18 }, [wx, , wz] = WINDOW.at, to = Math.atan2(wx - eye.x, wz - eye.z), rad = Math.PI / 180;
  const flat = ([a, b, low, high]: Flat, far: number, c: readonly number[]): void => { const p = (at: number, up: number): number[] => { const w = to - at * rad; return [eye.x + Math.sin(w) * far, eye.y + Math.tan(up * rad) * far, eye.z + Math.cos(w) * far]; }; const q = [p(a, low), p(b, low), p(b, high), p(a, high)]; for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...q[i]!); col.push(...c); } };
  // (a storey's edge now and then: a house, and no card)
  for (const f of HOUSE) flat(f, 96, SHADES.house); for (let up = -2; up < 8; up += 1.9) flat([-2.7, 3, up, up + 0.12], 95.5, SHADES.far);
  for (const f of FAR) flat(f, 78, SHADES.far); for (const f of NEAR) flat(f, 52, SHADES.near);
  for (const [at, up, much, cold] of LIGHTS) flat([at - 0.16, at + 0.16, up, up + 0.42], Math.abs(at) < 2.5 ? 95 : 77, cold ? [0.5 * much, 0.85 * much, much] : [much, 0.55 * much, 0.2 * much]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicNodeMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })); m.name = 'far roofs'; m.frustumCulled = false; return m;
}
