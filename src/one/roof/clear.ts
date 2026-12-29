// Both visits to the same tower replace a piece of the city. The close dressing is a
// separately streamed group, so clearing the plain boxes alone leaves planters on stage.
import type { Object3D } from 'three/webgpu';
import { cityNow } from '../../zone/city/now';
import { CLEARED } from '../m20/where';

const held = new WeakMap<Object3D, { count: number; visible: boolean }>();

/** Take the stage during the shot, including loads in its middle. Release once on skip,
 * exit, or return to an earlier beat, even if the whole game has since been replaced. */
export function holdRoof(scene: Object3D, id: 'Quiet' | 'Both Hands'): () => void {
  const city = cityNow(), near = scene.getObjectByName('roofs, near');
  city?.clears(id, [CLEARED]);
  if (near) {
    const saved = held.get(near) ?? { count: 0, visible: near.visible };
    held.set(near, saved); saved.count++; near.visible = false;
  }
  let left = false;
  return () => {
    if (left) return;
    left = true;
    if (cityNow() === city) city?.clears(id, null);
    if (!near) return;
    const saved = held.get(near);
    if (saved && --saved.count === 0) {
      near.visible = saved.visible;
      held.delete(near);
    }
  };
}
