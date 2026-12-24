// What the fight over the hats (hats.ts) brings to Temple Street: two doors with a cut hat over each, the barber's beside the gold beater's and the stair's beside the coil maker's, and the
// helmet that lies in the road when it is over. In the hollow's metres (districts/temple-street/where.ts).
import * as THREE from 'three/webgpu';
import { HOUSES, toCity, TURN } from '../../districts/temple-street/where';
import { P, type Paint, type Shape } from '../../look/hall/paints';

const paint = (tint: [number, number, number], glow = 0): Paint => ({ scan: 'plain', tint, wet: 0, ...(glow ? { glow } : {}) }), RAD = Math.PI / 180;
/** s of both doors; they stand in the fronts of the first two houses, which look to the way (+q) */ export const DOORS = { barber: HOUSES[0].s + 1.25, stair: HOUSES[1].s - 1.45 } as const;
const FRONT = { barber: HOUSES[0].front, stair: HOUSES[1].front } as const;

/** a straw hat with a piece cut out of its brim, hung flat on a wall */
function cutHat(at: THREE.Vector3Tuple, turn: number): THREE.Mesh {
  const g = new THREE.ConeGeometry(0.36, 0.2, 40, 6, true, Math.PI - 0.24, Math.PI * 2 - 0.48), straw = [0x7c5a2c, 0x5f4320, 0x86653a], hue: number[] = [], c = new THREE.Color(), p = g.getAttribute('position');
  // (plaited in rings, and only a hand's width is cut out of it: a flat bright one was a piece of cake)
  for (let i = 0; i < p.count; i++) { c.setHex(straw[(Math.floor(i / 41) + (i % 2)) % 3]); hue.push(c.r, c.g, c.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(hue, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }));
  m.rotation.set(Math.PI / 2, 0, 0); m.rotation.reorder('YXZ'); m.rotation.y = turn; m.position.set(...at); m.castShadow = true; m.name = 'a cut hat'; return m;
}
/** a guard's helmet, with the same piece out of its edge */
function helmet(): THREE.Object3D {
  const steel = new THREE.MeshStandardMaterial({ color: 0x49545c, roughness: 0.55, metalness: 0.25, side: THREE.DoubleSide }), g = new THREE.Group();
  const cup = new THREE.Mesh(new THREE.SphereGeometry(0.165, 32, 14, 0.16, Math.PI * 2 - 0.32, 0, 1.6), steel), brim = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.235, 32, 1, 0.3, Math.PI * 2 - 0.6), steel);
  brim.rotation.x = -Math.PI / 2; brim.position.y = 0; for (const m of [cup, brim]) { m.castShadow = true; g.add(m); }
  g.rotation.set(1.15, 0.5, 0, 'YXZ'); g.visible = false; g.name = 'the cut helmet'; return g;
}

/** one door in its frame, a step and a small lamp: 0 is the middle of its sill, it looks along +z */
function door(s: Shape, leaf: Paint): void {
  s.box([-0.62, 0, -0.04], [-0.48, 2.2, 0.1], P.wood, { bevel: 0.01 }); s.box([0.48, 0, -0.04], [0.62, 2.2, 0.1], P.wood, { bevel: 0.01 }); s.box([-0.66, 2.14, -0.04], [0.66, 2.28, 0.12], P.wood, { bevel: 0.01 }); s.box([-0.48, 0.02, -0.03], [0.48, 2.14, 0.05], leaf);
  for (const [y0, y1] of [[0.22, 0.98], [1.12, 1.96]] as const) s.box([-0.34, y0, 0.05], [0.34, y1, 0.065], { ...leaf, tint: (leaf.tint ?? [1, 1, 1]).map((v) => v * 0.6) as [number, number, number] }); s.box([-0.7, 0, 0.04], [0.7, 0.08, 0.34], P.stone, { bevel: 0.02 }); s.tube([[0.36, 1.04, 0.05], [0.36, 1.04, 0.1]], 0.025, P.brass, 10, true);
}
/** drawn, in the hollow's metres turned as the city has them */
export function doors(s: Shape): void {
  s.at([0, 0, 0], TURN, () => {
    s.at([FRONT.barber, 0, DOORS.barber], 90, () => {
      door(s, P.red); for (let i = 0; i < 9; i++) s.box([0.76, 1.05 + i * 0.12, 0.05], [0.89, 1.17 + i * 0.12, 0.18], paint(([[0.75, 0.08, 0.07], [0.85, 0.84, 0.8], [0.08, 0.16, 0.5]] as const)[i % 3] as unknown as [number, number, number])); for (const y of [0.98, 2.13]) s.box([0.73, y, 0.02], [0.92, y + 0.07, 0.21], P.brass, { bevel: 0.01 });
    });
    s.at([FRONT.stair, 0, DOORS.stair], 90, () => { door(s, P.wood); });
  });
}
/** the two hats, on the lintels, and the helmet where the last of them stood */
export function hatsAt(helmetAt: { q: number; s: number }): { hats: THREE.Object3D[]; helmet: THREE.Object3D } {
  const out = (TURN + 90) * RAD, hats = (['barber', 'stair'] as const).map((k) => { const p = toCity(FRONT[k] + 0.14, 2.62, DOORS[k]); return cutHat([p.x, p.y, p.z], out); }), h = helmet(), p = toCity(helmetAt.q, 0.17, helmetAt.s); h.position.set(p.x, p.y, p.z); return { hats, helmet: h };
}
