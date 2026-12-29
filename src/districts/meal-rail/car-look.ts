// An open sling. A patched seat hinges up against the door until someone takes it.
// The same axle drives the lever in the player's hand and its brass end on the cradle.
import type { Extra, Game } from '../../../pages/one/types';
import type { Shape } from '../../look/parts/shape';
import { BRASS } from '../../look/things/make';
import { Props } from '../../zone/stories/props';
import { BLUE, FLAME, INK, IRON, JADE, MILK, PLANK, SILK, WOOD } from './kit';
import { DEPTH, HALF, landings, LIP, lever, Sling, socket, SUSPEND } from './car';
import { STAIR } from './site';

function mesh(s: Shape, end: number): void {
  for (const y of [.093, .509, 1.107, 1.68]) {
    s.box([-end, y - .029, -.024], [end, y + .029, .024], y > 1 ? FLAME : IRON);
  }
  for (let i = -3; i <= 3; i++) {
    const x = end * i / 3;
    s.box([x - .018, .072, -.017], [x + .018, 1.702, .017], JADE);
    if ((i + 3) % 2 === 0) s.box([x - .035, 1.06, -.037], [x + .035, 1.154, .035], BRASS);
  }
}

function cage(s: Shape): void {
  s.box([-HALF, -.166, -DEPTH], [HALF, -.04, DEPTH], IRON);
  for (let i = 0; i < 8; i++) {
    const z = DEPTH * (.25 * i - 1);
    s.box([-HALF + .02, -.048, z], [HALF - .02, 0, z + .25 * DEPTH - .009], PLANK);
  }
  s.at([0, 0, DEPTH - .04], 0, () => mesh(s, HALF - .041));
  for (const side of [-1, 1]) {
    s.at([side * (HALF - .04), 0, 0], 90, () => mesh(s, DEPTH - .03));
    for (const a of [-1, 1]) {
      const x = side * (HALF - .04), z = a * (DEPTH - .04);
      s.tube([[x, -.103, z], [x, 1.86, z], [side * .17, SUSPEND - .18, a * .09]], .038, JADE, 6);
      s.tube([[x, .91, z], [x, 1.178, z]], .049, WOOD, 6);
    }
    s.tube([[side * .16, SUSPEND - .18, -.148], [side * .16, SUSPEND - .18, .148]], .095, IRON, 8);
  }
  s.box([-.216, SUSPEND - .18, -.177], [.216, SUSPEND + .096, .177], JADE);
  s.tube([[0, SUSPEND, -.199], [0, SUSPEND, .199]], .063, BRASS, 8, true);
  // The wooden foot of the pump and the brass pivot through it.
  s.box([socket.x - .045, .009, socket.z - .077], [socket.x + .045, socket.y, socket.z + .077], WOOD);
  s.tube([[socket.x - .074, socket.y, socket.z], [socket.x + .074, socket.y, socket.z]], .075, BRASS, 7, true);
}

function seat(s: Shape): void {
  s.box([-.242, -.083, 0], [.242, -.036, .354], WOOD);
  s.box([-.231, -.038, 0], [.231, 0, .342], BLUE);
  s.box([-.199, -.012, .216], [-.047, .007, .336], SILK);
  for (let i = 0; i < 5; i++) s.tube([[-.189 + i * .031, .009, .207], [-.178 + i * .031, .009, .234]], .004, MILK, 4);
  for (const x of [-.212, .212]) s.tube([[x, -.474, 0], [x, -.053, .294]], .023, IRON, 5);
}

export function hang(game: Game): Extra {
  const p = new Props(game), ride = new Sling(game.fight.phys);
  game.rides.rides.push(ride);
  const car = p.add(cage);
  const door = p.add((s) => mesh(s, HALF - .06), { x: 0, y: 0, z: .04 - DEPTH });
  const bench = p.add(seat, { x: 0, y: .48, z: -.342 });
  const arm = p.add((s) => {
    s.tube([[0, 0, 0], [0, lever, 0]], .018, BRASS, 7);
    s.tube([[-.094, lever, 0], [.094, lever, 0]], .03, INK, 8, true);
    for (const x of [-.102, .092]) s.tube([[x, lever, 0], [x + .012, lever, 0]], .036, FLAME, 7, true);
  }, socket);
  car.add(door, bench, arm);
  const gates = landings.map(({ x, y }) => p.add((s) => mesh(s, LIP), { x, y, z: STAIR.far }));
  let stopped = false, rolling = false;
  const draw = () => {
    const at = ride.cars[0].pose;
    car.position.set(at.x, at.y, at.z);
    car.visible = door.visible = arm.visible = true;
    arm.rotation.x = ride.handle;
    bench.visible = ride.isOpen(0);
    bench.rotation.x = -(1 - ride.seated) * Math.PI * .5;
    door.position.y = -1.76 * ride.doorAt[0][0];
    for (const [i, gate] of gates.entries()) {
      gate.visible = true;
      gate.position.y = landings[i].y - (ride.gateOpen[i] ? 1.76 : 0);
    }
  };
  draw();
  void p.readies().catch((e: unknown) => { if (!stopped) console.warn('Meal rail cradle', e); });
  return {
    tick() {
      if ((ride.v > .012) !== rolling) {
        rolling = !rolling;
        game.sound(rolling ? 'lever' : 'hit_metal', ride.cars[0].pose);
      }
    },
    draw,
    stop() { stopped = true; ride.retire(game.rides); p.stop(); },
  };
}
