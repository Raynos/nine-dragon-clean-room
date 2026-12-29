// The pier divides the two cookshop windows. Carry the order round the
// outside of the stone, always high enough to get under the cord.
import { trainAt } from '../../../districts/kitchen-line/empty-stop-rail';
import { FOOT } from '../../../districts/kitchen-line/card';
import type { Shape, V3 } from '../../../look/parts/shape';
import { BARE, BRASS, DARK, WOOD, wire } from '../../../look/things/make';
import type { Scenery } from '../scenery';
import { site } from './places';
import { EMPTY } from './supper';
import { cord, jade, red, slip, white } from './ware';

// Run outside the 2.3 m canvas. The last pulley faces back into the
// square so the stop board clears the striped skirt and the house wall.
const route: V3[] = [
  [-179,2.53,1.12], [-182.76,2.57,1.12], [-184.7,2.49,3.28], [-184.7,2.46,4.91],
];
const sag = .093;
export function paper(t: number) {
  const n = Math.max(0,Math.min(1,t))*3;
  const i = Math.min(2, Math.floor(n)), v = n-i, a = route[i]!, b = route[i+1]!;
  const x = a[0]+v*(b[0]-a[0]), y = a[1]+v*(b[1]-a[1])-4*v*(1-v)*sag, z = a[2]+v*(b[2]-a[2]);
  return { x, y: FOOT+y, z, turn: Math.PI+Math.min(1,Math.max(0,n-1))*Math.PI/4 };
}

function punched(s: Shape) {
  // Leave two actual holes in the ticket. At the west board the centre
  // covers a lamp-coloured stop but the ends show through.
  const sheet = (left: number, right: number, top: number, low: number) =>
    s.box([left,low,-.007],[right,top,.007],slip);
  sheet(-.366,.366,-.037,-.132);
  sheet(-.366,.366,-.222,-.316);
  for (const [a,b] of [[-.366,-.285],[-.194,.194],[.285,.366]] as const) sheet(a,b,-.131,-.223);
  s.box([-.268,-.289,.007],[.253,-.264,.013],red);
  for (const x of [-.288,.253]) s.box([x,-.112,.006],[x+.031,-.072,.011], jade);
  s.tube([[0,.019,-.01],[0,.021,.038],[0,-.103,.044]],.025,BRASS,6,true);
  s.tube([[0,-.172,.009],[0,-.172,.015]],.033,red,9,true);
}

export function slipWay(street: Scenery) {
  const at = { x: -179, y: FOOT, z: 1.12 };
  street.add(site, at, s => {
    const local = ([x,y,z]: V3): V3 => [x-at.x,y,z-at.z];
    for (let i=1; i<route.length; i++) wire(s,local(route[i-1]!),local(route[i]!),sag,.009,cord);
    for (const p of route) {
      const [x,y,z] = local(p);
      s.tube([[Math.max(-3.21,x),y+.137,Math.max(2.59,z)],[x,y+.084,z],[x,y,z]],.024, WOOD, 6);
      s.tube([[x,y+.1,z],[x,y,z]],.037,BRASS,7,true);
    }
    s.at([-184.62-at.x,2.199,4.99-at.z],-135,()=>{
      s.box([-.501,-.238,-.047],[.501,.246,.011],WOOD,{top:BARE});
      s.box([-.463,-.205,.011],[.463,.236,.033],jade);
      for (const x of [-.239,0,.239]) {
        s.tube([[x,.084,.031],[x,.084,.049]],.059,white,10,true);
        s.box([x-.077,-.118,.032],[x+.077,-.091,.044],BRASS);
      }
      // Clock, blank and ladle, in the same order as the paper and the choice.
      s.tube([[-.239,-.087,.044],[-.239,-.03,.044],[-.18,-.042,.044]],.01,DARK,5);
      s.tube([[.229,-.063,.045],[.28,.021,.045]],.012,BARE,5);
      s.tube([[.222,-.066,.045],[.222,-.066,.057]],.029,BARE,7,true);
    });
  }, {range:25}).name='kitchen/slip line';
  street.add(site, at, punched, { range: 22, change(g,t) {
    const order = street.life.read(EMPTY), step = order?.step;
    const crossed = order && step !== 'flame' && step !== 'boil';
    const travel = order?.step === 'punch' ? Math.min(1,(t-order.updated)/4.8) : crossed ? 1 : 0;
    const p = paper(travel), wash = trainAt(street.o.game.hero)?.wash(p.x) ?? 0;
    g.position.set(p.x,p.y,p.z);
    g.rotation.y=p.turn;
    // Let the two holes settle over their studs once the paper docks.
    g.rotation.z=(.046*Math.sin(t*3)+wash*.42)*Math.min(1,(1-travel)*8);
  } }).name='kitchen/punched slip';
}
