// What never stands still under the Night Market: the endless ropes with their trays, clean bowls up and dirty ones down, the wheels they run over, and the bowls that slide down the chute.
// Every kind of thing is one draw, however many of it are on their way.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { staysIn } from '../../render/behind';
import { inChute } from './things';
import { CHUTE, LOOPS, ROPE, type Loop } from './where';

type Part = readonly [shape: THREE.BufferGeometry, colour: number];
const joined = (parts: readonly Part[]): THREE.BufferGeometry => { const all = parts.map(([g, colour]) => { const c = new THREE.Color(colour), plain = g.index ? g.toNonIndexed() : g, m = plain.attributes.position!.count, list = new Float32Array(m * 3); for (let i = 0; i < m; i++) c.toArray(list, i * 3); plain.setAttribute('color', new THREE.BufferAttribute(list, 3)); plain.deleteAttribute('uv'); return plain; }); return mergeGeometries(all)!; };
const bowls = (x: number, z: number, many: number, lean = 0): THREE.BufferGeometry => { const line = [new THREE.Vector2(.05, 0)]; for (let i = 0; i < many; i++) line.push(new THREE.Vector2(.1, .05 + i * .05), new THREE.Vector2(.082, .06 + i * .05)); line.push(new THREE.Vector2(0, many * .05)); return new THREE.LatheGeometry(line, 8).rotateZ(lean).translate(x, .03, z); };
const box = (w: number, h: number, d: number, x: number, y: number, z: number): THREE.BufferGeometry => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const PILES = [[-.3, -.24, 6], [0, -.26, 8], [.3, -.22, 5], [-.28, .06, 7], [.02, .04, 6], [.31, .07, 8], [-.1, .3, 5], [.22, .31, 6]] as const;
/** what rides on a tray, about the middle of its board */
const LOADS: Readonly<Record<Loop['up'] | Loop['down'], () => THREE.BufferGeometry>> = {
  clean: () => joined(PILES.map(([x, z, n], i): Part => [bowls(x, z, n), i % 3 ? 0xdfe4e6 : 0xb9cbdc])),
  dirty: () => joined([...PILES.slice(0, 6).map(([x, z, n], i): Part => [bowls(x, z * .9, Math.max(2, n - 3), (i % 2 ? .16 : -.2)), i % 2 ? 0xa89a80 : 0xb9ad96]), [box(.5, .03, .04, 0, .3, .2).rotateY(.5), 0x5a3a22]]),
  greens: () => joined([[new THREE.CylinderGeometry(.42, .32, .34, 12).translate(0, .18, 0), 0x9a7440], ...[[-.18, -.12], [.16, -.16], [.02, .16], [-.2, .15], [.22, .12]].map(([x, z], i): Part => [new THREE.IcosahedronGeometry(.17, 1).translate(x!, .4, z!), i % 2 ? 0x4f8a3a : 0x86a845])]),
  empties: () => joined([-.2, .2].flatMap((y, k) => [box(.7, .05, .5, 0, .06 + (y + .2) * .85, 0), ...[-1, 1].flatMap((e) => [box(.7, .22, .03, 0, .18 + (y + .2) * .85, e * .25), box(.03, .22, .5, e * .35, .18 + (y + .2) * .85, 0)])].map((g): Part => [k ? g.rotateY(.2) : g, 0x8a6238]))),
};
/** a board on two bent irons that meet at the rope over it */
const tray = (): THREE.BufferGeometry => joined([[box(1, .04, .8, 0, 0, 0), 0x7a5632], [box(1.02, .07, .03, 0, .03, .4), 0x5c3f24], [box(1.02, .07, .03, 0, .03, -.4), 0x5c3f24], ...[-1, 1].flatMap((e): Part[] => [[box(.03, .95, .03, e * .5, .46, 0), 0x2b2c2c], [box(.52, .03, .03, e * .25, .94, 0), 0x2b2c2c]]), [box(.05, .3, .05, 0, 1.06, 0), 0x2b2c2c]]);
const wheel = (): THREE.BufferGeometry => joined([[new THREE.TorusGeometry(ROPE.r, .06, 6, 32), 0x7a1d12], ...[0, 1, 2, 3].map((k): Part => [box(.07, ROPE.r * 2, .05, 0, 0, 0).rotateZ(k * Math.PI / 4), 0x7a1d12]), [new THREE.CylinderGeometry(.16, .16, .8, 12).rotateX(Math.PI / 2), 0x2f3130]]);

const H = ROPE.high - ROPE.low, LONG = 2 * H + 2 * Math.PI * ROPE.r, MANY = Math.round(LONG / ROPE.every);
/** Where a tray is that has gone so far round the loop: how far beside its middle, how high, and whether it carries what goes up. It turns over the wheel at the top and under the one below, and what it carries changes there */
export function onRope(far: number): { side: number; y: number; up: boolean } {
  const q = ((far % LONG) + LONG) % LONG, arc = Math.PI * ROPE.r; if (q < H) return { side: -ROPE.r, y: ROPE.low + q, up: true }; if (q < H + arc) { const a = (q - H) / ROPE.r; return { side: -ROPE.r * Math.cos(a), y: ROPE.high + ROPE.r * Math.sin(a), up: a < Math.PI / 2 }; }
  if (q < 2 * H + arc) return { side: ROPE.r, y: ROPE.high - (q - H - arc), up: false }; const a = (q - 2 * H - arc) / ROPE.r; return { side: ROPE.r * Math.cos(a), y: ROPE.low - ROPE.r * Math.sin(a), up: a > Math.PI / 2 };
}
/** all that a loop's trays and wheels ever fill */
export const roomOf = ({ x, z }: Loop): THREE.Box3 => new THREE.Box3(new THREE.Vector3(x - ROPE.r - .8, ROPE.low - ROPE.r - 1.4, z - ROPE.r - .8), new THREE.Vector3(x + ROPE.r + .8, ROPE.high + ROPE.r + .6, z + ROPE.r + .8));
export function moving(): { group: THREE.Group; draw(dt: number): void; end(): void } {
  const group = new THREE.Group(), paint = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: .5 }), gone: { dispose(): void }[] = [paint], many = (g: THREE.BufferGeometry, n: number, room: THREE.Box3): THREE.InstancedMesh => { const m = new THREE.InstancedMesh(g, paint, n); m.castShadow = m.receiveShadow = true; staysIn(m, room); gone.push(g, m); group.add(m); return m; };
  const rooms = LOOPS.map(roomOf), both = rooms.reduce((a, b) => a.clone().union(b)), { x, z, r, top, foot } = CHUTE, chute = new THREE.Box3(new THREE.Vector3(x - r[1] - .3, foot - 1, z - r[1] - .3), new THREE.Vector3(x + r[1] + .3, top + 1, z + r[1] + .3));
  const trays = many(tray(), MANY * LOOPS.length, both), wheels = many(wheel(), 2 * LOOPS.length, both), slides = many(joined([[bowls(0, 0, 1), 0xd2d6d6]]), 9, chute), loads = LOOPS.map((l, i) => ({ l, up: many(LOADS[l.up](), MANY, rooms[i]!), down: many(LOADS[l.down](), MANY, rooms[i]!) }));
  const m = new THREE.Matrix4(), at = new THREE.Vector3(), turn = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), none = new THREE.Vector3(1e-4, 1e-4, 1e-4), e = new THREE.Euler(); let t = 0;
  const draw = (dt: number): void => {
    t += dt; loads.forEach(({ l, up, down }, k) => {
      const face = l.along === 'x' ? 0 : -Math.PI / 2; for (let i = 0; i < MANY; i++) { const w = onRope(t * ROPE.pace + i * LONG / MANY + k * 1.3), y = w.y - 1.2; at.set(l.x + (l.along === 'x' ? w.side : 0), y, l.z + (l.along === 'z' ? w.side : 0)); turn.setFromEuler(e.set(Math.sin(t * 1.3 + i * 2.1) * .025, face, Math.cos(t * 1.1 + i * 1.7) * .02)); trays.setMatrixAt(k * MANY + i, m.compose(at, turn, one)); up.setMatrixAt(i, m.compose(at, turn, w.up ? one : none)); down.setMatrixAt(i, m.compose(at, turn, w.up ? none : one)); }
      for (const [i, y] of [ROPE.low, ROPE.high].entries()) { at.set(l.x, y, l.z); turn.setFromEuler(e.set(0, face, 0)); m.compose(at, turn, one); m.multiply(new THREE.Matrix4().makeRotationZ(-t * ROPE.pace / ROPE.r)); wheels.setMatrixAt(k * 2 + i, m); } up.instanceMatrix.needsUpdate = down.instanceMatrix.needsUpdate = true;
    });
    // (the bowls in the chute: never evenly, they come as people finish their supper)
    for (let i = 0; i < 9; i++) { const k = (t * .085 + i / 9 + .04 * Math.sin(i * 2.6)) % 1, [x, y, z] = inChute(k, (CHUTE.r[0] + CHUTE.r[1]) / 2 + .1 * Math.sin(k * 40 + i)); at.set(x, y + .02, z); turn.setFromEuler(e.set(.12 * Math.sin(t * 5 + i), t * 3 + i, 0)); slides.setMatrixAt(i, m.compose(at, turn, one)); }
    trays.instanceMatrix.needsUpdate = wheels.instanceMatrix.needsUpdate = slides.instanceMatrix.needsUpdate = true;
  };
  draw(0); return { group, draw, end() { for (const g of gone) g.dispose(); } };
}
