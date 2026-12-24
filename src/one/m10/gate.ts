// The gate of the tenth mission, in its own metres: how the yard before it is measured, what is behind it, and the lamp that comes rolling in under it. The yard is the Foundry's hall
// (src/districts/foundry/hall.ts, whose way of the pumps is x 0 here); the leaf and Sung's roller move there (runs.ts).
//
// Metres, y up. The gate stands on z 0; he comes from +z and looks to -z.
import * as THREE from 'three/webgpu';
import type { Game, Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { Set4 } from '../../look/hall/build';
import { P, type Paint } from '../../look/hall/paints';
import { cityOf } from './where';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), mark = (x: number, z: number, facing = Math.PI): Mark => ({ at: V(x, 0.03, z), facing });
/** half its width, how far out it goes, how deep the tunnel is; the leaf: half its width, its height, how thick. Where she stands on the rails, and where she makes room for a pump: it goes by on her left */
export const YARD = {
  hx: 8, out: 24, deep: 10, high: 7, leaf: { hx: 7, high: 5, thick: 0.7 }, at: V(0, 0, 2.3), aside: V(-2.9, 0, 2.6), him: V(0, 0, 9),
  /** a pump on its rollers: half its width and length, and how high */ pump: { hx: 1.3, hz: 3.5, high: 3.2 },
  /** Sung's third roller: a drum on its side by the right wall */ drum: { x: 3.1, z: 5.6, hx: 1.5, r: 0.95 },
  /** the casting pit, inside its rim */ pit: { x0: -7.3, x1: -3.9, z0: 7, z1: 12 },
} as const;
/** the lamp that falls off his belt at the end: brass, a little flame. It lies there dark and unseen until `burns` turns it up */
export const HAND = 'the lamp off his belt';
/** The light of it is the one lamp every place has, for the flash of his steel, set right before the picture is taken: another one would have every surface of the city made anew */
export function burns(game: Game, on: boolean): void {
  const lamp = game.scene.getObjectByName(HAND), city = cityOf(game); if (!lamp) return; for (const o of lamp.children) o.visible = on; undo.get(lamp)?.(); undo.delete(lamp); if (!on) return;
  const light = city.children.find((c): c is THREE.PointLight => (c as THREE.PointLight).isPointLight === true); if (!light) return; const was = city.onBeforeRender, reach = light.distance;
  city.onBeforeRender = (...a) => { was.apply(city, a); lamp.getWorldPosition(light.position); light.position.y += 0.12; light.distance = 7; light.intensity = 5; }; undo.set(lamp, () => { city.onBeforeRender = was; light.distance = reach; light.intensity = 0; });
}
const undo = new WeakMap<THREE.Object3D, () => void>();
export function handLamp(): THREE.Group { const g = new THREE.Group(), brass = new THREE.MeshStandardNodeMaterial({ color: 0x9a6a2c, roughness: 0.35, metalness: 0.9 }); for (const x of [-0.075, 0.075]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 18).rotateZ(Math.PI / 2), brass); c.position.x = x; g.add(c); } g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.14, 16).rotateZ(Math.PI / 2), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(2.4, 1.1, 0.3) }))); g.name = HAND; for (const o of g.children) o.visible = false; return g; }

/** The tunnel behind the leaf, 10 m to a steel door with its bolts on this side. No light of its own but one lamp over that door. The street behind the flood wall is the city's, and
 *  none of this is there as long as nobody plays (stories/city/the-gate.ts) */
export function tunnel(s: Set4): void {
  const { shape } = s, { deep, leaf: { hx: w, high: h } } = YARD, back = -0.62, DARK: Paint = { ...P.dark, tint: [0.1, 0.1, 0.11] }, IRON: Paint = { ...P.iron, tint: [0.22, 0.22, 0.23] };
  s.floor(-w - 0.5, w + 0.5, 0.01, -deep, back, { scan: 'metal-sheet', tint: [0.2, 0.2, 0.2], wet: 0.5, grime: 0.9 }, 0.3); for (const x of [-1.3, 1.3]) shape.box([x - 0.08, 0, -deep], [x + 0.08, 0.04, back], IRON);
  for (const side of [-1, 1]) s.box(Math.min(side * w, side * (w + 0.5)), Math.max(side * w, side * (w + 0.5)), 0, h + 0.6, -deep, back, DARK); s.box(-w, w, h + 0.15, h + 0.8, -deep, back, DARK); s.box(-w - 0.5, w + 0.5, 0, h + 0.8, -deep - 0.5, -deep, DARK); shape.box([-0.8, 0, -deep], [0.8, 2.3, -deep + 0.08], { ...P.iron, tint: [0.42, 0.44, 0.46], wet: 0.3 }, { bevel: 0.02 }); for (const y of [0.5, 1.2, 1.9]) shape.box([-0.95, y - 0.05, -deep + 0.08], [0.5, y + 0.05, -deep + 0.15], IRON, { bevel: 0.015 });
  s.lamp([0, 2.75, -deep + 0.2], [0.8, 0.92, 1], 12, 7);
}
export const MARKS: Readonly<Record<string, Mark>> = { start: mark(0, 21.5), roller: mark(3.6, 8.4), before: mark(0, 5.2), fight: mark(YARD.him.x, YARD.him.z), pump: mark(3, 4), lip: mark(-2.1, 7.9, -Math.PI / 2), under: mark(0, 4.6), inside: mark(0, -5, 0) };
