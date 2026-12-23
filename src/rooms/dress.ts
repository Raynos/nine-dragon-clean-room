// The room over the theatre: two bunks, a kitchen in the corner, the round table with its five chairs, his bed behind a screen, and the wall with his shelf.
// Out of the window: the gorge at night, the railway across it and the lit wall on the other side.
import * as THREE from 'three/webgpu';
import type { PlaceParts } from '../../pages/one/types';
import { openHome, type HomeName } from '../look/catalogue/home';
import { openStreet } from '../look/catalogue/red-door';
import { Green } from '../look/green/green';
import { type Paint, Shape, type V3 } from '../look/parts/shape';
import { dice } from '../look/stand/street';
import { p, plain } from '../look/things/make';
import { solidsOf } from './solid';
import { BOARDS, DOOR, ROOM, SHELF, SPOTS, TABLE } from './spots';

const { wide: W, deep: D, high: H } = ROOM, IRON = plain([0.05, 0.055, 0.06], { wet: 0.4 }), WOOD = p('wood-planks', [1, 0.8, 0.6], { grime: 0.5 });
/** what is his and the others', out of the art branch: `turn` 0 looks south */
const HOMELY: readonly { name: HomeName; at: V3; turn: number }[] = [
  ...[20, 92, 164, 236, 308].map((a, i) => ({ name: 'cane-chair' as const, at: [TABLE.x + Math.sin(a * Math.PI / 180) * 0.98, 0, TABLE.z + Math.cos(a * Math.PI / 180) * 0.98] as V3, turn: a + 180 + [6, -9, 4, 14, -5][i]! })),
  { name: 'folding-screen', at: [6.72, 0, 0.86], turn: 88 }, { name: 'rug', at: [7.9, 0.003, 1.72], turn: 90 }, { name: 'bedside', at: [6.98, 0, 1.55], turn: 200 }, { name: 'alarm-clock', at: [6.98, 0.434, 1.5], turn: 200 }, { name: 'bird-cage', at: [2.62, 0, 0.36], turn: 10 }, { name: 'house-door', at: [(DOOR.from + DOOR.to) / 2, 0, D + 0.05], turn: 180 }, { name: 'wall-shelf', at: [0.02, 1.45, 5.3], turn: 90 },
];

/** iron posts and boards along the eastern wall, with a tube of light over them */
function shelf(s: Shape): void {
  const { x, z0, z1, deep } = SHELF, a = x - deep / 2, b = x + deep / 2;
  for (const { y } of BOARDS) { s.box([a, y - 0.035, z0], [b, y, z1], WOOD, { bevel: 0.006 }); s.box([a - 0.012, y - 0.05, z0], [a, y + 0.012, z1], IRON); }
  for (const z of [z0, (z0 + z1) / 2, z1]) for (const X of [a, b - 0.035]) s.box([X, 0, z - 0.018], [X + 0.035, 2.75, z + 0.018], IRON);
  s.box([a - 0.35, H - 0.1, z0 + 0.8], [a - 0.27, H - 0.05, z1 - 0.8], plain([1, 0.86, 0.62], { glow: 0.7 }));
  for (const z of [z0 + 1.1, z1 - 1.1]) s.lamp({ at: [a - 0.55, H - 0.3, z], colour: [1, 0.76, 0.46], power: 17, reach: 4.6, kind: 'lamp' });
}
/** the other side: a railway on its bridge, then house over house with their lights, and signs without words between them */
function gorge(s: Shape): void {
  const r = dice(4417), haze = (away: number): Paint => plain([0.075 + away * 0.0011, 0.07 + away * 0.0009, 0.125 + away * 0.0016], { glow: 0.05 });
  // the evening behind it all, brighter down where the city's light lies in the smoke
  for (const [y0, y1, c] of [[-70, -4, [0.34, 0.2, 0.24]], [-4, 12, [0.3, 0.19, 0.3]], [12, 60, [0.17, 0.14, 0.29]]] as const) s.quad([-120, y0, -100], [130, y0, -100], [130, y1, -100], [-120, y1, -100], plain([c[0], c[1], c[2]], { glow: 0.075 }));
  for (const [away, w, n, low] of [[34, 9, 9, -46], [52, 12, 9, -60], [78, 17, 9, -60]] as const) for (let i = 0; i < n; i++) {
    const x = W / 2 + (i - (n - 1) / 2) * w * 1.03, top = -6 + r() * 14 + away * 0.24, z = -away - r() * 4;
    s.box([x - w / 2, low, z - 4], [x + w / 2, top, z], haze(away), { skip: 'zyY' });
    for (let y = -26; y < top - 2.4; y += 3) for (let k = 0; k < Math.floor(w / 2.6); k++) { const q = x - w / 2 + 1.4 + k * 2.6; s.pane({ at: [q - 0.65, y + 0.7, z + 0.03], wide: 1.3, tall: 1.5, lit: r() < 0.7 ? 0.5 + r() * 0.5 : 0, room: Math.floor(r() * 8) }); if (r() < 0.35) s.box([q - 0.95, y + 0.4, z], [q + 0.95, y + 0.55, z + 0.7], IRON, { skip: 'z' }); }
    if (r() < 0.6) { const c = [[1, 0.2, 0.3], [0.2, 0.85, 0.8], [1, 0.6, 0.2]][Math.floor(r() * 3)] as [number, number, number], X = x + (r() - 0.5) * w * 0.6, Y = top - 7 - r() * 9; s.box([X, Y, z + 0.1], [X + 0.9, Y + 4.2, z + 0.4], plain(c, { glow: 0.5 }), { skip: 'z' }); }
  }
  // the line: a deck on iron legs, and a lamp on every second one
  s.box([-60, -7.6, -22.6], [70, -6.7, -19], p('concrete-stained', [0.5, 0.54, 0.6], { grime: 1 })); for (let i = -8; i < 10; i++) { const x = i * 7; s.box([x - 0.35, -60, -21.4], [x + 0.35, -7.6, -20.2], IRON); if (i % 2 === 0) { s.box([x - 0.05, -6.7, -19.2], [x + 0.05, -3.4, -19.1], IRON); s.box([x - 0.3, -3.5, -19.35], [x + 0.3, -3.35, -18.95], plain([1, 0.8, 0.5], { glow: 1 })); } }
}

export async function dressed(): Promise<PlaceParts & { marks: typeof SPOTS }> {
  const s = new Shape(), far = new Shape(), { d, ...hard } = solidsOf(s); shelf(s); gorge(far);
  // over the table, lower than the ceiling's own lamp; and the street's red light on the sill
  s.tube([[TABLE.x, H, TABLE.z], [TABLE.x, 2.05, TABLE.z]], 0.008, IRON, 5); s.tube([[TABLE.x, 2.08, TABLE.z], [TABLE.x, 1.98, TABLE.z], [TABLE.x, 1.86, TABLE.z]], 0.1, plain([0.1, 0.3, 0.2]), 14); s.lamp({ at: [TABLE.x, 1.75, TABLE.z], colour: [1, 0.68, 0.36], power: 30, reach: 6, kind: 'lamp' });
  s.lamp({ at: [4.5, 1.5, -0.7], colour: [1, 0.32, 0.4], power: 14, reach: 4.5, kind: 'sign' });
  const home = await openHome(), g = new Green(); for (const { name, at, turn } of HOMELY) g.at(at, turn, () => home.put(g, name, { near: 1 }));
  const street = await openStreet(), t = new Green(); for (const [name, y, turn] of [['round-table', 0, 20], ['teapot', 0.798, -40]] as const) t.at([TABLE.x, y, TABLE.z], turn, () => street.put(t, name));
  const things: THREE.Object3D[] = [home.mesh(g), street.mesh(t)];
  return { look: { shapes: { room: s, far } }, things, ground: { solids: hard.solids }, solids: hard.light, lamps: s.lamps, lens: hard.lens, marks: SPOTS, box: { min: { x: 0.2, y: -0.5, z: 0.2 }, max: { x: W - 0.2, y: 2, z: D - 0.2 } } };
}
