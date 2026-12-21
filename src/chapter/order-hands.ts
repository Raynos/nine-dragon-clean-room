// Ma checks the seal with a second pulse. A thumb on the new gap, a finger
// on the chalk and two surviving welds tell the rest of the story.
import type { ActorPose, Score } from '../scene/score';

type Axis = readonly [number, number, number];
const ease = (...f: number[]) => {
  const x = Math.max(0, Math.min(1, ...f));
  return x * x * (3 - 2 * x);
};

export function orderHands(t: number, score: Score, now: Map<string, ActorPose & { talk: number }>): void {
  const at = score.data.origin, hero = now.get('courier'), ma = now.get('ma');
  if (!at || !hero || !ma) return;
  const point = (x: number, y: number, z: number) => ({ x: at.x + x, y: at.y + y, z: at.z + z });
  const palm = (x: number, y: number, z: number, fingers: Axis, back: Axis, elbow: Axis) =>
    ({ ...point(x, y, z), palm: { fingers, back }, elbow });
  const since = (key: string, end = false) => {
    const l = score.lines.find(l => l.id === key)!;
    return t - (end ? l.end : l.t);
  };
  const cuff = ease(-since('ma.pass') * 1.85);
  if (cuff) {
    hero.contact = {
      left: palm(-.524, 1.077, .328, [.84, .06, .55], [-.17, .66, .69], [-.32, -.96, -.26]),
      weight: cuff, lean: .32, curl: .36,
    };
    const touch = ease((t - .41) * 1.26, -since('you.weight') * 1.5 + .9);
    if (touch) ma.contact = {
      left: palm(-.508, 1.331, .308, [-.96, -.14, -.27], [-.11, .97, -.09], [.45, -.84, .65]),
      right: palm(-.568, 1.078, .219, [-.62, .25, .732], [-.13, -.87, .31], [.21, -.97, -.71]),
      weight: touch, lean: .24, bow: .08, curl: .18,
    };
  }
  const train = since('ma.ride', true), feel = ease((since('ma.ride') + .89) * 1.48, .97 - 2 * since('you.moved'));
  if (feel) {
    const tremor = .006 * Math.sin(train * 19) * ease(train * 4, (1.83 - train) * 2);
    hero.contact = {
      right: palm(-.51, 1.31 + tremor, -.873, [.19, .96, -.27], [0, .29, 1], [.62, -.81, .25]),
      weight: feel, lean: .42, bow: .13, curl: .04,
    };
    hero.gaze = point(-.564, 1.32, -.92);
  }
  const mark = since('ma.chalk'), chalk = ease((mark + .79) * 2, -since('ling.pier') * 1.72 + .53);
  if (chalk) {
    const y = 1.299 - .09 * ease((mark - .36) * .73);
    ma.contact = {
      right: palm(-.342, y, -.844, [-.72, -.04, -.73], [-.53, .25, .83], [.54, -.95, -.11]),
      weight: chalk, lean: .39, bow: .11, curl: .15,
    };
    ma.gaze = point(-.42, y, -.92);
  }

  // A copy folds out of the case opposite the watch face. Keep it on the
  // forearm as Ma points to the signature, then lift it toward Ling.
  const sign = since('ma.sign'), copy = since('ling.order');
  const present = ease((sign + 1.71) * 1.06, (.91 - copy) * 2.22);
  if (present) {
    const lift = ease((copy + 1.29) * 1.36, (.867 - copy) * 2.18);
    hero.contact = {
      left: palm(-.524 + .052 * lift, 1.077 + .049 * lift, .328 + .099 * lift,
        [.84, .06, .55], [-.17, .66, .69], [-.32, -.96, -.26]),
      weight: present, lean: .32, curl: .36,
    };
    const mark = ease((sign - .04) * 1.58, (-since('ma.early') - 1.37) * 1.53);
    if (mark) {
      ma.contact = {
        left: palm(-.574, 1.378, .436, [-.96, -.22, -.11], [-.12, .94, .26], [.1, -.74, .83]),
        lean: .33, bow: .11, weight: mark, curl: .12,
      };
      ma.gaze = point(-.717, 1.389, .396);
    }
    const ling = now.get('ling'), catchCopy = ease((copy + 1.18) * 1.3, (.87 - copy) * 2.12);
    if (ling && catchCopy) {
      ling.contact = {
        left: { ...palm(-.715, 1.419, .442, [-.5, .28, -.8], [.54, .82, .05], [-1, -.46, .26]), pinch: true },
        right: palm(-.53, 1.071, .393, [-.54, .11, -.89], [.02, -.91, -.1], [.95, -.62, .22]),
        weight: catchCopy, lean: .19, curl: .58,
      };
      ling.gaze = point(-.716, 1.44, .455);
    }
  }
}
