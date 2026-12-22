// The 6:10 stands at the platform, high over the road: the train of mission 2 (src/rides), six of its coaches, where the city has three plain boxes.
import * as THREE from 'three/webgpu';
import type { Solid } from '../../core/place';
import { CAR, CARS, PITCH } from '../../rides/train';
import { TrainView } from '../../rides/train-view';

/** the middle of the first coach, whose nose is at the tunnel; the track's middle; and the top of the rails, in the city's metres */
const FIRST = 189.3, MIDDLE = -.7, RAILS = 278.02, HERE = 6;
const middles = Array.from({ length: HERE }, (_, i) => FIRST - i * PITCH);
export const coaches = (): Solid[] => middles.map((x) => ({ x, y: RAILS + (CAR.rails + CAR.roof) / 2, z: MIDDLE, hx: CAR.hz, hy: (CAR.rails + CAR.roof) / 2, hz: CAR.hx, tone: 'wall' }));
/** nothing without a browser: its last coach wears a painted number */
export function train(): THREE.Object3D[] {
  if (typeof document === 'undefined') return [];
  const view = new TrainView(), along = new THREE.Matrix4().makeRotationY(Math.PI / 2), none = new THREE.Matrix4().makeScale(0, 0, 0);
  view.draw(Array.from({ length: CARS }, (_, i) => (i < HERE ? along.clone().setPosition(middles[i]!, RAILS + CAR.rails, MIDDLE) : none))); view.group.name = 'the 6:10 at the platform'; return [view.group];
}
