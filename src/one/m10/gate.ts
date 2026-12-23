// The gate yard of the tenth mission: wet iron plates between two brick walls, rails down the middle, the wall that keeps the flood out, and in it a doorway as
// wide as a street with the dark behind. A place of its own till The Foundry (D11) has it.
//
// Metres, y up. The gate stands on z 0; he comes from +z and looks to -z. Behind the line a tunnel, 10 m, and a steel door with its bolts on this side.
import * as THREE from 'three/webgpu';
import type { BuildPlace, Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { bakeNoise } from '../../look/noise';
import { steamMesh, type Steam } from '../../look/parts/steam';
import { dice } from '../../look/stand/street';
import { Set4 } from '../../look/hall/build';
import { P, type Paint } from '../../look/hall/paints';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), mark = (x: number, z: number, facing = Math.PI): Mark => ({ at: V(x, 0, z), facing });
/** half its width, how far out it goes, how deep the tunnel is; the leaf: half its width, its height, how thick. Where she stands on the rails, and where she makes room for a pump: it goes by on her left */
export const YARD = {
  hx: 8, out: 24, deep: 10, high: 7, leaf: { hx: 7, high: 5, thick: 0.7 }, at: V(0, 0, 2.3), aside: V(-2.9, 0, 2.6), him: V(0, 0, 9),
  /** a pump on its rollers: half its width and length, and how high */ pump: { hx: 1.3, hz: 3.5, high: 3.2 },
  /** Sung's third roller: a drum on its side by the right wall */ drum: { x: 3.1, z: 5.6, hx: 1.5, r: 0.95 },
  /** the casting pit, inside its rim */ pit: { x0: -7.3, x1: -3.9, z0: 7, z1: 12 },
} as const;
export const LEAF = 'the leaf of the gate';

/** the lamp that falls off his belt at the end: brass, a little flame. It is in the yard, dark and unseen, from the first picture on; `burns` only turns it up */
export const HAND = 'the lamp off his belt';
export function burns(lamp: THREE.Object3D, on: boolean): void { for (const o of lamp.children) if (o instanceof THREE.PointLight) o.intensity = on ? 5 : 0; else o.visible = on; }
function handLamp(): THREE.Group { const g = new THREE.Group(), brass = new THREE.MeshStandardNodeMaterial({ color: 0x9a6a2c, roughness: 0.35, metalness: 0.9 }), l = new THREE.PointLight(0xffa04a, 0, 6, 1.7); for (const x of [-0.075, 0.075]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 18).rotateZ(Math.PI / 2), brass); c.position.x = x; g.add(c); } const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.14, 16).rotateZ(Math.PI / 2), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(2.4, 1.1, 0.3) })); l.castShadow = false; g.add(glass, l); g.name = HAND; burns(g, false); return g; }

export const gate: BuildPlace = async () => {
  const s = new Set4(), { shape } = s, r = dice(1011), { hx, out, deep, high, leaf, pit } = YARD, DAY = [1, 0.86, 0.68] as const, FIRE = [1, 0.42, 0.12] as const;
  const BRICK: Paint = { scan: 'paving-blocks', tint: [0.46, 0.3, 0.23], wet: 0.2, grime: 0.9 }, IRON: Paint = { ...P.iron, tint: [0.22, 0.22, 0.23] }, PLATE: Paint = { scan: 'metal-sheet', tint: [0.34, 0.33, 0.33], wet: 0.8, grime: 0.7 }, WALL: Paint = { scan: 'concrete-stained', tint: [0.5, 0.49, 0.46], wet: 0.35, grime: 0.9 }, DARK: Paint = { ...P.dark, tint: [0.1, 0.1, 0.11] }, YELLOW: Paint = { scan: 'metal-flaking', tint: [0.75, 0.5, 0.1], wet: 0.2, grime: 0.8 };
  // the floor, round the pit; two rails and the seams of the plates
  for (const [a, b, c, d] of [[-hx - 0.5, hx + 0.5, -deep - 0.5, pit.z0], [-hx - 0.5, hx + 0.5, pit.z1, out + 0.5], [-hx - 0.5, pit.x0, pit.z0, pit.z1], [pit.x1, hx + 0.5, pit.z0, pit.z1]]) s.floor(a, b, 0, c, d, PLATE, 0.5, { wet: true });
  for (const x of [-1, 1]) { shape.box([x - 0.05, 0, -deep], [x + 0.05, 0.035, out], { ...IRON, tint: [0.42, 0.42, 0.44], wet: 0.8 }, { bevel: 0.01 }); shape.box([x - 0.13, 0, -deep], [x + 0.13, 0.008, out], DARK); } for (let z = -8; z < out; z += 2.4) shape.box([-hx, 0, z - 0.012], [hx, 0.004, z + 0.012], DARK); for (const x of [-5.6, -3.2, 3.2, 5.6]) shape.box([x - 0.012, 0, -deep], [x + 0.012, 0.004, out], DARK);
  // the pit: four walls down to what glows at its foot, and a rim one can be seen over
  { const f = -2.6, T = 0.3; s.floor(pit.x0, pit.x1, f, pit.z0, pit.z1, { scan: 'plain', tint: [1, 0.3, 0.05], glow: 0.4 }, 0.3); for (const [a, b, c, d] of [[pit.x0 - T, pit.x0, pit.z0 - T, pit.z1 + T], [pit.x1, pit.x1 + T, pit.z0 - T, pit.z1 + T], [pit.x0, pit.x1, pit.z0 - T, pit.z0], [pit.x0, pit.x1, pit.z1, pit.z1 + T]]) { s.box(a, b, f, -0.02, c, d, BRICK, { ghost: true }); s.box(a, b, 0, 0.34, c, d, YELLOW, { bevel: 0.03 }); } shape.lamp({ at: [(pit.x0 + pit.x1) / 2, -0.9, (pit.z0 + pit.z1) / 2], colour: FIRE, power: 70, reach: 9, kind: 'lamp' }); }
  // the two long walls: brick with iron ribs, a band of windows, and pipes along them
  for (const side of [-1, 1]) {
    const a = side * hx, b = side * (hx + 0.6); s.box(Math.min(a, b), Math.max(a, b), 0, high, 0, out + 0.6, BRICK); for (let z = 2.5; z < out; z += 4.3) shape.box([Math.min(a, a - side * 0.22), 0, z - 0.16], [Math.max(a, a - side * 0.22), high, z + 0.16], IRON);
    for (let z = 3.1; z < out - 3; z += 4.3) { shape.box([Math.min(a, a - side * 0.05), 4.3, z], [Math.max(a, a - side * 0.05), 5.9, z + 3.1], IRON); for (let i = 0; i < 6; i++) shape.box([Math.min(a - side * 0.05, a - side * 0.06), 4.36, z + 0.05 + i * 0.51], [Math.max(a - side * 0.05, a - side * 0.06), 5.84, z + 0.5 + i * 0.51], { scan: 'plain', tint: r() < 0.3 ? [0.9, 0.5, 0.2] : [0.16, 0.2, 0.22], glow: r() < 0.3 ? 0.18 : 0.02, wet: 0.8 }); }
    shape.tube([[a - side * 0.3, 3.5, 0.2], [a - side * 0.3, 3.5, out]], 0.12, { scan: 'metal-green', tint: [0.5, 0.6, 0.55], wet: 0.3, grime: 0.8 }, 10); shape.tube([[a - side * 0.16, 3.9, 0.2], [a - side * 0.16, 3.9, out]], 0.05, IRON, 8); shape.box([Math.min(b, a - side * 0.12), high, 0], [Math.max(b, a - side * 0.12), high + 0.25, out + 0.6], WALL, { bevel: 0.04 });
    // (the winches the ropes of the pumps go to, against the wall)
    for (const z of [15.5, 19.5]) { const x = side * (hx - 0.75); s.box(x - 0.5, x + 0.5, 0, 0.25, z - 0.7, z + 0.7, YELLOW); shape.tube([[x, 0.75, z - 0.5], [x, 0.75, z + 0.5]], 0.3, P.planks, 14, true); for (const k of [-0.55, 0.55]) shape.tube([[x, 0.75, z + k - 0.04], [x, 0.75, z + k + 0.04]], 0.48, IRON, 16, true); s.box(x - 0.45, x + 0.45, 0.25, 1.2, z - 0.6, z + 0.6, IRON, { unseen: true, clear: true }); }
  }
  // the end he comes from: a low shed's front with an open door, and roofs behind
  s.box(-hx, -2.4, 0, high, out, out + 0.6, BRICK); s.box(2.4, hx, 0, high, out, out + 0.6, BRICK); s.box(-2.4, 2.4, 4.2, high, out, out + 0.6, WALL); s.box(-2.4, 2.4, 0, 4.2, out + 0.45, out + 0.6, DARK);
  // the flood wall, two men thick, with its gap; the posts the leaf runs in, and the housing over it where it hangs
  const top = 12.5, back = -1.6, { hx: w, high: h } = leaf; for (const side of [-1, 1]) { s.box(Math.min(side * w, side * 22), Math.max(side * w, side * 22), 0, top, back, 0, WALL); shape.box([Math.min(side * (w - 0.02), side * (w + 0.9)), 0, 0], [Math.max(side * (w - 0.02), side * (w + 0.9)), top - 1.2, 0.32], IRON, { bevel: 0.03 }); for (let y = 0.5; y < top - 1.5; y += 0.55) shape.tube([[side * (w + 0.68), y, 0.3], [side * (w + 0.68), y, 0.36]], 0.05, IRON, 8, true); for (let i = 0; i < 7; i++) if (i % 2 === 0) shape.box([Math.min(side * (w + 0.05), side * (w + 0.5)), i * 0.4, 0.32], [Math.max(side * (w + 0.05), side * (w + 0.5)), i * 0.4 + 0.4, 0.335], YELLOW); }
  s.box(-w, w, h + 0.15, top, back, -1.05, WALL, { ghost: true }); shape.box([-w, top - 1.5, back], [w, top, 0.6], WALL, { bevel: 0.05 }); shape.box([-w, h + 5.4, -0.2], [w, h + 5.75, 0.5], IRON); for (const x of [-4.5, 4.5]) { shape.tube([[x - 0.35, h + 6, 0.2], [x + 0.35, h + 6, 0.2]], 0.55, IRON, 20, true); shape.tube([[x, h + 5.2, 0.6], [x, h + 6, 0.75]], 0.03, IRON, 6); }
  s.box(-22, 22, top, top + 0.4, back - 0.3, 0.3, WALL, { ghost: true, bevel: 0.05 }); shape.box([-w, 0, -0.42], [w, 0.012, -0.3], YELLOW); shape.box([-w, 0, 0.3], [w, 0.012, 0.42], YELLOW);
  // the tunnel: no light of its own, but one lamp over the steel door at its end
  for (const side of [-1, 1]) s.box(Math.min(side * w, side * (w + 0.5)), Math.max(side * w, side * (w + 0.5)), 0, h + 0.6, -deep, back, DARK); s.box(-w, w, h + 0.15, h + 0.8, -deep, back, DARK); s.box(-w - 0.5, w + 0.5, 0, h + 0.8, -deep - 0.5, -deep, DARK); shape.box([-0.8, 0, -deep], [0.8, 2.3, -deep + 0.08], { ...P.iron, tint: [0.42, 0.44, 0.46], wet: 0.3 }, { bevel: 0.02 }); for (const y of [0.5, 1.2, 1.9]) shape.box([-0.95, y - 0.05, -deep + 0.08], [0.5, y + 0.05, -deep + 0.15], IRON, { bevel: 0.015 }); s.lamp([0, 2.75, -deep + 0.2], [0.8, 0.92, 1], 12, 7);
  // lamps along the walls, for a foundry works by day and night; and the clock over the gate that it shuts by
  /* (the ladle pits glow on the left, so that she stands in fire and he in daylight) */ for (const side of [-1, 1]) for (const z of [2.5, 11.1, 19.7]) if (side < 0 && z < 15) s.lamp([-hx + 1.6, 1.5, z + 1.6], [1, 0.46, 0.16], 90, 13); else s.lamp([side * (hx - 0.3), 3.1, z], [1, 0.74, 0.48], 26, 9); shape.tube([[0, h + 4, 0], [0, h + 4, 0.12]], 0.75, IRON, 28, true); shape.tube([[0, h + 4, 0.12], [0, h + 4, 0.14]], 0.66, { scan: 'plain', tint: [0.9, 0.88, 0.8], glow: 0.25 }, 28, true); shape.box([-0.025, h + 4, 0.14], [0.025, h + 4.55, 0.16], DARK); shape.box([-0.03, h + 4, 0.14], [0.03, h + 4.38, 0.17], DARK);
  // the foundry behind it all: roofs with a saw's edge, and chimneys
  for (let i = 0; i < 6; i++) { const z = 3 + i * 4; for (const side of [-1, 1]) { const x = side * (hx + 5); shape.box([x - 4.2, 0, z - 1.9], [x + 4.2, 8 + (i % 2), z + 1.9], BRICK); shape.box([x - 4.3, 8 + (i % 2), z - 2], [x + 4.3, 9.4 + (i % 2), z - 0.4], { scan: 'roof-tin', tint: [0.4, 0.38, 0.37], wet: 0.4, grime: 0.8 }); } } for (const [x, z, y] of [[-13, 9, 21], [14, 16, 24], [12, 5, 18]]) shape.tube([[x, 0, z], [x, y, z]], 0.9, BRICK, 16, true); shape.box([-9, 0, out + 6], [9, 10, out + 12], BRICK);
  const wisps: Steam[] = [[-5.6, -1.6, 9.5, 1.3], [5.8, 0, 17, 0.6], [-6.8, 0, 3.4, 0.5]].map(([x, y, z, w2]) => ({ at: [x, y, z], high: 4, wide: w2, thick: 0.45 })), steam = steamMesh(wisps, shape.lamps, bakeNoise());
  // the leaf itself hangs overhead: works.ts brings it down
  const door = new THREE.Group(), iron = new THREE.MeshStandardNodeMaterial({ color: 0x3d3f42, roughness: 0.62, metalness: 0.7 }), stripe = new THREE.MeshStandardNodeMaterial({ color: 0x9a6a14, roughness: 0.7, metalness: 0.2 }), put = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number): void => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; door.add(o); };
  put(new THREE.BoxGeometry(w * 2, h, leaf.thick * 0.6), iron, 0, h / 2, 0); for (let i = 0; i < 6; i++) put(new THREE.BoxGeometry(w * 2, 0.22, leaf.thick), iron, 0, 0.12 + i * ((h - 0.24) / 5), 0); for (let i = 0; i <= 7; i++) put(new THREE.BoxGeometry(0.2, h, leaf.thick * 0.9), iron, -w + 0.1 + i * ((w * 2 - 0.2) / 7), h / 2, 0); for (let i = 0; i < 14; i++) put(new THREE.BoxGeometry(0.5, 0.2, 0.02), stripe, -w + 0.5 + i, 0.12, leaf.thick / 2 + 0.01);
  door.name = LEAF; door.position.set(0, h + 0.1, -0.45);
  return {
    look: { shapes: { all: shape }, wet: s.wet }, ground: { solids: s.solids }, solids: s.light, lamps: shape.lamps, things: [door, steam.mesh, handLamp()], lights: { clock: 12.7, bearing: 150, open: 0.75, faces: 0.2 }, draw: (dt) => { steam.time.value += dt; },
    marks: { start: mark(0, 21.5), roller: mark(3.6, 8.4), before: mark(0, 5.2), fight: mark(YARD.him.x, YARD.him.z), pump: mark(3, 4), lip: mark(-2.1, 7.9, -Math.PI / 2), under: mark(0, 4.6), inside: mark(0, -5, 0) }, box: { min: V(-hx, -3, -deep), max: V(hx, 2, out) },
  };
};
