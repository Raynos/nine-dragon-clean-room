// One material for each part of a head (skin, teeth, eyes, hair) on the whole page, however many people wear a finished head. three.js writes a shader for every
// graph of nodes it has not met, so what differs from head to head is no number in the graph: it is read from the mesh (`userData.face`) as the mesh is drawn.
// The moves of a face come the same way, from one picture for each shape: three's own are tied to one shape for good.
import * as THREE from 'three/webgpu';
import { Few } from './few';
import { t, type N } from './tsl';
import type { Head } from './file';
import type { Look } from './person';
import type { Wear } from './skin';

/** what the materials read from a head */
export interface Face {
  head: Head; look: Look; today: Wear; /** how far each eye is closed */ shut: { value: THREE.Vector2 }; /** how far the lips are apart */ mouth: { value: number };
  /** a colour over the whole skin (a head in the crowd comes nearer to its body's) */ tint: THREE.Color;
}
type Drawn = { object?: THREE.Object3D };
const faceOf = (o: Drawn): Face | undefined => o.object?.userData.face as Face | undefined;

/** a number, colour or matrix of the head that is being drawn; `first` only says what kind it is */
export const own = (first: unknown, get: (f: Face, o: THREE.Object3D) => unknown): N => t.uniform(first).onObjectUpdate((o: Drawn) => { const f = faceOf(o); return f ? get(f, o.object!) : undefined; });
/** a value that only has to be reckoned once for each head */
export function once<T>(make: (f: Face) => T): (f: Face) => T { const all = new WeakMap<Face, T>(); return (f) => { let v = all.get(f); if (v === undefined) all.set(f, (v = make(f))); return v; }; }

/** the pictures of the head that is being drawn. `use` belongs into a node that every pass of the material goes through */
export class Pictures {
  private readonly all: { node: N; get: (f: Face) => THREE.Texture }[] = [];
  add(get: (f: Face) => THREE.Texture, colour = false): N {
    const first = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); first.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace; first.needsUpdate = true;
    const node = t.texture(first, t.uv()); node.mergeable = false; this.all.push({ node, get }); return node;
  }
  use(n: N): N { return t.Fn(() => { t.OnObjectUpdate((o: Drawn) => { const f = faceOf(o); if (f) for (const { node, get } of this.all) node.value = get(f); }); return n; })(); }
}

/** as many moves as any face has, in fours */
const MOST = 24;
export interface Moves { /** made anew if the shape was given back and is drawn once more */ readonly picture: THREE.DataArrayTexture; count: number; wide: number; /** how far each is made */ much: Float32Array; /** how the head is turned: a shadow is thrown by the moved face as well */ skull: THREE.Matrix4 }
const packed = new WeakMap<THREE.BufferGeometry, THREE.DataArrayTexture>();
/** Functions of their own, and never one made in `pack`: that would hold the array beside it for as long as somebody listens. One did, and 443 of the 1,270 MB in the page's arrays after a
 *  walk through six districts were such arrays, though nobody could read them any more (23 December 2026) */
const sent = (p: THREE.Texture): void => { p.onUpdate = null; (p.image as { data: unknown }).data = null; }, gone = ({ target: g }: { target: THREE.BufferGeometry }): void => { packed.get(g)?.dispose(); packed.delete(g); g.removeEventListener('dispose', gone); };
/** All moves of a shape side by side, up to 23 MB for a head of hair: half floats, a move of 3 cm to within 0.02 mm (as in render/half-shapes.ts, which does it for three's own). Once they
 *  lie on the graphics card the page's copy goes. The moves themselves stay, packed (few.ts), for whoever is drawn again after his shape was given back */
function pack(g: THREE.BufferGeometry, by: readonly THREE.BufferAttribute[], turn: readonly THREE.BufferAttribute[] | null, wide: number, high: number): THREE.DataArrayTexture {
  const each = wide * high * 4, to = new Uint16Array(each * Math.max(1, by.length)), half = THREE.DataUtils.toHalfFloat, put = (all: THREE.BufferAttribute, from: number): void => {
    const one = (i: number, x: number, y: number, z: number): void => { const at = from + i * 8; to[at] = half(x); to[at + 1] = half(y); to[at + 2] = half(z); };
    if (all instanceof Few) all.each(one); else for (let i = 0; i < all.count; i++) one(i, all.getX(i), all.getY(i), all.getZ(i));
  };
  by.forEach((one, k) => { put(one, k * each); const n = turn?.[k]; if (n) put(n, k * each + 4); });
  const picture = new THREE.DataArrayTexture(to, wide, high, Math.max(1, by.length)); picture.type = THREE.HalfFloatType; picture.needsUpdate = true; picture.onUpdate = sent; packed.set(g, picture); g.addEventListener('dispose', gone); return picture;
}
/** the moves of a shape as a picture, and the shape without them */
export function movesOf(g: THREE.BufferGeometry, skull: THREE.Matrix4): Moves {
  const by = (g.userData.by ??= g.morphAttributes.position ?? []) as THREE.BufferAttribute[], turn = (g.userData.turn ??= g.morphAttributes.normal ?? null) as THREE.BufferAttribute[] | null, points = g.attributes.position.count, wide = Math.min(4096, points * 2), high = Math.ceil(points * 2 / wide);
  if (by.length > MOST) throw new Error(`a face with ${by.length} moves: at most ${MOST}`);
  g.morphAttributes = {}; const get = (): THREE.DataArrayTexture => packed.get(g) ?? pack(g, by, turn, wide, high); get();
  return { get picture() { return get(); }, count: by.length, wide, much: new Float32Array(MOST), skull };
}

const LIKE = new THREE.DataArrayTexture(new Uint16Array(4), 1, 1, 1); LIKE.type = THREE.HalfFloatType; LIKE.needsUpdate = true;
const table = t.texture(LIKE); table.mergeable = false;
const moves = (o: Drawn): Moves | undefined => o.object?.userData.moves as Moves | undefined;
const count = t.uniform(0, 'int').onObjectUpdate((o: Drawn) => moves(o)?.count ?? 0), wide = t.uniform(1, 'int').onObjectUpdate((o: Drawn) => moves(o)?.wide ?? 1), skull = t.uniform(new THREE.Matrix4()).onObjectUpdate((o: Drawn) => moves(o)?.skull);
/** how far this point goes with the face, and how its normal turns */
function moved(): { by: N; turn: N } {
  const { int, ivec2 } = t, much = t.referenceBuffer('userData.moves.much', 'vec4', MOST / 4), by = t.vec3(0).toVar(), turn = t.vec3(0).toVar();
  t.OnObjectUpdate((o: Drawn) => { const m = moves(o); if (m) table.value = m.picture; });
  t.Loop({ start: int(0), end: count, type: 'int', condition: '<' }, ({ i }: { i: N }) => {
    const w = much.element(i.div(4)).element(i.mod(4)).toVar();
    t.If(w.notEqual(0), () => {
      const read = (k: number): N => { const at = int(t.vertexIndex).mul(2).add(k), y = at.div(wide); return table.load(ivec2(at.sub(y.mul(wide)), y)).depth(i).xyz.mul(w); };
      by.addAssign(read(0)); turn.addAssign(read(1));
    });
  });
  return { by, turn };
}
const faceMoves = t.Fn(() => { const { by, turn } = moved(); t.positionLocal.addAssign(by); t.normalLocal.addAssign(turn); }, 'void');
/** where a point throws its shadow from: there the bones have moved it already, so the move is turned with the head. `then`: what else the material does with its points */
export const shadowMoves = (then: N | null = null): N => t.Fn(() => { t.positionLocal.addAssign(skull.mul(t.vec4(moved().by, 0)).xyz); return then ?? t.positionLocal; })();

/** a material whose mesh moves with the face (`userData.moves`) */
export class FaceMaterial extends THREE.MeshPhysicalNodeMaterial {
  override setupPosition(builder: N): N { faceMoves(); return (THREE.NodeMaterial.prototype as unknown as { setupPosition(b: N): N }).setupPosition.call(this, builder); }
}
