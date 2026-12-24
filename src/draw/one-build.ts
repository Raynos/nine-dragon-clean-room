// One shader for all sets of shared buffers that wear the same material. three (0.187) binds a BatchedMesh's own matrix texture into its shader and
// writes that texture's id into the key by which it finds a finished one, so every set of every district had the same shader worked out anew, inside a
// picture: 180 times in one flight of 65 s, 14 ms for a scanned surface and 4 ms for a shadow (23 December 2026).
//
// Here three's own `batch` step is handed a stand-in for the mesh, whose textures are those of whatever is being drawn just then, as three itself does it
// for instanced meshes; and all matrix textures have one name in that key. Said once, before the first set is made (shared.ts).
import * as THREE from 'three/webgpu';
import { batch, OnObjectUpdate, texture } from 'three/tsl';

/** what of a BatchedMesh its shader reads */
interface Batched { isBatchedMesh?: boolean; _matricesTexture: THREE.DataTexture; _indirectTexture: THREE.DataTexture; _colorsTexture: THREE.DataTexture | null; _previousMatricesTexture: THREE.DataTexture | null }
interface Builder { object: THREE.Object3D & Batched; needsPreviousData(): boolean }
interface Moves { displacementMap?: unknown; setupPosition(builder: Builder): unknown }
type Follows = THREE.TextureNode & { mergeable: boolean };

/** where everything stood in the last picture, for whoever asks how fast it goes. (three makes it so itself, but only for the mesh the shader is made for) */
function before(o: Batched): THREE.DataTexture {
  if (o._previousMatricesTexture) return o._previousMatricesTexture; const { image, format, type, version } = o._matricesTexture, { data, width, height } = image as { data: Float32Array<ArrayBuffer>; width: number; height: number };
  const was = new THREE.DataTexture(data.slice(), width, height, format as THREE.PixelFormat, type); was.version = version; return o._previousMatricesTexture = was;
}

let said = false;
export function oneBuild(): void {
  if (said) return; said = true;
  const mesh = THREE.BatchedMesh.prototype as unknown as { _initMatricesTexture(): void; _initColorsTexture(): void } & Batched, matrices = mesh._initMatricesTexture, colours = mesh._initColorsTexture;
  mesh._initMatricesTexture = function () { matrices.call(this); this._matricesTexture.uuid = 'matrices of a batch'; };
  mesh._initColorsTexture = function () { colours.call(this); this._colorsTexture!.uuid = 'colours of a batch'; };

  const material = THREE.NodeMaterial.prototype as unknown as Moves, was = material.setupPosition;
  material.setupPosition = function (builder) {
    // (a displacement comes before the batch's matrix: nobody has one, and with one it stays as three does it)
    const { object } = builder; if (!object.isBatchedMesh || this.displacementMap) return was.call(this, builder);
    const follows = (t: THREE.Texture): Follows => { const n = texture(t) as unknown as Follows; n.mergeable = false; return n; };
    const all = { _indirectTexture: follows(object._indirectTexture), _matricesTexture: follows(object._matricesTexture), _colorsTexture: object._colorsTexture && follows(object._colorsTexture), _previousMatricesTexture: builder.needsPreviousData() ? follows(before(object)) : null };
    OnObjectUpdate((({ object: o }: { object: Batched }) => {
      all._indirectTexture.value = o._indirectTexture; all._matricesTexture.value = o._matricesTexture; if (all._colorsTexture) all._colorsTexture.value = o._colorsTexture!; if (all._previousMatricesTexture) all._previousMatricesTexture.value = before(o);
    }) as never);
    batch(all as unknown as THREE.BatchedMesh);
    // (the rest of it as ever, but no second batch)
    builder.object = Object.create(object, { isBatchedMesh: { value: false } }) as Builder['object']; try { return was.call(this, builder); } finally { builder.object = object; }
  };
}
