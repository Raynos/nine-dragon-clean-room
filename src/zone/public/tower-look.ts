import type { Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { BoxCol } from '../../core/physics';
import type { Ride } from '../../core/rides';
import { P } from '../../look/hall/paints';
import type { Paint, Shape } from '../../look/parts/shape';
import { Props } from '../stories/props';
import type { Draw } from './props';

const iron: Paint = { ...P.iron, tint: [.38, .46, .47] };
const brass: Paint = { scan: 'plain', tint: [.67, .31, .087], metal: .61, wet: .44 };
const white: Paint = { scan: 'plain', tint: [.81, .76, .55], grime: .13 };
const signal: Paint = { scan: 'plain', tint: [1.2, .58, .19], glow: .26 };
const apron: Paint = { scan: 'plain', tint: [.042, .082, .23], grime: .31 };
const patch: Paint = { ...P.red, tint: [1.15, .61, .42] };

function grille(s: Shape): void {
  for (const y of [.12, .72, 1.07, 1.65]) s.box([-.036, y - .03, -.91], [.036, y + .03, .91], y === 1.07 ? brass : iron);
  for (let i = -4; i <= 4; i++) {
    const z = i * .212;
    s.tube([[0, .09, z], [0, 1.68, z]], .018, P.teal, 5);
    if (i % 2 === 0) s.tube([[0, 1.02, z], [0, 1.13, z]], .032, brass, 6);
  }
}
const coach = (pad: boolean): Draw => s => {
  s.box([-.95, -.18, -.95], [.95, -.055, .95], iron);
  for (let i = 0; i < 10; i++) s.box([-.94, -.06, -.95 + i * .19], [.94, 0, -.77 + i * .19], i % 3 ? P.planks : P.wood);
  s.at([-.91, 0, 0], 0, () => grille(s));
  for (const sign of [-1, 1]) {
    s.at([0, 0, sign * .91], 90, () => grille(s));
    for (const x of [-.91, .91]) {
      s.tube([[x, -.1, sign * .91], [x, 1.9, sign * .91], [0, 2.53, sign * .07]], .043, iron, 7);
      s.tube([[x, .7, sign * .91], [x, 1.09, sign * .91]], .057, brass, 7);
    }
    s.box([-.95, -.15, sign * .83 - .04], [.95, -.068, sign * .83 + .04], brass);
  }
  s.box([-.18, 2.4, -.13], [.18, 2.63, .13], iron, { bevel: .022 });
  // A slatted rain guard over the rider, held in the four uprights.
  for (const x of [-.91, .91]) s.box([x - .04, 2.08, -.95], [x + .04, 2.18, .95], brass);
  for (let i = 0; i < 10; i++) {
    const z = i * .19 - .95;
    s.box([-.9, 2.1, z], [.9, 2.165, z + .16], i % 3 ? P.teal : iron);
  }
  s.tube([[0, 2.55, -.22], [0, 2.55, .22]], .079, brass, 9, true);
  // A gate handle worn smooth, and the cook's spare pad on the return side of the car.
  s.tube([[-.89, .89, -.12], [-.73, 1.19, -.12], [-.73, 1.19, .12], [-.89, .89, .12]], .04, signal, 7);
  if (pad) {
    s.box([-.83, .46, .29], [-.57, .55, .78], P.wood, { bevel: .024 });
    s.box([-.82, .55, .31], [-.58, .60, .76], apron, { bevel: .018 });
    s.box([-.73, .601, .59], [-.59, .608, .75], patch);
    for (let i = 0; i < 5; i++) s.box([-.723 + i * .025, .608, .578], [-.714 + i * .025, .614, .613], white);
  }
};

function platforms(s: Shape, steps: readonly BoxCol[], a: Vec, top: number): void {
  for (const q of steps) {
    const left = q.x - q.hx - a.x, right = left + q.hx * 2, z = q.z - a.z;
    const y = q.y + q.hy - a.y;
    if (q.hy > .5) {
      const n = Math.ceil((right - left) / 1.2);
      for (let i = 0; i <= n; i++) {
        const x = left + (right - left) * i / n;
        s.box([x - .028, y - 1.2, z - .035], [x + .028, y - .02, z + .035], iron);
      }
      for (const h of [0, .48, .95]) s.box([left, y - h - .06, z - .041], [right, y - h, z + .041], h ? iron : brass);
      continue;
    }
    s.box([left, y - .21, z - q.hz], [right, y - .054, z + q.hz], iron);
    const n = Math.ceil((right - left) / .22), step = (right - left) / n;
    for (let i = 0; i < n; i++) {
      const x = left + i * step;
      s.box([x, y - .056, z - 1.04], [x + step - .006, y, z + 1.04], i % 3 ? P.planks : P.wood);
      for (const side of [-1, 1]) s.tube([[x + .06, y, side * .86], [x + .06, y + .008, side * .86]], .019, brass, 6, true);
    }
    s.box([right - .05, y - .13, -.89], [right, y + .007, .89], white);
  }
  // Rods behind each landing rail run all the way down to the cast shoes.
  for (const sign of [-1, 1]) {
    const z = sign * 1.06;
    for (const x of [-1.03, 1.03]) {
      s.box([x - .054, -.77, z - .05], [x + .054, top + 3.92, z + .05], iron);
      for (let y = 0; y < top; y += 4) s.box([x - .08, y, z - .08], [x + .08, y + .12, z + .08], brass);
    }
    for (let y = 0; y < top; y += 8) {
      const high = Math.min(top, y + 8);
      s.tube([[-1.03, y, z], [1.03, (y + high) / 2, z], [-1.03, high, z]], .038, P.teal, 5);
    }
    s.box([-1.12, top + 3.75, z - .08], [1.21, top + 3.94, z + .08], brass);
    for (const y of [0, top]) {
      s.tube([[1.03, y - .13, z], [3.6, y - 1.73, z], [3.6, y - .11, z]], .061, iron, 6);
      s.box([1.01, y + 1.04, z - .061], [1.21, y + 1.41, z + .061], signal);
    }
  }
  for (const y of [0, top]) s.box([.94, y + 2.02, -1.06], [1.15, y + 2.18, 1.06], brass);
  s.box([-.18, top + 3.63, -1.08], [.18, top + 3.81, 1.08], iron);
  s.tube([[0, top + 3.59, -.25], [0, top + 3.59, .25]], .24, brass, 10, true);
}
export function sling(game: Game, ride: Ride, steps: BoxCol[], pad: boolean) {
  const p = new Props(game), { stops } = ride.spec, base = stops[0]!.at, top = stops[1]!.at.y;
  const car = p.add(coach(pad)), door = p.add(grille, { x: .91, y: 0, z: 0 });
  car.add(door); car.visible = door.visible = true;
  const rope = p.add(s => s.tube([[0, 0, 0], [0, 1, 0]], .033, iron, 6), base);
  rope.visible = true;
  const gates = stops.map(({ gates }) => {
    const a = gates![0]!;
    const g = p.add(grille, a); g.visible = true; return g;
  });
  p.add(s => platforms(s, steps, base, top - base.y), base).visible = true;
  let disposed = false;
  void p.readies().catch((e: unknown) => { if (!disposed) console.warn('Keepers’ sling', e); });
  const draw = () => {
    const a = ride.cars[0]!.pose;
    car.position.set(a.x, a.y, a.z);
    rope.position.y = a.y + 2.59;
    rope.scale.y = top + 3.59 - rope.position.y;
    door.position.y = -1.72 * ride.doorAt[0]![0]!;
    gates.forEach((g, i) => { g.position.y = stops[i]!.at.y - (ride.gateOpen[i] ? 1.73 : 0); });
  };
  draw();
  return { draw, end() { disposed = true; p.stop(); } };
}
