// A mark read from the cloth reverses the mark on a copper plate.
import type { Wear } from '../../../../pages/one/stage';
import { spot, TURN } from '../../../districts/hum-street/where';
import { L, W } from '../../../districts/white-wards/paint';
import { RAD, turnOf } from '../../../districts/white-wards/where';
import { STREET } from '../../../kit/breath';
import type { Shape, V3 } from '../../../look/parts/shape';
import { steamMesh } from '../../../look/parts/steam';
import { stands } from '../../city/now';
import type { Scenery } from '../scenery';
import { darkWard } from './breath';
import { BRASS, CORD, PAPER, number } from './chair';
import { post } from './places';
import { WARDS, local } from './signs';
import { BELL, CHAIR, SHEET } from './work';

export function stitches(s: Shape, reverse: boolean): void {
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * .081, long = i === (reverse ? 0 : 2);
    s.box([x - .013, 0, -.015], [x + .013, long ? .19 : .092, .014], CORD);
  }
}

export function cloth(s: Shape): void {
  // The output tray ends at z −2.05. Fold a corner down over that lip.
  s.box([-1.51, .842, -2.74], [-.09, .867, -2.031], W.sheet);
  s.box([-1.505, .51, -2.047], [-.09, .856, -2.01], W.sheet);
  s.box([-1.505, .5, -2.038], [-.09, .546, -2], W.jade);
  for (let k = 0; k < 8; k++) s.box([-1.43 + k * .172, .517, -2.006], [-1.39 + k * .172, .535, -1.992], W.chrome);
  s.box([-1.37, .55, -2.018], [-.98, .803, -1.994], PAPER);
  s.at([-1.185, .578, -1.986], 0, () => stitches(s, false));
  s.box([-.71, .551, -2.018], [-.28, .804, -1.994], BRASS);
  s.at([-.49, .578, -1.986], 0, () => stitches(s, true));
  s.tube([[-.22, .825, -2], [-.195, .63, -1.953], [-.249, .458, -1.962]], .009, W.cream, 4);
}

/** Cabinet over the far end of the existing meter counter. s=22.03 to
 * 22.6, entirely behind out=0. Nothing stands in the escort path. */
export function cabinet(s: Shape): void {
  s.box([-.284, 0, -.103], [.284, 1.036, -.073], W.wood, { bevel: .012 });
  for (const x of [-.26, .26]) s.box([x - .017, 0, -.102], [x + .017, 1.037, 0], W.iron);
  for (const y of [.456, .993]) s.box([-.274, y, -.119], [.274, y + .046, 0], BRASS);
  s.at([0, .602, -.046], 0, () => number(s, 62, .442));
  s.tube([[-.253, .561, -.037], [.251, .561, -.037]], .022, W.chrome, 6, true);
}

export function spool(s: Shape): void {
  s.tube([[-.168, 0, -.02], [.168, 0, -.02]], .041, CORD, 10, true);
  for (const x of [-.174, -.137, .124, .16]) s.tube([[x, 0, -.02], [x + .014, 0, -.02]], .066, BRASS, 8, true);
  s.tube([[.088, 0, .015], [.115, -.112, .007], [.047, -.19, -.01]], .011, CORD, 5);
}

function footKit(s: Shape): void {
  for (const x of [-.154, 0, .154]) {
    for (const k of [-1, 1]) s.tube([[x + .052 * k, -.18, -.011], [x - .052 * k, .16, -.011]], .016, W.chrome, 6, true);
    s.tube([[x, 0, -.061], [x, 0, .014]], .031, BRASS, 7, true);
  }
}

export function linen(street: Scenery): void {
  const { life, o } = street;
  const order = () => life.read(CHAIR);
  const [x, y, z] = spot(22.315, 0, .95);
  const here = { x, y, z };
  street.add('hum-street', here, cabinet, { face: TURN, range: 14 }).name = 'Ward service cabinet';
  street.add('hum-street', here, s => s.at([0,.553,-.046], 0, () => spool(s)),
    { face: TURN, range: 14, change: () => order()?.load !== 'spool' || !!order()?.result }).name = 'Spare return line';
  street.add('hum-street', here, s => s.at([0,.226,-.042], 0, () => footKit(s)),
    { face: TURN, range: 14, change: () => order()?.load !== 'folding-feet' || !!order()?.result }).name = 'Folding feet';

  const mangle = post(-26, 0, 0), face = turnOf(-26);
  street.add('ring-below', mangle, cloth, { face, range: 18 }).name = 'Two marks on one towel';
  street.add('ring-below', post(-26, .303, -2.8, 1.1), s => {
    const rim: V3[] = Array.from({ length: 21 }, (_, i) => [0, .42 * Math.sin(i * Math.PI / 10), .42 * Math.cos(i * Math.PI / 10)]);
    s.tube(rim, .037, CORD, 7);
    s.tube([[0, .42, 0], [.164, .42, 0]], .028, BRASS, 8, true);
  }, { face, range: 16, change(g) {
    g.rotation.order = 'YXZ';
    g.rotation.x = (street.hand(SHEET)?.fraction ?? 0) * Math.PI * 2;
  } }).name = 'Red handle';
  for (const [bay, u, v] of [[-4, -.82, .024], [-2, -.98, .03]] as const) {
    street.add(WARDS, post(bay, u, v, 1.44), s => {
      s.box([-.39, -.14, -.024], [.39, .36, .047], W.wood);
      s.box([-.35, -.11, .034], [.35, .336, .063], W.sheet);
      s.at([0, -.014, .065], 0, () => stitches(s, false));
      for (const a of [-.296,.296]) s.box([a - .024, .212, .048], [a + .024, .39, .103], BRASS);
    }, { face: turnOf(bay), range: 18 }).name = 'Linen rubbing';
  }
  street.add(WARDS, post(-2, -1, .75, .46), s => {
    for (let n = 0; n < 3; n++) s.box([-.198, .042 * n, -.168], [.2, .042 * n + .04, .183], n === 1 ? W.jade : W.sheet, { bevel: .013 });
  }, { face: turnOf(-2), range: 14, change: () => !!life.read(SHEET)?.result }).name = 'Clean laundry';

  const pumpHouse = post(-9, 0, 0), angle = turnOf(-9);
  street.add(WARDS, pumpHouse, s => {
    // The glazed tile in bare() is 25 mm above the bay. Old sleepers
    // sit in the glaze, the two running faces just proud of the iron.
    for (let k = 0; k < 7; k++) {
      const z = -5.61 + k * .44;
      s.box([-.413, .025, z], [.413, .034, z + .099], W.iron);
      for (const u of [-.378, .378]) s.tube([[u,.033,z+.05], [u,.041,z+.05]], .019, BRASS, 6, true);
    }
    for (const u of [-.29, .29]) {
      s.box([u - .041, .025, -5.77], [u + .041, .041, -2.77], W.iron);
      s.box([u - .027, .041, -5.77], [u + .027, .046, -2.77], W.chrome);
    }
    s.box([-1.762, 1.069, -3.55], [-1.23, 1.609, -3.438], W.jade);
    s.box([-1.58, 1.55, -3.51], [-1.39, 1.63, -3.264], BRASS);
    s.at([-1.49, 1.138, -3.432], 0, () => stitches(s, true));
  }, { face: angle, range: 17 }).name = 'Old siding';
  street.add(WARDS, post(-9, -1.491, -3.3, 1.556), s => {
    s.tube([[0, .01, 0], [0, -.191, 0]], .029, W.wood, 6, true);
    s.tube([[0, -.158, 0], [0, -.278, 0]], .077, BRASS, 10, true);
    s.tube([[0, -.269, 0], [0, -.312, 0]], .114, BRASS, 10, true);
    s.tube([[0, -.311, 0], [0, -.345, 0]], .026, W.iron, 6);
  }, { face: angle, range: 14, change(g, t) {
    g.rotation.z = life.read(BELL)?.result ? .07 * Math.sin(t * 3) : 0;
  } }).name = 'Spare hand bell';

  // Sample the existing 12 W lamp on the pump-house cord (below.ts). Its
  // position is relative to the valves. The light is never registered again.
  const noise = (o.game as { screen?: { wear?: Wear } }).screen?.wear?.dirt.noise;
  if (!noise) return;
  const steam = steamMesh([-1.58, 1.58].map(u => ({ at: [u,0,0], high: 1.04, wide: .315, thick: .51 })),
    [{ at: [.35, -.394, 3.01], colour: L.home, power: 12, reach: 5.5, kind: 'room', inside: true }], noise);
  const joint = post(-9, 0, -5.11, 3.044), { mesh } = steam;
  mesh.position.set(...local(joint));
  mesh.rotation.y = angle * RAD;
  mesh.visible = false;
  o.game.scene.add(mesh);
  street.each(t => {
    mesh.visible = o.near(joint, 17) && stands(WARDS) && !darkWard(o.game.scene) && !o.film;
    if (mesh.visible) { mesh.scale.y = .68 + .42 * STREET.swell; steam.time.value = t; }
  });
  street.onEnd(() => {
    mesh.removeFromParent(); mesh.geometry.dispose();
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) m.dispose();
  });
}
