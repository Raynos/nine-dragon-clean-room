// Districts can come and go long after the city's picture is made.
// A transparent effect must leave the wall's velocity and normal alone.
import type { Material } from 'three/webgpu';

interface Picture { clear(m: Material): void }
const pictures = new WeakMap<object, Picture>();
export function cityPicture(scene: object, picture: Picture): void {
  pictures.set(scene, picture);
}
export function seeThrough(scene: object, ...materials: Material[]): void {
  const picture = pictures.get(scene);
  if (picture) for (const m of materials) picture.clear(m);
}
