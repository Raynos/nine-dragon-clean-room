import type { PerspectiveCamera } from 'three/webgpu';

export type Subject = 'swallows';
type Describe = (camera: PerspectiveCamera) => Subject | undefined;

// A district can arrive after the camera, then stream out and return.
// Ask only at shutter time, while the rendered scene is still current.
const scenes = new WeakMap<object, Describe>();
export function describeScene(frame: object, describe: Describe): () => void {
  scenes.set(frame,describe);
  return () => { if (scenes.get(frame) === describe) scenes.delete(frame); };
}
export function subjectOf(frame: object, camera: PerspectiveCamera): Subject | undefined {
  return scenes.get(frame)?.(camera);
}
