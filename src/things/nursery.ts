// Low, soft plants on a roof that people can still cross. Write the growing
// tips into the same two-sided sheet as the washing. Only the tips have give.
// The stiff control on the post must never move with the test shoot.
import type { V3 } from '../look/parts/shape';
import { dice } from '../look/stand/street';
import type { RGB } from '../look/things/make';
import { Cloth } from './cloth';

const SPRING: readonly RGB[] = [[.12,.329,.075], [.274,.491,.097], [.095,.288,.162], [.52,.575,.092]];
const COOL: readonly RGB[] = [[.042,.226,.156], [.078,.369,.235], [.264,.449,.126], [.478,.626,.18]];
const BLOOM: readonly RGB[] = [[.951,.62,.12], [.86,.176,.104], [.992,.837,.511]];

// A folded blade across the light, with an ochre or pale underside at the
// curled tip. All roots are pinned. The next level keeps the same clumps.
export class Nursery {
  readonly leaves = new Cloth();
  constructor(private readonly seed: number) {}

  private blade(root: V3, angle: number, length: number, high: number, wide: number,
    hue: RGB, bend: number, loose = 1): void {
    const c = Math.cos(angle), s = Math.sin(angle);
    const dot = (along: number, across: number, up: number, value: number, give: number) => {
      const x = along*length, z = across*wide;
      return this.leaves.point({ at: [root[0]+x*c-z*s, root[1]+up, root[2]+x*s+z*c],
        u: x+root[0], v: z+root[2], shade: value, wet: .28, loose: give*loose });
    };
    this.leaves.lit = { is: 'goods', plain: true, hue };
    const base = dot(0,0,0,.4,0), left = dot(.49,-1,high*.7,.67,.21),
      tip = dot(1,bend,high,1,.83), right = dot(.51,1,high*.75,.94,.24);
    const rib = dot(.54,0,high*.8+wide*.37,.92,.22);
    this.leaves.tri(base, right, rib);
    this.leaves.tri(rib, right, tip);
    this.leaves.tri(base, rib, left);
    this.leaves.tri(left, rib, tip);
  }

  bunch(root: V3, radius: number, i: number, flower = false, direction = 0): void {
    const r = dice(113+this.seed*113+i*563), colour = (this.seed+i)%3 === 1 ? COOL : SPRING;
    const buds = 8;
    const phase = r()*Math.PI*2, h = radius*(.59+.26*r());
    for (let k=0; k<buds; k++) {
      const a = phase+k*2.4, folded = k%3 === 1;
      this.blade(root, a-.32*Math.sin(a-direction), radius*(folded ? .58 : .94)*(.68+.35*r()),
        h*(folded ? 1.19 : .5+r()*.42), radius* .132*(1+r()*.33),
        colour[(k+i)%4]!, .9*r()-.45, .74);
    }
    if (!flower) return;
    const bud: V3 = [root[0]+.07*radius,root[1]+h,root[2]];
    this.blade(root,0,radius*.07,h,.012,colour[2]!,0,.16);
    for (let n=0; n<5; n++)
      this.blade(bud,phase+n*2.51,radius*.28,.035,radius*.105,BLOOM[(i+this.seed)%3]!,0,.29);
  }

  /** One real stem hangs down the outside edge. Alternate pairs of leaves
   * meet it at a joint, instead of a row of disconnected green cards. */
  hanging(x: number, top: number, lip: number, length: number): V3[] {
    const line: V3[] = [[x,top-.01,lip-.12],[x,top+.013,lip+.013]];
    for (let k=0; k<6; k++) {
      const q: V3 = [x+Math.sin(k*1.1)*.044,top-length*(k+1)/6,lip+.036];
      line.push(q);
      this.blade(q,k%2 ? .36:2.82,.164-k*.011,-.072,.056,COOL[k%4]!,0,.49);
    }
    return line;
  }

  /** Two neighbouring cuttings in the same light, one trained and tied. */
  trial(root: V3, length: number, angle: number, tied: boolean): V3[] {
    const nodes: V3[] = [root];
    for (let k=1; k<=5; k++) {
      const lean = tied ? .004 : length*.39*(k/5)**2;
      const node: V3 = [root[0]+lean*Math.cos(angle),root[1]+length*k/5,root[2]+lean*Math.sin(angle)];
      nodes.push(node);
      this.blade(node,angle+(k%2?-.8 : .8),.19,.118,.063,SPRING[(k+1)%4]!,0,tied ? 0 : .75);
    }
    return nodes;
  }
}
