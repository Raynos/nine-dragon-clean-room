import type { Shape } from '../../../look/parts/shape';
import { BRASS, WOOD } from '../../../look/things/make';
import type { Scenery } from '../scenery';
import { edge, enamel, ink, metal, pale, red, sheet, ticket } from './metal';
import { answer } from './stub';

const board={x:185.588,y:250,z:17.08};
const facing=-51.747;
// On the apprentice circuit's outside bracket, below both needles. The
// played radio and the supply cart have no interaction or mesh here.
const receiver={x:71.796,y:216.523,z:-163.884};
const wall={x:95.168,y:251.794,z:-103.059};

function tabs(s: Shape) {
  for(const i of [-1,1]){
    const x=i*.093;
    s.box([x-.078,-.124,0],[x+.078,.106,.014],i>0?pale:sheet);
    s.box([x-.063,-.08,.014],[x+.067,-.037,.019],red);
    s.tube([[x,.074,.014],[x,.074,.023]],.018,ink,7,true);
    s.tube([[x,.073,.026],[x-.01,.161,.001],[x,.207,-.024]],.006,metal,5);
  }
}

function programme(s: Shape) {
  s.box([-.702,-.122,.065],[.672,-.083,.351],WOOD);
  for(const x of [-.61,.58])s.tube([[x,-.104,.31],[x,-.35,0]],.014,BRASS,6);
  for(let i=0;i<5;i++){
    const x=-.536+i*.195;
    s.box([x-.106,-.084,.079+i*.019],[x+.117,.067+i*.026,.092+i*.019],i%2?pale:sheet);
    s.box([x-.076,.012+i*.026,.092+i*.019],[x+.061,.04+i*.026,.097+i*.019],red);
  }
  s.at([.43,-.019,.178],0,()=>ticket(s,0,0,0,1,pale));
}

function radio(s: Shape) {
  programme(s);
  s.box([-.347,-.081,.203],[.341,.282,.341],enamel,{bevel:.018});
  s.box([-.323,.014,.337],[.116,.252,.358],ink);
  for(let i=0;i<6;i++){
    const y=.027+i*.039;
    s.box([-.309,y,.354],[.104,y+.016,.366],metal);
  }
  s.box([.155,.157,.342],[.306,.221,.349],sheet);
  s.box([.238,.162,.348],[.248,.217,.356],red);
  for(const x of [.18,.287])s.tube([[x,.052,.34],[x,.052,.382]],.041,edge,9,true);
  s.tube([[.291,.262,.267],[.371,.468,.29],[.535,.588,.294]],.008,BRASS,6);
}

export function marked(street: Scenery) {
  const from=()=>answer(street.life);
  street.add('station-road',board,s=>{
    s.at([.643,.948,.249],0,()=>{
      s.box([-.397,-.24,-.088],[.397,.24,.006],WOOD);
      s.box([-.364,-.221,.004],[.365,.224,.019],sheet);
      for(const side of [-1,1])for(let i=-2;i<=2;i++){
        const x=i*.128,y=side*.108;
        s.box([x-.043,y-.071,.018],[x+.044,y+.069,.033],i===1?red:ink);
        s.box([x-.041,y-.071,.031],[x+.042,y-.049,.046],metal);
      }
    });
  },{face:facing,range:30,change:()=>from().tower==='table'}).name='original seat chart';
  street.add('station-road',board,s=>{
    s.at([.643,.948,.24],0,()=>{
      s.box([-.213,.176,-.122],[.213,.211,.003],BRASS);
      tabs(s);
    });
  },{face:facing,range:30,change:()=>from().tower==='shelf'}).name='returned tags';
  street.add('hum-stair',wall,s=>{
    s.box([-.339,-.446,-.142],[.369,.41,.001],enamel);
    s.box([-.308,-.408,0],[.336,.379,.013],sheet);
    s.at([0,.131,.013],0,()=>tabs(s));
    for(let i=0;i<3;i++){
      s.box([-.201+.119*i,-.342,.012],[-.077+.119*i,-.278+.086*i,.028],red);
    }
  },{face:-79.115,range:34,change:()=>from().family==='punch'}).name='punched stair';
  street.add('hum-street',receiver,programme,{face:180,range:28,change:()=>from().family==='punch'}).name='programme delivery';
  street.add('hum-street',receiver,radio,{face:180,range:28,change:()=>from().family==='hatch'}).name='late shift radio';
}
