// The shapes a face can take (its smile, its lids) go to the graphics chip as a layered picture of numbers. Three packs them with 32 bits each: 22 MB for one
// close head, and as much again kept in the page. They are small ways from the face at rest, so 16 bits hold them to less than a hundredth of a millimetre.
// Three says that such a picture is new before it has filled it. Then it is told apart here; its numbers are made small when they go up, and leave the page after.
import * as THREE from 'three/webgpu';

type Half = Uint16Array | ArrayBufferView;
const small = (from: Float32Array): Half => {
  const Native = (globalThis as { Float16Array?: new (a: Float32Array) => ArrayBufferView }).Float16Array; if (Native) return new Native(from);
  const to = new Uint16Array(from.length); for (let i = 0; i < from.length; i++) if (from[i]) to[i] = THREE.DataUtils.toHalfFloat(from[i]!); return to;
};
let done = false;
/** for every face made from now on */
export function halfShapes(): void {
  if (done) return; done = true;
  const above = Object.getOwnPropertyDescriptor(THREE.Texture.prototype, 'needsUpdate')!.set!;
  Object.defineProperty(THREE.DataArrayTexture.prototype, 'needsUpdate', { configurable: true, set(this: THREE.DataArrayTexture, on: boolean) {
    above.call(this, on); const image = this.image as { data: unknown }, full = image.data; if (!on || this.type !== THREE.FloatType || this.format !== THREE.RGBAFormat || !(full instanceof Float32Array)) return;
    this.type = THREE.HalfFloatType; let is: Half | null = null, whole: Float32Array | null = full;
    Object.defineProperty(image, 'data', { configurable: true, enumerable: true, get: () => { if (whole) { is = small(whole); whole = null; } return is; }, set: (v: Half | null) => { is = v; whole = null; } });
    this.onUpdate = () => { queueMicrotask(() => { image.data = null; }); };
  } });
}
