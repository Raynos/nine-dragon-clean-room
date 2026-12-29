import type { Shape, V3 } from '../../../look/parts/shape';
import { BRASS, WOOD, wire } from '../../../look/things/make';
import { unlit } from '../../public/away';
import type { Scenery } from '../scenery';
import { edge, enamel, ink, metal, pale, panel, red, sheet, ticket } from './metal';
import { crown, stencil } from './cuts';
import { STUB } from './stub';

const street = 'station-road';
// Street measurements in city metres, relative to y = 250. The cabinet
// stands on the raised verge at 250.22, with a top at 252.57.
const pole = {x:183.498,y:250,z:13.415}, clock = {x:179.337,y:250,z:4.694};
const board = {x:185.588,y:250,z:17.08}, paper = {x:188.845,y:250,z:24.022};
const facing = -65.747;

function tickets(s: Shape) {
  // Bundle the adjacent sign with the post, including its reverse face.
  const dx=board.x-pole.x,dz=board.z-pole.z,a=facing*Math.PI/180;
  s.at([dx*Math.cos(a)-dz*Math.sin(a),2.829,dz*Math.cos(a)+dx*Math.sin(a)],14,()=>crown(s));
  s.at([0,1.13,.183],0,()=>{
    panel(s,.37,.224);
    s.box([-.33,-.234,-.21],[.33,-.207,.103],metal);
    for(const x of [-.244,.244]) s.box([x-.018,-.259,-.21],[x+.018,-.218,.103],enamel);
    for(const i of [-1,0,1])ticket(s,-.147,.061+.009*i,.032+.012*i,1,i===1?pale:sheet);
    ticket(s,.143,.059,.05,-1,pale);
    for(const x of [-.15,.15]) s.box([x-.096,-.15,.02],[x+.096,-.127,.03],red);
  });
  // The punch hangs on its own chain. Two half-moon clippings fall into the lip.
  wire(s,[.33,1.284,.21],[.421,.982,.221],.086,.006,metal);
  s.tube([[.412,.92,.219],[.421,1.074,.216]],.023,red,7,true);
  s.tube([[.368,.933,.221],[.441,.936,.223]],.02,BRASS,7,true);
}

function pasteMarks(s: Shape) {
  // The low stone parapet here tops out at 251.35. Both clamps return behind it.
  for(const x of [-.53,.53]){
    s.box([x-.035,.625,.018],[x+.035,2.346,.097],enamel);
    s.tube([[x,.764,.105],[x,.764,-.01]],.031,metal,7,true);
    s.box([x-.036,1.34,-.204],[x+.036,1.385,.102],metal);
    s.box([x-.037,1.187,-.213],[x+.037,1.36,-.174],ink);
  }
  s.at([0,1.739,.156],0,()=>panel(s,.72,.576));
  // Earlier paste is darker at the bottom. The latest sheet has torn at
  // uneven depths along a row of old tack holes, showing yesterday's red.
  s.box([-.636,1.246,.18],[.638,2.219,.19],red);
  for(let i=0;i<9;i++){
    const x=-.626+.138*i, y=1.267+((7*i+3)%11)*.017;
    s.box([x,y,.191],[x+.136,2.197,.199],i%4===1?sheet:pale);
    const a: V3=[x,y,.199], b: V3=[x+.136,y,.199];
    s.quad(a,b,[x+.128,y-.042,.231],[x+.031,y-.083,.25],sheet);
  }
  s.box([-.584,2.013,.2],[.565,2.133,.21],red);
  for(let i=0;i<3;i++){
    const x=-.378+i*.378;
    s.box([x-.144,1.507,.201],[x+.144,1.883,.214],ink);
    for(let k=0;k<i+1;k++)s.box([x-.03*i+k*.06-.014,1.552,.217],[x-.03*i+k*.06+.014,1.8,.226],edge);
    s.tube([[x,1.94,.201],[x,1.94,.229]],.024,metal,8,true);
  }
  s.box([-.247,2.189,.086],[.247,2.281,.237],metal);
  s.at([0,2.438,.292],0,()=>stencil(s,2));
  s.box([-.62,1.423,.214],[.62,1.469,.247],BRASS);
  s.box([-.702,1.145,-.04],[.699,1.194,.292],WOOD);
}

function rest(s: Shape) {
  // Face the clock's two signs along the road.
  s.at([0,2.012,0],90,()=>{
    s.box([-.09,-.097,-.431],[.09,.097,.431],metal);
    for(const e of [-1,1])s.at([0,0,.48*e],e<0?180:0,()=>stencil(s,1));
  });
  // Sleeve around the existing clock. It still shows on both sides.
  for(const y of [.86,1.67]) s.tube([[0,y,0],[0,y+.049,0]],.153,metal,9,true);
  s.at([0,1.32,.16],0,()=>panel(s,.28,.397));
  s.box([-.204,.976,.181],[.201,1.633,.193],sheet);
  for(let i=0;i<5;i++){
    const y=1.17+i*.073;
    s.box([-.162,y,.194],[.117+.014*(i%3),y+.026,.2],i===3?red:ink);
  }
  s.tube([[-.172,1.064,.228],[.176,1.064,.228]],.046,pale,9,true);
}

export function papers(place: Scenery) {
  place.add(street,pole,tickets,{face:facing,range:32}).name='the two halves';
  place.add(street,clock,rest,{face:facing,range:30}).name='last wet sheet';
  place.add(street,paper,pasteMarks,{face:-67.519,range:38}).name='torn notices';
  place.add(street,paper,s=>{
    s.box([-.17,1.409,.252],[.17,1.526,.277],enamel);
    s.box([-.011,1.517,.257],[.011,1.958,.279],red);
    ticket(s,0,1.683,.281,1,sheet);
    s.tube([[0,1.943,.268],[0,1.943,.316]],.036,edge,9,true);
  },{face:-67.519,range:34,change(g){
    const order=place.life.read(STUB), hand=place.hand(STUB);
    const slot=hand?.value ?? (order && !['clock','paste'].includes(order.step) ? 1 : 0);
    const u=(slot-1)*.378;
    g.position.x=paper.x+.3824*u;
    g.position.z=paper.z+.924*u;
  }}).name='notice slide';

  // Manual departure slats stay readable through a power cut.
  place.add(street,board,s=>{
    s.box([-1.14,1.274,.25],[1.14,1.815,.276],WOOD);
    for(let i=0;i<7;i++){
      const x=-.941+i*.313;
      s.box([x-.142,1.292,.278],[x+.142,1.796,.293],i===5?red:pale);
      s.box([x-.116,1.621,.294],[x+.093,1.718,.303],ink);
      s.box([x-.095,1.422,.294],[x+.05,1.463,.305],enamel);
      s.tube([[x,1.748,.291],[x,1.748,.317]],.014,metal,6,true);
    }
  },{face:-51.747,range:32,change(g,t){
    if (!unlit(place.o.visit,street)) return false;
    g.rotation.x=.012*Math.sin(.75*t);
    return true;
  }}).name='manual departures';
}
