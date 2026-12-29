// The delivery hatch replaces the right louvre, just below the high line. These small
// moving parts live with LineView so a saved order is visible on the first picture back.
import type { Group } from 'three/webgpu';
import type { Shape } from '../../../look/parts/shape';
import { BRASS, can, INOX, turned } from '../../../look/things/make';
import { BLUE, BRICK, FLAME, INK, IRON, JADE, MILK, PLANK, WOOD } from '../../../districts/meal-rail/kit';
import type { Props } from '../../stories/props';

function boots(s: Shape): void {
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    s.box([i * 2.09 + .417, j * .147 + .014, .167], [i * 2.09 + 1.032, j * .147 + .035, .507], PLANK);
    for (let k = 0; k < 2; k++) {
      const x = i * 2.09 + .574 + .19 * k, y = .035 + j * .147;
      const leather = i === 2 ? BLUE : BRICK;
      s.at([x, y, .356], (k ? 7 : -7) + j * 4, () => {
        s.box([-.068, 0, -.148], [.068, .024, .148], INK, { bevel: .009 });
        s.box([-.066, .024, -.144], [.066, .088, .144], leather, { bevel: .018 });
        s.box([-.061, .088, -.142], [.061, .119, -.021], leather, { top: INK });
        for (const z of [.012, .057]) s.box([-.06, .086, z], [.063, .096, z + .012], MILK);
      });
    }
  }
}

function shutter(s: Shape): void {
  for (let j = 0; j < 6; j++) s.box([0, j * .084, -.037], [1.93, .048 + j * .084, .037], IRON, { top: BRASS });
  for (const x of [.113, 1.721]) s.box([x, 0, -.046], [x + .058, .473, .025], JADE);
  s.box([.747, .11, .022], [.997, .166, .076], FLAME);
}

function fan(s: Shape): void {
  for (let j = 0; j < 5; j++) {
    const a = Math.PI * 2 * j / 5, x = Math.cos(a), y = Math.sin(a);
    s.quad([x * .041, y * .041, .02], [x * .3, y * .3, 0],
      [x * .246 - y * .136, y * .246 + x * .136, .04], [x * .018 - y * .052, y * .018 + x * .052, .04], j === 1 ? BRASS : JADE);
  }
  s.tube([[0, 0, -.057], [0, 0, .058]], .072, INOX, 9, true);
}

function lid(s: Shape): void {
  turned(s, [0, 0, 0], [[.287, 0], [.24, .021], [.074, .067], [0, .067]], INOX, 12);
  can(s, [0, .062, 0], .051, .043, WOOD, 7);
}

/** First tap, answer, pause; then the lone tap that sends the cook to count. */
export function clatter(now: number): number {
  const beat = now % 11;
  return [5, 5.5, 7].reduce((sum, at) => {
    const u = (beat - at) / .314;
    return sum + (u > 0 && u < 1 ? Math.sin(u * Math.PI) * (.96 - u * .64) : 0);
  }, 0);
}

export class Hatch {
  private readonly door: Group;
  private readonly rack: Group;
  private readonly lid: Group;
  private readonly vanes: Group;
  constructor(props: Props) {
    this.door = props.add(shutter, { x: 92.052, y: 213.672, z: -2.825 });
    this.rack = props.add(boots, { x: 87.846, y: 211, z: -3.03 });
    this.lid = props.add(lid, { x: 60.55, y: 212.285, z: -3.19 });
    this.vanes = props.add(fan, { x: 62.21, y: 213.267, z: -4.011 });
  }
  draw(on: boolean, now: number, choice?: string): void {
    this.door.visible = this.lid.visible = this.vanes.visible = on;
    this.rack.visible = on && choice !== 'meal';
    if (!on) return;
    // Slide the panel into a sleeve above the next six keys. No animation delay on load.
    this.door.position.x = choice === 'felt' ? 90.01 : 92.052;
    this.door.position.z = choice === 'felt' ? -2.742 : -2.825;
    const hop = clatter(now);
    this.lid.position.y = 212.285 + .068 * hop;
    this.lid.rotation.z = .204 * hop;
    this.vanes.rotation.z = now * 1.875 + Math.sin(now * 1.11) * .178;
  }
}
