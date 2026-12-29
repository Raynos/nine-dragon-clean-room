// The corner of the Nest guard passes the original paving by 3 cm.
// The two higher streets have no deck under its other end. A steel
// bracket grips the slab edge and carries its own outer pin.
import type { Paint, Shape } from '../../look/parts/shape';
import { city, EDGE, FLOOR, turnOf } from './where';

const post: Paint = { scan: 'metal-flaking', tint: [1.57, .66, .4], wet: .73, grime: .52 };
const porcelain: Paint = { scan: 'plain', tint: [.84, .72, .42], wet: .64 };
const iron: Paint = { scan: 'metal-green', tint: [.76, .83, .88], wet: .69, grime: .79 };
const rope: Paint = { scan: 'plain', tint: [.63, .39, .13], grime: .46 };
export const landings = [32, 39] as const;
export function lanyards(s: Shape, phone: boolean) {
  for (const y of landings) s.at(city(11, 3, EDGE, y - FLOOR), turnOf(11), () => {
    s.box([-.085, -.51, -.102], [.085, -.06, .028], iron);
    s.box([-.048, -.124, -.014], [.048, -.026, .7], post);
    s.tube([[0, -.436, .026], [0, -.117, .542]], .041, iron, 5);
    for (const d of [.031, .655]) {
      s.box([-.044, -.031, d - .044], [.044, .951, d + .044], post);
      for (const h of [.5, .887]) s.box([-.049, h - .043, d - .048], [.049, h + .043, d + .048], porcelain);
      if (!phone) s.box([-.049, .949, d - .049], [.049, .98, d + .049], iron);
    }
    // Two independent lines, both tied to both pins. The top cord
    // stops below the top of the old guard at the 39 m landing.
    for (const [h, paint] of [[.5, iron], [.887, rope]] as const) {
      s.tube([[0, h, .069], [0, h, .615]], .027, paint, phone ? 4 : 6);
    }
    s.box([-.035, .426, .325], [.035, .551, .53], porcelain);
    s.box([-.039, .437, .386], [.039, .54, .426], post);
  });
}
