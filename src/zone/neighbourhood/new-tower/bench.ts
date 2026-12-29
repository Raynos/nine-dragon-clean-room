// The same piece of timber moves out of the frame, into the rack or
// onto its new legs. No extra collision or changes to the nine steps.
import { BLUE, INK, IRON, JADE, MILK, PLANK, SILK, WOOD } from '../../../districts/meal-rail/kit';
import { LEAVES } from '../../../districts/new-tower/mak';
import { Y } from '../../../districts/new-tower/plan';
import type { Shape, V3 } from '../../../look/parts/shape';
import { BRASS } from '../../../look/things/make';
import type { Scenery } from '../scenery';
import { HINGE, MAP, notch, opened, shift, swing, taken } from './fitter';
import { rain, tryFor } from './hands';
import { bench, blue, chalk, fitting, leaf, length, offset, patina, seated, slider } from './joinery';
import { taps } from './sound';
import { district, stops } from './stops';

// The visible granite is 25 mm above the collision plane.
export const pivot = { x: 62.87, y: Y + .025, z: 147.2 };
export const table = { x: stops.table.x, y: pivot.y + .76, z: 147.289 };
export const shelf = { x: stops.shelf.x, y: pivot.y + .925, z: 139.901 };
const pin = { ...pivot, y: pivot.y + seated, z: pivot.z - .112 };

function arc(s: Shape, colour = chalk) {
  const at = (i: number, r: number): V3 => [-r * Math.cos(i * Math.PI / 64), .011, -r * Math.sin(i * Math.PI / 64)];
  for (let i = 0; i < 32; i++) if (i !== 9 && i !== 24) {
    const a = .866 + Math.cos(i * 31) * .009, b = .92 + Math.sin(i) * .007;
    s.quad(at(i, a), at(i + 1, a), at(i + 1, b), at(i, b), colour, { normal: [0, 1, 0] });
  }
}
function cross(s: Shape) {
  s.box([-.997, .002, -.127], [-.813, .006, -.088], chalk);
  s.box([-.928, .006, -.214], [-.887, .008, -.018], chalk);
  s.box([-.064, .002, -1.066], [.065, .024, -.928], BRASS, { bevel: .006 });
  for (const x of [-.041, .039]) s.tube([[x, .024, -.994], [x, .028, -.994]], .012, IRON, 6);
  for (let i = 1; i < 6; i++) {
    const t = Math.PI * i / 12;
    s.tube([[-.858 * Math.cos(t), .007, -.858 * Math.sin(t)], [-.938 * Math.cos(t), .007, -.938 * Math.sin(t)]], .009, patina, 5);
  }
}

function tableLegs(s: Shape) {
  for (const x of [-.67, .67]) {
    for (const z of [-.704, -.108]) {
      s.box([x - .036, -.759, z - .035], [x + .036, -.083, z + .035], WOOD);
      s.tube([[x, -.737, z], [x, -.676, z]], .055, JADE, 6);
      s.tube([[x, -.43, z], [x * .53, -.067, z]], .018, BRASS, 5);
    }
    s.box([x - .05, -.105, -.775], [x + .05, -.031, -.052], PLANK);
  }
  // A seat plan under a saucer. One spare chart folded in half.
  s.at([.15, .033, -.384], -8, () => {
    s.box([-.302, 0, -.211], [.304, .006, .208], MILK);
    s.box([-.269, .007, -.194], [.26, .009, -.16], BLUE);
    for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) {
      const x = -.259 + i * .09, z = -.122 + k * .073 + (k >= 2 ? .034 : 0);
      s.box([x, .007, z], [x + .062, .009, z + .036], i === 4 && k === 1 ? SILK : INK);
    }
  });
  s.box([-.551, .034, -.649], [-.281, .048, -.289], MILK, { top: chalk });
  s.box([-.533, .048, -.647], [-.507, .051, -.298], SILK);
  s.tube([[-.357, .048, -.375], [-.357, .062, -.375]], .138, JADE, 12, true);
  s.tube([[-.357, .062, -.375], [-.357, .148, -.375]], .081, MILK, 12, true);
  s.tube([[-.357, .148, -.375], [-.357, .151, -.375]], .068, patina, 12, true);
}

function shelfLegs(s: Shape) {
  for (const x of [-.695, .689]) {
    s.box([x - .048, -.916, -.152], [x + .048, -.018, -.065], IRON);
    s.box([x - .051, -.113, -.129], [x + .051, -.032, .78], JADE);
    s.tube([[x, -.638, -.09], [x, -.113, .69]], .034, BRASS, 6, true);
    s.tube([[x, -.833, -.164], [x, -.833, -.054]], .021, BRASS, 6);
  }
  for (let i = 0; i < 3; i++) {
    const x = -.456 + i * .437, top = .227 + (i === 1 ? .18 : .041);
    s.at([x, .035, .373], -4 + i * 7, () => {
      s.box([-.169, 0, -.231], [.177, top, .201], i === 0 ? MILK : i === 1 ? BLUE : PLANK, { bevel: .021 });
      s.box([-.022, .001, -.237], [.008, top + .003, .207], SILK);
      s.box([-.173, .001, -.037], [.179, top + .004, -.013], SILK);
      s.box([.021, top, .062], [.133, top + .006, .17], chalk);
    });
  }
  s.box([.551, .036, .485], [.697, .05, .612], chalk);
}

export function sample(street: Scenery) {
  const { o: { visit }, life } = street;
  const districtId = district('bench'), clear = () => !taken(visit.quests);
  const state = () => life.read(HINGE);
  street.add(districtId, pivot, s => { bench(s); cross(s); }, { change: clear }).name = 'Yuen’s gauge';
  street.add(districtId, pivot, arc, { change() {
    const t = state()?.step;
    return clear() && !!t && t !== 'start' && t !== 'sweep';
  } });
  street.add(districtId, pin, slider, { change(g, now) {
    const q = state();
    if (!clear()) return false;
    const watching = q?.step === 'pin';
    const value = watching ? notch(Math.max(0, now - q.updated - tryFor), rain()) : 1;
    g.position.y = pin.y + (1 - value) * .146;
  } }).name = 'Rising hinge pin';

  street.add(districtId, pivot, leaf, { change(g, now, hour) {
    if (!clear()) return false;
    const q = state();
    if (q?.result) {
      const use = q.choice === 'table', at = use ? table : shelf;
      g.scale.x = 1;
      g.position.set(at.x - length / 2, at.y, at.z);
      g.rotation.set((use ? -1 : 1) * Math.PI / 2, 0, -Math.PI / 2);
    } else if (shift(hour) === 'away') {
      g.scale.x = 1;
      g.position.set(pivot.x + offset + .279, pivot.y + .887, pivot.z - .005);
      g.rotation.set(0, 0, -Math.PI / 2);
    } else {
      const cut = q?.step === 'fit', t = q?.step === 'pin' || cut ? now - q.updated : now;
      g.position.set(pivot.x, pivot.y + .039, pivot.z);
      g.scale.x = cut ? -1 : 1;
      g.rotation.set(0, -swing(t, hour, cut) * Math.PI * .497, 0);
    }
  } }).name = 'Trial leaf';
  street.add(districtId, table, tableLegs, { change: () => clear() && state()?.choice === 'table' }).name = 'Spare seat chart';
  street.add(districtId, shelf, shelfLegs, { change: () => clear() && state()?.choice === 'shelf' }).name = 'Saan’s shelf';

  // A knotted sling is still useful long after the cart has gone.
  street.add(districtId, pivot, s => {
    for (let i = 0; i < 4; i++) {
      const y = 1.551 + i * .029;
      s.tube([[.17, y, .069], [.024, y + .02, .069], [.021, y + .023, -.079], [.171, y, -.079], [.171, y, .069]], .015, blue, 5);
    }
    s.tube([[.168, 1.664, -.079], [.042, 1.551, -.098], [.214, 1.226, -.111]], .017, blue, 6);
  }, { change: () => {
    const report = life.read('street-record/the-knot');
    return clear() && (report?.result === 'won' || !!report?.repaired);
  } });

  const hinge = LEAVES.find(l => l.door === 7 && l.side === 1)!;
  const [x, y, z] = hinge.hinge;
  street.add(district('brass'), { x, y, z }, s => {
    for (const level of [.41, .993, 1.521]) {
      fitting(s, [.046, level, .031]);
      s.tube([[0, level - .091, .046], [0, level + .091, .046]], .017, BRASS, 6, true);
    }
    s.box([-.033, .063, .032], [-.014, .219, .036], blue);
  }, { face: hinge.turn, range: 18, change: () => opened(visit.quests) && !!(state()?.result || life.read(MAP)?.result) }).name = 'Three witness cuts';
  taps(street, () => !state()?.result && state()?.step !== 'fit');
}
