// One material for each part of a head (skin, teeth, eyes, hair) on the whole page, however many people wear a finished head. three.js writes a shader for every
// graph of nodes it has not met, so what differs from head to head is no number in the graph: it is read from the mesh (`userData.face`) as the mesh is drawn.
// The moves of a face come the same way, from one picture for each shape: three's own are tied to one shape for good.
import * as THREE from 'three/webgpu';
import { Few } from './few';
import { LEAST, TURNS } from './deltas';
import { t, type N } from './tsl';
import type { Head } from './file';
import type { Look } from './person';
import type { Wear } from './skin';

/** what the materials read from a head */
export interface Face {
  head: Head; look: Look; today: Wear; /** how far each eye is closed */ shut: { value: THREE.Vector2 }; /** how far the lips are apart */ mouth: { value: number };
  /** Skin, eyes and hair share the light of the same body, through every change of head size. */
  group?: THREE.Group;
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
export interface Moves { /** made anew if the shape was given back and is drawn once more */ readonly picture: THREE.DataTexture; count: number; /** how far each is made */ much: Float32Array; /** how the head is turned: a shadow is thrown by the moved face as well */ skull: THREE.Matrix4 }
/** points in a row of the picture, and what a half float counts up to exactly, with room */
const WIDE = 512, STEP = 1024;
/** The integer fields in the point headers and move numbers share the same 2,049 half-float values. */
const small = Uint16Array.from({ length: 2049 }, (_, n) => THREE.DataUtils.toHalfFloat(n));
/** less than this nobody sees: a hundredth of a millimetre, and a twentieth of a degree of a normal's turn */
export { LEAST, TURNS };
interface Listed { data: Uint16Array<ArrayBuffer>; high: number; count: number }
/** All moves of a shape as one list, point by point: first for every point where its own begin and how many there are, then those, each two texels: how far the point goes and by which move, and how its
 *  normal turns. A point of the chin knows two or three of the twenty, one at the back of the head none. (As twenty whole tables side by side, nearly all of it zeros, they were 80 MB of a phone's graphics
 *  chip round West Market and 90 of its page: 24 December 2026.) Half floats: a move of 3 cm to within 0.02 mm */
function lists(by: readonly THREE.BufferAttribute[], turn: readonly THREE.BufferAttribute[] | null, points: number): Listed {
  const half = THREE.DataUtils.toHalfFloat, many = new Uint8Array(points), last = new Int8Array(points), next = new Uint32Array(points);
  let all = points;
  // A point can move, turn, or both. Count its two texels once, then write each half directly into its final place.
  function each(data?: Uint16Array): void {
    last.fill(-1);
    for (let k = 0; k < by.length; k++) for (let from = 0; from < 8; from += 4) {
      const a = from === 0 ? by[k] : turn?.[k];
      if (!a) continue;
      const sparse = a instanceof Few ? a.at : undefined, v = a.array, least = from === 0 ? LEAST : TURNS;
      for (let j = 0, end = sparse?.length ?? a.count; j < end; j++) {
        const i = sparse ? sparse[j]! : j;
        const x = sparse ? v[j * 3]! : a.getX(i), y = sparse ? v[j * 3 + 1]! : a.getY(i), z = sparse ? v[j * 3 + 2]! : a.getZ(i);
        if (Math.abs(x) < least && Math.abs(y) < least && Math.abs(z) < least) continue;
        if (last[i] !== k) {
          last[i] = k;
          if (data) { data[next[i]! + 3] = small[k]!; next[i]! += 8; }
          else { many[i]!++; all += 2; }
        }
        if (data) {
          const p = next[i]! - 8 + from;
          data[p] = half(x); data[p + 1] = half(y); data[p + 2] = half(z);
        }
      }
    }
  }
  each();
  if (all > STEP * 2048) throw new Error(`a shape with ${(all - points) / 2} moved points: too many for its list`);
  const high = Math.max(1, Math.ceil(all / WIDE)), data = new Uint16Array(WIDE * high * 4);
  let from = points;
  for (let i = 0; i < points; i++) {
    next[i] = from * 4; data[i * 4] = small[from % STEP]!; data[i * 4 + 1] = small[Math.floor(from / STEP)]!;
    data[i * 4 + 2] = small[many[i]!]!; from += many[i]! * 2;
  }
  each(data);
  return { data, high, count: by.length };
}
const pictures = new WeakMap<THREE.BufferGeometry, THREE.DataTexture>();
const gone = ({ target: g }: { target: THREE.BufferGeometry }): void => { pictures.get(g)?.dispose(); pictures.delete(g); g.removeEventListener('dispose', gone); };
function pictureOf(g: THREE.BufferGeometry, { data, high }: Listed): THREE.DataTexture {
  const had = pictures.get(g); if (had) return had;
  const p = new THREE.DataTexture(data, WIDE, high, THREE.RGBAFormat, THREE.HalfFloatType); p.name = 'the moves of a face'; p.needsUpdate = true; pictures.set(g, p); g.addEventListener('dispose', gone); return p;
}
/** the moves of a shape as a picture, and the shape without them */
export function movesOf(g: THREE.BufferGeometry, skull: THREE.Matrix4): Moves {
  const { position, normal } = g.morphAttributes; if ((position?.length ?? 0) > MOST) throw new Error(`a face with ${position!.length} moves: at most ${MOST}`);
  /* (several can wear one shape: the first of them lists its moves) */ const all = (g.userData.listed ??= lists((position ?? []) as THREE.BufferAttribute[], (normal ?? null) as THREE.BufferAttribute[] | null, g.attributes.position.count)) as Listed;
  g.morphAttributes = {}; pictureOf(g, all); return { get picture() { return pictureOf(g, all); }, count: all.count, much: new Float32Array(MOST), skull };
}

/** (nothing moves) */
const LIKE = new THREE.DataTexture(new Uint16Array(4), 1, 1, THREE.RGBAFormat, THREE.HalfFloatType); LIKE.needsUpdate = true;
const table = t.texture(LIKE); table.mergeable = false;
const moves = (o: Drawn): Moves | undefined => o.object?.userData.moves as Moves | undefined;
const skull = t.uniform(new THREE.Matrix4()).onObjectUpdate((o: Drawn) => moves(o)?.skull);
/** how far this point goes with the face, and how its normal turns */
function moved(): { by: N; turn: N } {
  const { int, ivec2 } = t, much = t.referenceBuffer('userData.moves.much', 'vec4', MOST / 4), by = t.vec3(0).toVar(), turn = t.vec3(0).toVar(), read = (i: N): N => table.load(ivec2(i.mod(WIDE), i.div(WIDE)));
  t.OnObjectUpdate((o: Drawn) => { table.value = moves(o)?.picture ?? LIKE; });
  const own = read(int(t.vertexIndex)).toVar(), from = int(own.x).add(int(own.y).mul(STEP)).toVar();
  t.Loop({ start: int(0), end: int(own.z), type: 'int', condition: '<' }, ({ i }: { i: N }) => {
    const at = from.add(i.mul(2)).toVar(), go = read(at).toVar(), k = int(go.w).toVar(), w = much.element(k.div(4)).element(k.mod(4)).toVar();
    t.If(w.notEqual(0), () => { by.addAssign(go.xyz.mul(w)); turn.addAssign(read(at.add(1)).xyz.mul(w)); });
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
