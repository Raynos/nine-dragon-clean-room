// A second pan outside Uncle Fook’s existing door. All the hinges lie on
// the first terrace. The door, kettle, other stair and lamp winch stay open.
import { STANDS } from '../../../districts/kitchen-line/where';
import { TO } from '../../../districts/rope-street/where';
import { BRASS, WOOD, can, plain, turned } from '../../../look/things/make';
import type { Scenery } from '../scenery';
import { BASKET } from './basket';
import { basket, blue, coal, dark, ink, lead, pale, red, rice, table } from './reed';
import { pull } from './pull';
import { instruments, stove } from './stops';

const rope = 'rope-street', kitchen = 'kitchen-line';
const hot = plain([1.451,.35,.065], {wet:.42});
export function porch(street: Scenery): void {
  const read = () => street.life.read(BASKET);
  const privatePan = () => read()?.choice === 'low';
  const weighing = () => privatePan() || ['quiet','match'].includes(read()?.step ?? '');
  const face = TO.east, foot = instruments.low;
  street.add(rope, foot, s => {
    // A dark strip under the awning, the ash pan, and the roots where the
    // light of the cooker catches eight courses of the wall behind it.
    for (let i = 0; i < 8; i++) {
      const y = i*.21;
      s.box([-1.139,y,-.444],[1.127-i%3*.019,y+.199,-.411],
        i%3 === 0 ? WOOD : dark);
    }
    for (const x of [-.974,.962]) {
      s.box([x-.049,0,-.347],[x+.049,2.238,-.289],WOOD);
      s.tube([[x,1.7,-.324],[x,2.21,.314]],.039,ink,5);
    }
    s.box([-1.131,2.186,-.39],[1.137,2.24,.341],blue);
    for (let i=0;i<6;i++) {
      const x=-1.127+i*.377;
      s.box([x,2.014+i%3*.011,.282],[x+.368,2.217,.318],i%2?blue:rice);
    }
    turned(s,[.741,0,.039],[[.235,0],[.241,.127],[.217,.361],[.232,.4]],ink,10);
    turned(s,[.741,.391,.039],[[.131,0],[.236,.147],[.24,.205],[.196,.205],[.19,.184],[0,.185]],lead,10);
    can(s,[.741,.592,.039],.244,.038,ink,10);
    can(s,[.741,.621,.039],.055,.064,dark,8);
    s.tube([[.739,.492,.036],[.899,.74,.036],[.931,.758,.036]],.024,WOOD,6);
    s.box([-.958,.591,-.293],[.36,.702,-.001],dark);
    for (let i=0;i<3;i++) can(s,[-.698+i*.211,.701,-.113],.091,.065, i===2?blue:rice,8);
    s.tube([[-.92,1.68,-.267],[-.58,1.49,-.244],[.362,1.531,-.286]],.014,pale,5);
    for (let i=0;i<6;i++) {
      const x=-.685+i*.173;
      s.box([x,1.307+i%3*.022,-.215],[x+.139,1.54,-.201],i===5?red:rice);
    }
  }, {face}).name = 'market/fook';
  // Charcoal glows through a window in the stove, including during cuts.
  street.add(rope, foot, s => {
    s.box([.629,.087,.251],[.844,.248,.281],hot,{bevel:.013});
    for (let i=0;i<5;i++) {
      const x=.647+i*.04;
      s.box([x,.11,.277],[x+.027,.156+i%3*.035,.285],i%2?coal:red);
    }
  }, { face, change(g,time) { g.scale.y = .962 + Math.sin(time*5)*.035; } }).name='market/embers';
  street.add(rope, foot, s => {
    table(s,.456,.706);
    s.box([-.325,.704,-.147],[.303,.751,.262],blue);
    s.tube([[-.354,.804,.221],[.356,.804,.221]],.026,BRASS,6);
    for(let i=-3;i<=3;i++) {
      const x=i*.1;
      s.box([x-.006,.755,.228],[x+.006,.798,.242],i?rice:red);
    }
    basket(s,[0,.759,-.039],'pair');
    s.box([-.343,.327,.192],[.34,.517,.224],blue);
    for(const x of [-.16,.16]) s.box([x-.047,.35,.221],[x+.047,.511,.236],rice);
  }, {face, change: weighing}).name='market/second-weighing';
  const pin=street.add(rope, foot, s => {
    s.box([-.044,.771,.185],[.044,.864,.257],lead,{bevel:.008});
    s.box([-.007,.769,.253],[.007,.884,.267],rice);
  }, {face, change(g) {
    if(!weighing())return false;
    const f = street.hand(BASKET)?.fraction ?? (read()?.step === 'quiet' ? 5/6 : .5);
    const offset = .6*(f-.5), a=face*Math.PI/180;
    g.position.x=foot.x+Math.cos(a)*offset;
    g.position.z=foot.z-Math.sin(a)*offset;
  }});
  pin.name='market/second-pin';
  pull(street,'low',pin);

  const shelf = stove(1.83,.35), turn = STANDS[0].turn;
  for (const low of [true,false]) street.add(kitchen,shelf,s=>{
    // One tag on a full hamper, or a pair of check tokens laced through
    // opposite handles. A witness can read the difference from behind it.
    for(const z of [-.158,.163]) s.box([-.225,.083,z-.035],[.21,.326,z+.035],WOOD);
    s.box([-.266,.301,-.227],[.269,.349,.227],dark);
    basket(s,[0,.349,0],low?'pair':'tag');
    for(const x of [-.135,.135]){
      const w = low ? .045 : .024;
      s.box([x-w,.117,.201],[x+w,.293,.22], low?blue:BRASS);
    }
  }, {face:turn, change:() => read()?.choice === (low?'low':'public')}).name='market/kitchen-'+(low?'tokens':'plate');

  // A lit oil cup at the kitchen remains useful when the electric signs go out.
  street.add(kitchen,shelf,s=>{
    can(s,[0,.071,-.26],.061,.097,dark,8);
    can(s,[0,.168,-.26],.042,.078,coal,6);
  }, {face:turn, change:(_g,_time,h)=>!!read()?.result && (h < 6 || h >= 18)}).name='market/kitchen-wick';
}
