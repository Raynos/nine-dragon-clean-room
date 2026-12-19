// A car of the city's train, as it is seen: cinnabar sides to the waist, open above them between gold posts, under a
// cream roof; below the floor it hangs down over the beam on both sides. What is solid of it is core/rides.ts's (course/cars.ts).
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TRAM } from '../course/cars';

type RGB = readonly [number, number, number];
const RED: RGB = [0.5, 0.035, 0.022], GOLD: RGB = [0.72, 0.42, 0.09], CREAM: RGB = [0.72, 0.66, 0.52], DARK: RGB = [0.035, 0.04, 0.045], WOOD: RGB = [0.24, 0.13, 0.06], LAMP: RGB = [1, 0.86, 0.6];
const { hx: X, hz: Z } = TRAM;
/** waist, the roof's underside, half a door */
const WAIST = 1.1, TOP = 2.75, DOOR = 1;

function box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, col: RGB): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), n = g.getAttribute('position').count;
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => col[i % 3]), 3));
  return g;
}
const both = (f: (s: 1 | -1) => THREE.BufferGeometry[]): THREE.BufferGeometry[] => [...f(1), ...f(-1)];
/** a box on one side of the car, from `a` in to `b` out */
const side = (s: 1 | -1, a: number, b: number, y0: number, y1: number, z0: number, z1: number, col: RGB): THREE.BufferGeometry => box(Math.min(s * a, s * b), Math.max(s * a, s * b), y0, y1, z0, z1, col);

/** what stands on one side of the floor: by itself, because the eye may be outside of it */
function wall(s: 1 | -1): THREE.BufferGeometry {
  return mergeGeometries([1, -1].flatMap((e) => {
    const a = Math.min(e * DOOR, e * Z), b = Math.max(e * DOOR, e * Z);
    return [
      side(s, X - 0.1, X, 0, WAIST, a, b, RED), side(s, X - 0.12, X + 0.03, WAIST - 0.05, WAIST + 0.03, a, b, GOLD), side(s, X, X + 0.02, 0.36, 0.46, a, b, CREAM),
      ...[DOOR + 0.05, (DOOR + Z) / 2, Z - 0.06].map((z) => side(s, X - 0.1, X, WAIST, TOP, e * z - 0.05, e * z + 0.05, GOLD)),
      // a bench along the side
      side(s, X - 0.5, X - 0.1, 0.42, 0.48, e > 0 ? DOOR + 0.3 : -Z + 0.2, e > 0 ? Z - 0.2 : -DOOR - 0.3, WOOD),
    ];
  }))!;
}
function body(): THREE.BufferGeometry {
  const parts = [
    // the floor lies just over the beam's top, which is as high as the platforms
    box(-X, X, 0.004, 0.03, -Z, Z, WOOD), box(-X, -0.66, -0.22, 0.004, -Z, Z, DARK), box(0.66, X, -0.22, 0.004, -Z, Z, DARK),
    ...both((s) => [
      side(s, 0.66, 1.25, -1.15, -0.22, -Z + 0.5, Z - 0.5, DARK), side(s, 1.25, 1.28, -0.75, -0.6, -Z + 0.5, Z - 0.5, GOLD),
    ]),
    ...[1, -1].flatMap((e) => [
      box(-X, X, 0, WAIST, Math.min(e * (Z - 0.1), e * Z), Math.max(e * (Z - 0.1), e * Z), RED), box(-X, X, WAIST - 0.05, WAIST + 0.03, Math.min(e * (Z - 0.12), e * (Z + 0.03)), Math.max(e * (Z - 0.12), e * (Z + 0.03)), GOLD),
      ...[-0.95, 0.95].map((x) => box(x - 0.13, x + 0.13, 0.55, 0.81, Math.min(e * Z, e * (Z + 0.04)), Math.max(e * Z, e * (Z + 0.04)), LAMP)),
    ]),
  ];
  return mergeGeometries(parts)!;
}
/** the roof by itself: whoever rides has the eye over their shoulder, and it would be all they saw */
function roof(): THREE.BufferGeometry {
  return mergeGeometries([
    box(-X - 0.12, X + 0.12, TOP, TOP + 0.1, -Z - 0.05, Z + 0.05, CREAM), box(-X + 0.25, X - 0.25, TOP + 0.1, TOP + 0.3, -Z + 0.2, Z - 0.2, CREAM),
    ...both((s) => [side(s, X + 0.12, X + 0.15, TOP - 0.14, TOP + 0.12, -Z - 0.05, Z + 0.05, RED)]), box(-0.4, 0.4, TOP + 0.3, TOP + 0.5, -1.2, 1.2, DARK),
  ])!;
}
/** a door's leaf, about its own middle (course/cars.ts) */
function leaf(): THREE.BufferGeometry { return mergeGeometries([box(-0.04, 0.04, -WAIST / 2, WAIST / 2, -DOOR, DOOR, RED), box(-0.07, 0.07, WAIST / 2 - 0.05, WAIST / 2 + 0.03, -DOOR, DOOR, GOLD)])!; }

let made: { body: THREE.BufferGeometry; walls: THREE.BufferGeometry[]; roof: THREE.BufferGeometry; leaf: THREE.BufferGeometry; skin: THREE.Material } | null = null;
export interface TrainCar { group: THREE.Group; roof: THREE.Mesh; /** the left one, then the right */ walls: THREE.Mesh[]; doors: THREE.Mesh[] }
export function trainCar(): TrainCar {
  const { body: b, walls, roof: r, leaf: l, skin } = (made ??= { body: body(), walls: [wall(1), wall(-1)], roof: roof(), leaf: leaf(), skin: new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.05 }) });
  const group = new THREE.Group(), mesh = (g: THREE.BufferGeometry): THREE.Mesh => { const m = new THREE.Mesh(g, skin); m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  mesh(b);
  return { group, roof: mesh(r), walls: walls.map(mesh), doors: TRAM.doors.map((d) => { const m = mesh(l); m.position.set(d.x, d.y, d.z); return m; }) };
}
