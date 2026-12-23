// The street of the hats, a place of its own till Temple Street (D9) has it: nine metres from wall to wall, thirty long, on an afternoon. A cut hat hangs
// over two of its doors, the barber's and the stair's, and on the right a roof looks down on all of it. Its measures are the fight's (hats.ts, `plain`).
//
// Metres, y up. He comes from +z.
import * as THREE from 'three/webgpu';
import type { BuildPlace } from '../../../pages/one/types';
import { dice } from '../../look/stand/street';
import { Set4 } from '../../look/hall/build';
import { P, type Paint } from '../../look/hall/paints';
import { fronts } from './fronts';
import { plain } from './hats';

const SIDE = 4.5, NEAR = 4, FAR = -31, ROOF = 6, BARBER = -5, STAIR = -7, BACK = -19;
const paint = (tint: [number, number, number], glow = 0): Paint => ({ scan: 'plain', tint, wet: 0, ...(glow ? { glow } : {}) });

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
  g.position.set(0.7, 0.17, -12.5); g.rotation.set(1.15, 0.5, 0, 'YXZ'); g.visible = false; g.name = 'the cut helmet'; return g;
}

export const street: BuildPlace = async () => {
  const s = new Set4(), { shape } = s, r = dice(814), { front, row } = fronts(s, r, false), flat = (): number => 0;
  s.floor(-SIDE, SIDE, 0, FAR, NEAR, P.paving, 1); for (const x of [-1, 1]) shape.box([x > 0 ? SIDE - 0.9 : -SIDE, 0, FAR], [x > 0 ? SIDE : -SIDE + 0.9, 0.03, NEAR], P.stone);
  // left: houses, the barber's, houses, and the back door he comes out of
  row('z', FAR, BACK - 2, -SIDE, 1, flat); front('z', BACK - 2, BACK + 2, -SIDE, 1, 0, 6.4); row('z', BACK + 2, BARBER - 2.2, -SIDE, 1, flat); front('z', BARBER - 2.2, BARBER + 2.2, -SIDE, 1, 0, 7.2); row('z', BARBER + 2.2, NEAR, -SIDE, 1, flat);
  // right: houses with the stair's door, and the house with the flat roof
  row('z', -20, STAIR - 2, SIDE, -1, flat); front('z', STAIR - 2, STAIR + 2, SIDE, -1, 0, 8.2); row('z', STAIR + 2, NEAR, SIDE, -1, flat);
  front('z', -25.5, -20, SIDE, -1, 0, ROOF - 0.2); front('z', FAR, -25.5, SIDE, -1, 0, ROOF - 0.2); s.floor(SIDE, 12, ROOF, FAR, -20, P.stone, 0.4); s.box(SIDE, SIDE + 0.12, ROOF, ROOF + 0.28, FAR, -20, P.stone);
  s.box(12, 12.6, ROOF, ROOF + 3.4, FAR, -20, P.pink); s.box(SIDE, 12.6, ROOF, ROOF + 2.6, -20, -19.4, P.plaster); s.box(SIDE, 12.6, ROOF, ROOF + 1.1, FAR - 0.6, FAR, P.stone); s.box(6, 7.2, ROOF, ROOF + 2.1, -20.04, -20, P.wood, { ghost: true, clear: true });
  // both ends: a house across, with a way round its side that is shut
  row('x', -SIDE, SIDE, FAR, 1, flat); row('x', -SIDE, SIDE, NEAR, -1, flat);
  // the barber's: his pole, his window and an awning; and by the stair a rail and a lamp
  for (let i = 0; i < 9; i++) shape.box([-SIDE + 0.12, 1.2 + i * 0.13, BARBER + 1.02], [-SIDE + 0.26, 1.33 + i * 0.13, BARBER + 1.16], paint(([[0.75, 0.08, 0.07], [0.85, 0.84, 0.8], [0.08, 0.16, 0.5]] as const)[i % 3] as never));
  shape.box([-SIDE, 2.62, BARBER - 1.9], [-SIDE + 1.1, 2.68, BARBER + 1.9], paint([0.62, 0.12, 0.09])); shape.box([SIDE - 0.9, 2.62, STAIR - 1.2], [SIDE, 2.68, STAIR + 1.2], P.tiles);
  s.lamp([-SIDE + 0.5, 2.4, BARBER - 0.9], [1, 0.72, 0.42], 5, 6); s.lamp([SIDE - 0.5, 2.4, STAIR + 0.9], [1, 0.72, 0.42], 5, 6); s.lamp([-SIDE + 0.5, 2.7, BACK], [1, 0.72, 0.42], 4, 6);
  // what stands by the walls: baskets, a folded table, stools they have carried home from the show
  for (const [x, z, w, h] of [[-3.95, 1.4, 0.8, 0.7], [3.9, -1.2, 0.9, 0.85], [3.95, -13.4, 0.8, 0.6], [-3.95, -10.2, 0.8, 0.75], [-3.95, -25.4, 0.9, 0.8]] as const) { s.box(x - w / 2, x + w / 2, 0, h, z - w / 2, z + w / 2, P.planks, { bevel: 0.03, clear: true }); shape.box([x - w / 2 - 0.03, h - 0.09, z - w / 2 - 0.03], [x + w / 2 + 0.03, h, z + w / 2 + 0.03], P.wood); }
  // white strips over the street, still up from the morning: short, and close under the eaves, or the lens has one before it when it looks down
  for (const z of [-3.2, -10.6, -17.6, -28.2]) { const y = 5.85 + r() * 0.12; shape.tube([[-SIDE, y, z], [0, y - 0.22, z + 0.15], [SIDE, y, z]], 0.014, P.iron, 4); for (let i = 1; i < 9; i++) { const k = i / 9, x = -SIDE + k * SIDE * 2, v = y - 0.9 * k * (1 - k); shape.box([x - 0.16, v - 0.42 - 0.16 * r(), z + 0.06], [x + 0.16, v, z + 0.075], paint([0.74, 0.72, 0.67])); } }
  const lies = helmet(), hats = [cutHat([-SIDE + 0.2, 2.42, BARBER], Math.PI / 2), cutHat([SIDE - 0.2, 2.42, STAIR], -Math.PI / 2)], { start } = plain();
  return {
    look: { shapes: { all: shape }, wet: s.wet }, ground: { solids: s.solids }, solids: s.light, lamps: shape.lamps, things: [lies, ...hats], wet: 0.08, lights: { clock: 15.6, open: 0.9 },
    states: { show(name, how) { if (name !== 'hats helmet') return false; lies.visible = how === 'lies'; return true; } },
    marks: { start, hats: start }, box: { min: { x: -SIDE, y: -0.5, z: FAR }, max: { x: 12, y: 12, z: NEAR } },
  };
};
