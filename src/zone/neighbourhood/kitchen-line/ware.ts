// Po-ying wraps every warm bowl with the same crossed tie. The tied set
// by the Well has been washed and turned upside down.
import type { Shape, V3 } from '../../../look/parts/shape';
import { BARE, BLUE_RIM, BRASS, CHINA, DARK, PAPER, STEEL, WOOD, bowl, can, dyed, turned } from '../../../look/things/make';

export const red = dyed([.57, .045, .021], { wet: .56, grime: .25 });
export const jade = dyed([.043, .23, .204], { wet: .83 });
export const slip = dyed([.86, .66, .39], { grime: .12 });
export const cord = dyed([.95, .38, .055]);
export const soot = dyed([.037, .027, .024], { grime: .85 });
export const white = dyed([.95, .88, .71], { wet: .16 });

export function hot(s: Shape) {
  bowl(s, [0, -.063, 0], .109, .088, CHINA, BLUE_RIM, 16);
  turned(s, [0, 0, 0], [[.111,.017],[.111,.03],[.093,.034],[.081,.043],[0,.044]], jade, 16);
  for (const a of [0, 90]) s.at([0, 0, 0], a, () =>
    s.tube([[-.05,-.062,0],[-.113,.026,0],[-.072,.05,0],[.071,.051,0],[.113,.026,0],[.05,-.062,0]], .006, cord, 5));
  s.tube([[0,.056,0],[-.043,.092,.025],[-.058,.068,-.011],[0,.056,0],[.046,.084,.015],[.071,.065,-.017],[0,.056,0]], .005, red, 5);
  s.box([-.046,-.019,-.108],[.037,.02,-.093], PAPER);
  s.box([-.012,-.009,-.11],[.008,.012,-.107], red);
}

export function returned(s: Shape, at: V3, count: number) {
  s.at(at, 0, () => {
    for (let i = 0; i < count; i++) {
      const y = .046 * i;
      turned(s, [0,y,0], [[.105,0],[.102,.017],[.066,.068],[.049,.071],[.048,.082],[0,.082]],
        CHINA, 12, { paints: [i % 3 ? BLUE_RIM : red] });
      s.box([-.019,y+.016,.087],[.019,y+.044,.099], jade);
    }
  });
}

export function iron(s: Shape, at: V3, side: number) {
  s.at(at, 0, () => {
    s.box([-.042,-.035,-.068],[.038,.038,.067], STEEL);
    s.tube([[0,0,0],[side*.111,-.025,0],[side*.143,.008,0]], .018, BRASS, 6, true);
  });
}

/** Three service badges, recognisable in silhouette even when the lights go. */
export function punch(s: Shape, at: V3, which: number) {
  s.at(at, 0, () => {
    s.box([-.177,-.091,-.015],[.177,.091,.014], DARK);
    s.box([-.161,-.078,-.019],[.161,.074,.017], slip);
    if (!which) s.box([-.124,-.021,-.027],[.119,.02,.023], red);
    if (which === 1) for (const x of [-.07,.07]) {
      const loop = Array.from({ length: 11 }, (_, i): V3 =>
        [x + .048 * Math.sin(i * Math.PI / 5), .048 * Math.cos(i * Math.PI / 5), -.022]);
      s.tube(loop, .011, jade, 5);
    }
    if (which === 2) for (const x of [-.091,0,.091]) s.tube([[x,0,-.015],[x,0,-.026]], .031, red, 7, true);
  });
}

/** Charred edge outside the old clamp. */
export function guide(s: Shape) {
  s.box([-.19,-.049,-.182],[.19,-.012,.178], WOOD);
  for (const x of [-.13,0,.13]) s.box([x-.061,-.016,-.167],[x+.061,.001,.17], BARE);
  for (const z of [-.17,.17]) s.box([-.193,-.057,z-.008],[.192,.029,z+.008], STEEL);
  for (const x of [-.19,.19]) can(s,[x,-.08,0],.042,.142,BRASS,8);
}
