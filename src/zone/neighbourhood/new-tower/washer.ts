// Yan-yi has a place at each end of the first line. The return
// brings a bar of bluing for the hems. The last shift coils the falls.
import type { Bend } from '../../../crowd/poses';
import { deck, on } from '../../../districts/hanging-galleries/plan';
import { ROOM } from '../../../districts/letter-walk/plan';
import { BLUE, MILK, SILK, WOOD } from '../../../districts/meal-rail/kit';
import type { Shape } from '../../../look/parts/shape';
import { BRASS } from '../../../look/things/make';
import { stands } from '../../city/now';
import { DAY } from '../../clock';
import { visitRoute } from '../residents';
import type { Scenery } from '../scenery';
import { held, reach, shiftAt } from './crew';
import { gathered, shift, taken } from './fitter';
import { blue, chalk, patina } from './joinery';
import { arch, district, hoist } from './stops';

const hang = (n: number, u: number, v: number) => {
  const [x, y, z] = on(deck(0, n), u, v, .031);
  return { x, y, z };
};
export const tub = hang(ROOM, hoist + 1.155, 4.017), sill = hang(ROOM, hoist + 1.155, 4.282);
const corner = hang(ROOM, -1.839, 2.277), pots = hang(ROOM + 1, 1.31, 2.272);
const trade = hang(ROOM + 1, .418, .815);
export const errand = [tub, corner, pots, trade];
const face = arch.turn * Math.PI / 180, other = (deck(0, ROOM + 1).turn - 90) * Math.PI / 180;
const cycle = DAY * 5 / 24 / 20;
const pause = 4;
const ask = cycle / 2;
const distance = errand.slice(1).reduce((d, p, i) => d + Math.hypot(p.x - errand[i].x, p.z - errand[i].z), 0);
const pace = distance / (ask - pause);
const hand = (s: Shape, fresh: boolean) => {
  s.box([-.047, -.028, -.064], [.047, .033, .074], fresh ? BLUE : MILK, { bevel: .009 });
  s.box([-.048, -.029, -.018], [.048, .034, .011], fresh ? chalk : SILK);
  s.tube([[0, .035, .047], [0, .038, .047]], .019, fresh ? blue : patina, 6);
};

export function washing(street: Scenery) {
  const gallery = district('wash'), post = district('chute');
  const offers = held(street, gallery, trade, 'White bar', s => hand(s, false));
  const brings = held(street, gallery, trade, 'Bluing', s => hand(s, true));
  const route = visitRoute({
    id: 'yan-yi', coat: [.104, .338, .245], pace, voice: 'shop', arrives: () => true,
    path: [...errand, pots, corner].map(at => ({
      at, facing: at === trade ? other : face, pose: 'hip', wait: at === tub || at === trade ? pause : 0,
    })),
  });
  let stretch = 0;
  const give: Bend = d => reach(d, 'R', -.208 + stretch * .264, 1.033 + stretch * .17, .211 + stretch * .33);
  const tug: Bend = d => {
    reach(d, 'R', -.12, 1.335 + stretch, .45);
    reach(d, 'L', .171, 1.378 - stretch, .447);
  };
  const tubs = ['tub'] as const;
  // The two ends of the same halyard. Her wrists alternate on them.
  street.add(gallery, sill, s => {
    for (const x of [-.12, .171]) {
      s.tube([[x, .967, .45], [x, 2.301, .507]], .013, chalk, 5);
      s.tube([[x, 1.034, .45], [x, 1.159, .45]], .018, WOOD, 6);
      s.tube([[x, 2.247, .499], [x, 2.32, .499]], .034, BRASS, 6);
    }
    s.tube([[-.12, .967, .45], [-.069, .891, .45], [.106, .891, .45], [.171, .967, .45]], .013, blue, 5);
  }, { face: arch.turn, change: () => stands(post) && !taken(street.o.visit.quests) });

  shiftAt(street, gallery, { x: 99, y: tub.y, z: 88 }, { x: 120, y: tub.y + 2, z: 100 }, (time, hour) => {
    if (!stands(post)) return null;
    const phase = shift(hour);
    const t = phase === 'day' ? (hour - 11) * DAY / 24 % cycle : 0;
    const p = route(t, hour)!;
    p.inHands = undefined;
    if (phase === 'early') {
      p.holds = tubs; p.pose = 'wash';
    } else if (phase === 'day') {
      stretch = Math.max(0, 1 - Math.abs(t - ask - pause / 2) / 1.48);
      p.pose = give;
      p.inHands = t < ask + pause / 2 ? offers : brings;
    } else {
      Object.assign(p.pos, sill);
      stretch = Math.sin(time * (2.8 + gathered(hour))) * .214;
      p.pose = tug;
    }
    return p;
  });
}
