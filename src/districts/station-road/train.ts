// The 6:10 stands at the platform, high over the road: the train of mission 2 (src/rides), all nine of its coaches, and gone while it runs (rides/city-train.ts).
import * as THREE from 'three/webgpu';
import type { Solid } from '../../core/place';
import { line, standing, TRACK } from '../../rides/city-train';
import { CAR } from '../../rides/train';
import { TrainView } from '../../rides/train-view';

const FLOOR = TRACK.y + CAR.rails;
export const coaches = (): Solid[] => standing.map((x) => ({ x, y: TRACK.y + (CAR.rails + CAR.roof) / 2, z: TRACK.z, hx: CAR.hz, hy: (CAR.rails + CAR.roof) / 2, hz: CAR.hx, tone: 'wall' }));
/** nothing without a browser: its last coach wears a painted number */
export function train(): THREE.Object3D[] {
  if (typeof document === 'undefined') return [];
  const view = new TrainView(), along = new THREE.Matrix4().makeRotationY(Math.PI / 2);
  view.draw(standing.map((x) => along.clone().setPosition(x, FLOOR, TRACK.z))); view.group.name = 'the 6:10 at the platform'; return [view.group];
}
/** once a picture */
export const seen = (of: readonly THREE.Object3D[]): void => { for (const o of of) o.visible = !line.taken; };
