// The sorter can see the front of the arch. One floor above, the
// washer can reach its back. Its two posts pass outside the planks.
import type { Group } from 'three/webgpu';
import type { Vec } from '../../../core/hook';
import { at, ROOM } from '../../../districts/letter-walk/plan';
import { BLUE, INK, IRON, JADE, MILK, PLANK, SILK, WOOD } from '../../../districts/meal-rail/kit';
import type { Paint, Shape, V3 } from '../../../look/parts/shape';
import { BRASS, plain } from '../../../look/things/make';
import { stands } from '../../city/now';
import type { Scenery } from '../scenery';
import { CHUTE, MAP, chute, closed, gathered, opening, taken } from './fitter';
import { rain } from './hands';
import { blue, chalk, fitting, patina, wear } from './joinery';
import { arch, district, hoist } from './stops';

const face = arch.turn, yaw = face * Math.PI / 180, c = Math.cos(yaw), r = Math.sin(yaw);
export const foot = at(ROOM, hoist, 5.641, 0);
export const head = { ...foot, y: arch.y };
const high = head.y - foot.y;
const run = .357, pale = plain([.39, .69, .684], { wet: .51 });
const sight = 1.94, margin = run * .28;
const pulley = (s: Shape, x: number, y: number, z: number, size: number) => {
  s.tube([[x, y, z], [x, y, z + .063]], size, patina, 12, true);
  s.tube([[x, y, z - .006], [x, y, z + .073]], size * .73, BRASS, 10, true);
  s.tube([[x, y, z - .021], [x, y, z + .102]], size * .218, IRON, 8, true);
};
function hoop(s: Shape, y: number, z: number, colour: Paint) {
  const hot = Array.from({ length: 15 }, (_, i): V3 => {
    const a = i * Math.PI / 14;
    return [.643 * Math.cos(a), y + .512 * Math.sin(a), z];
  });
  s.tube(hot, .072, colour, 7, true);
  s.tube(hot.map(([x, v, u]): V3 => [x, v - .064, u - .048]), .014, BRASS, 5);
}
function posts(s: Shape) {
  for (const side of [-1, 1]) {
    const x = side * .643;
    s.box([x - .086, .012, -.128], [x + .086, .337, .143], patina, { bevel: .013 });
    s.box([x - .055, .276, -.051], [x + .055, high + 1.78, .051], JADE, { bevel: .005 });
    for (const y of [.34, 1.62, 4.9, high - .61, high + 1.67]) {
      s.box([x - .067, y, -.063], [x + .067, y + .103, .063], BRASS);
      s.tube([[x, y + .052, -.075], [x, y + .052, .076]], .021, IRON, 6, true);
    }
    // Twin stays from the underside of the walking boards.
    s.tube([[x, high - 1.44, -.032], [x, high - .285, -1.01]], .043, JADE, 6);
    s.box([x - .126, high - .313, -1.123], [x + .126, high - .235, -.479], IRON);
    s.tube([[x, 1.201, -.019], [x, .848, -.432]], .026, BRASS, 6);
    s.tube([[side * .414, 1.562, .152], [side * .414, high + 1.723, .152]], .016, patina, 5);
    for (const y of [1.582, high + 1.701]) {
      s.tube([[x, y, .004], [side * .34, y, .121]], .034, IRON, 6);
      pulley(s, side * .339, y, .124, .089);
    }
  }
  hoop(s, 1.708, 0, SILK);
  hoop(s, high + 1.762, 0, BLUE);
  // The chute's stationary mouth and a brass mark to either side.
  s.box([-.741, .781, -.462], [.74, .856, .079], WOOD, { top: PLANK, bevel: .01 });
  s.box([-.653, 1.24, -.018], [.653, 1.439, .088], BLUE, { bevel: .01 });
  s.box([-.197, 1.244, -.041], [.197, 1.423, -.017], BRASS);
  s.box([-.17, 1.261, -.046], [.17, 1.348, -.04], INK);
  for (const x of [-.101, .101]) s.box([x - .01, 1.21, -.054], [x + .01, 1.391, -.047], chalk);
  // A second register on the open bow, visible over a hat or a parcel.
  // The tips of the two stops mark the full travel that clears the lip.
  s.box([-.647, sight - .022, -.113], [.647, sight + .022, -.026], IRON);
  s.box([-.46, sight - .087, -.131], [.46, sight + .089, -.111], JADE);
  for (const x of [-margin, margin]) s.box([x - .012, sight - .087, -.142], [x + .012, sight + .089, -.13], chalk);
  s.tube([[-.663, .947, -.153], [.663, .947, -.153]], .026, BRASS, 7);
  // A small stand for the second joint to fall into.
  for (const x of [-.562, .563]) s.box([x - .045, .855, -.221], [x + .045, .993, -.123], JADE);
  for (let i = 0; i < 4; i++) s.box([.47, .856 + .017 * i, -.406], [.682, .873 + .017 * i, -.219], i % 2 ? MILK : wear);
}

function slide(s: Shape) {
  s.box([-.163, .897, -.219], [.164, 1.221, -.071], JADE, { bevel: .014 });
  s.box([-.128, .959, -.284], [.126, 1.237, -.215], BRASS);
  for (const x of [-.082, .082]) s.tube([[x, .92, -.267], [x, .92, -.223]], .03, IRON, 7, true);
  s.box([-.016, 1.081, -.301], [.016, 1.247, -.284], INK);
  s.tube([[-.085, 1.226, -.307], [.085, 1.226, -.307]], .021, MILK, 6, true);
  s.box([-.016, 1.18, -.189], [.016, sight, -.166], patina);
  s.box([-.051, sight - .061, -.209], [.051, sight + .057, -.154], BRASS);
  s.box([-.009, sight - .061, -.213], [.009, sight + .057, -.208], INK);
}
function envelope(s: Shape) {
  s.box([-.154, 1.063, -.321], [.164, 1.205, -.309], MILK);
  s.tube([[-.152, 1.198, -.325], [0, 1.12, -.325], [.164, 1.198, -.325]], .004, patina, 5);
  s.tube([[0, 1.134, -.329], [0, 1.134, -.361]], .043, SILK, 10, true);
  for (const x of [-.012, .012]) s.tube([[x, 1.134, -.361], [x, 1.134, -.366]], .006, INK, 5, true);
}

// A pleat has a light and dark side. Keep both visible from below or
// between the stays, including the marked edge and the rolled seam.
function washing(s: Shape, side: number) {
  const point = (i: number, down: number): V3 => [
    i * .077 * side, -down - Math.sin(Math.PI * i / 12) * .032,
    Math.sin(i * 2.22) * (.028 + down * .032) + .011 * Math.cos(down + i)];
  for (let i = 0; i < 12; i++) {
    for (const [top, bottom, paint] of [[0, .065, MILK], [.065, 1.415, i < 2 ? BLUE : blue],
      [1.415, 1.446, MILK], [1.446, 1.503, pale], [1.503, 1.519, SILK]] as const) {
      const a = point(i, top), b = point(i + 1, top), e = point(i + 1, bottom), f = point(i, bottom);
      s.quad(a, b, e, f, paint);
      s.quad(f, e, b, a, paint);
    }
  }
  for (const i of [1, 6, 11]) {
    const [x, y, z] = point(i, 0);
    s.box([x - .014, y - .059, z - .024], [x + .014, y + .05, z + .028], wear);
  }
}
function works(s: Shape) {
  s.box([-.694, 1.294, -.057], [.694, 1.589, .037], WOOD, { top: wear, bevel: .013 });
  // His palm reaches the rubbing plate on the near end of the brace.
  for (const x of [-.266, .266]) {
    s.tube([[x, 1.404, -.046], [x, 1.404, -.707]], .025, IRON, 5);
    s.tube([[x, 1.084, -.013], [x, 1.414, -.616]], .023, BRASS, 5);
  }
  s.box([-.36, 1.302, -.727], [.36, 1.535, -.666], JADE, { bevel: .012 });
  fitting(s, [0, 1.417, -.728], 180);
  for (const sign of [-1, 1]) {
    const x = sign * 1.731;
    s.tube([[sign * .643, 1.752, -.014], [sign * .643, 2.334, -.852], [x, 2.334, -.852]], .032, WOOD, 6);
    s.tube([[sign * .643, 1.503, -.018], [x, 2.331, -.84]], .023, BRASS, 5);
  }
  s.tube([[-1.74, 2.334, -.852], [1.74, 2.334, -.852]], .014, patina, 6);
}
function folded(s: Shape) {
  for (let i = 0; i < 5; i++) {
    const x = -.303 + i * .12, z = -.744 - (i % 2) * .036;
    s.at([x, 1.298, z], i % 2 === 0 ? 17 : -17, () => {
      s.box([0, 0, -.006], [.122, .255, .006], i % 2 ? MILK : chalk);
      s.box([.01, .151, -.009], [.116, .176, -.006], i === 2 ? SILK : INK);
      for (let k = 0; k < 3; k++) s.box([.015 + k * .031, .046, -.01], [.032 + k * .031, .098, -.006], BLUE);
    });
  }
}

export function railPoint(to: Group, from: Vec, x: number, y: number, z: number) {
  to.position.set(from.x + c * x + r * z, from.y + y, from.z + c * z - r * x);
}
export function sorting(street: Scenery) {
  const { life, o: { visit } } = street;
  const letter = district('chute'), gallery = district('wash');
  const clear = () => !taken(visit.quests);
  street.add(letter, foot, posts, { face, range: 46, change: clear }).name = 'Sorting arch';
  const position = (g: Group, now: number, hour: number) => {
    const q = life.read(CHUTE);
    const value = q?.step === 'slide' && !q.result ? chute(now, q.updated, rain()) : q?.result ? 0 : 1;
    railPoint(g, foot, run * (closed(hour) ? 0 : value), 0, 0);
    return clear();
  };
  street.add(letter, foot, slide, { face, change: position }).name = 'Sliding brass tongue';
  street.add(letter, foot, envelope, { face, change(g, now, hour) {
    return !life.read(CHUTE)?.result && position(g, now, hour);
  } });

  const supported = () => clear() && stands(letter);
  street.add(gallery, head, works, { face, change: supported });
  for (const side of [-1, 1]) street.add(gallery, head, s => washing(s, side), { face, change(g, now, hour) {
    if (!supported()) return false;
    const away = gathered(hour);
    const open = closed(hour) ? 0 : opening(now, rain());
    g.scale.set(1 - open * .29, 1 - away * .94, 1);
    railPoint(g, head, side * (.007 + open * .779), 2.334, -.852);
    return true;
  } }).name = 'Yan-yi’s sheet ' + side;
  street.add(gallery, head, folded, { face, change: () => supported() && !!life.read(MAP)?.result }).name = 'Folded rubbing';
}
