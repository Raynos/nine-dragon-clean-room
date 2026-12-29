// These people use the city's crowd slots. A prop exists only in the
// live pose that supports it. A distant silhouette has no loose tools.
import { Vector3 } from 'three/webgpu';
import type { Vec } from '../../../core/hook';
import type { Body } from '../../../crowd/body';
import type { Bend } from '../../../crowd/poses';
import type { Live } from '../../../crowd/view';
import type { Shape } from '../../../look/parts/shape';
import { brings } from '../../people';
import type { Scenery } from '../scenery';
import { closed, taken } from './fitter';

const target = new Vector3(), elbow = new Vector3();
export function reach(d: Parameters<Bend>[0], hand: 'L' | 'R', x: number, y: number, z: number) {
  elbow.set(hand === 'L' ? .54 : -.54, -1, -.24);
  d.reach('arm' + hand, 'fore' + hand, 'hand' + hand, target.set(x, y, z), elbow);
}

export function held(street: Scenery, on: string, at: Vec, name: string, draw: (s: Shape) => void,
    span = 0, range = 29) {
  const { visit } = street.o;
  let stamp = -1, live = true;
  const piece = street.add(on, at, draw, {
    range, change: (_, time, hour) => stamp === time && !closed(hour) && !taken(visit.quests),
  });
  piece.name = name;
  street.onEnd(() => { live = false; });
  const axis = new Vector3();
  return ({ doll, group }: Body) => {
    if (!live || closed(visit.hour) || taken(visit.quests)) return;
    const { wp, rig } = doll;
    const r = wp[rig.id.handR], l = wp[rig.id.handL];
    piece.position.copy(r);
    piece.quaternion.copy(group.quaternion);
    if (span) {
      piece.position.lerp(l, .5);
      axis.copy(l).sub(r).multiply(group.scale);
      piece.scale.x = axis.length() / span;
      // Align the handles with both wrists, including a small tilt in a turn.
      piece.rotateY(-Math.atan2(axis.z, axis.x));
      piece.rotateZ(Math.atan2(axis.y, Math.hypot(axis.x, axis.z)));
    }
    piece.position.multiply(group.scale).applyQuaternion(group.quaternion).add(group.position);
    stamp = visit.city.clock.now;
    piece.visible = true;
  };
}

type Walker = (now: number, hour: number) => Live | null;
export function shiftAt(street: Scenery, on: string, min: Vec, max: Vec, ...crew: Walker[]) {
  const here: Live[] = [], { game, visit } = street.o;
  street.onEnd(brings(game.scene, {
    on, box: { min, max }, wakes: 26, mute: true,
    now() {
      here.length = 0;
      if (!closed(visit.hour) && !taken(visit.quests)) for (const walker of crew) {
        const person = walker(visit.city.clock.now, visit.hour);
        if (person) here.push(person);
      }
      return here;
    },
  }));
}
