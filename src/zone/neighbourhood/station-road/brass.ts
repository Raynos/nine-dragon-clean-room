// The road faces west. In the hall a traveller sees south to their right.
// Every point below is on a named face of the original station in station.ts.
import type { Shape } from '../../../look/parts/shape';
import type { Scenery } from '../scenery';
import { BOARD, PUNCH } from './jobs';
import { edge, enamel, ink, metal, pale, panel, red, sheet, ticket } from './metal';

const road='station-road';
const front={x:189.659,y:252.884,z:13.4}, column={x:193.075,y:252.884,z:11.9};
const roof={x:187.088,y:259.627,z:16.641};

// Pierced brass. Four square holes are cut between the lower and upper strips.
function sign(s:Shape){
  for(const j of [-1,1])s.box([-.235,j*.073-.026,0],[.117,j*.073+.026,.039],edge);
  for(let i=0;i<5;i++){
    const x=-.234+i*.079;
    s.box([x,-.05,0],[x+.033,.05,.039],metal);
  }
  s.tube([[.064,.146,.024],[.213,0,.024],[.064,-.146,.024]],.031,edge,5,true);
  s.tube([[-.21,0,0],[-.21,0,.061]],.021,enamel,7,true);
}

function press(s:Shape) {
  // Wrap the last upright on the back of the nine-metre name sign. The
  // short arm reaches along the canopy, never into the grapple's landing.
  s.box([-.424,.592,-.071],[.11,.73,.059],enamel);
  s.box([-.428,.42,-.064],[-.347,.79,.087],metal);
  s.box([-.557,.387,.069],[-.217,.426,.25],metal);
  s.box([-.503,.509,.062],[-.275,.557,.186],enamel);
  s.tube([[-.365,.436,.147],[-.365,.638,.147]],.026,edge,7,true);
  s.tube([[-.368,.614,.144],[-.36,.718,.188],[-.145,.818,.208]],.023,red,6,true);
  for(let i=0;i<3;i++)ticket(s,-.394+.075*i,.214,.075,1,i===1?sheet:pale);
  for(const u of [-.39,-.255])s.tube([[u,.266,.06],[u,.39,.061]],.006,edge,5);
}

export function brass(street:Scenery){
  street.add(road,front,s=>{
    s.at([0,0,0],-90,()=>{
      s.box([-.23,-.164,-.063],[.23,.163,.013],enamel);
      for(const x of [-.196,.184])s.tube([[x,0,0],[x,0,.067]],.016,metal,6);
      // Three marks towards the high ring.
      for(let i=0;i<3;i++) s.box([-.144+i*.031,.247+i*.241,-.054],[.144-i*.031,.299+i*.241,.009],edge);
    });
    s.at([column.x-front.x,0,column.z-front.z],-90,()=>{
      s.box([-.452,-.27,-.103],[.452,.264,.006],ink);
      for(const y of [-.192,.192])s.box([-.426,y-.014,.004],[.426,y+.014,.041],metal);
      for(const x of [-.21,0,.21])s.tube([[x,0,.001],[x,0,x>0?.067:.03]],.018,edge,6,true);
      s.box([.041,-.144,.008],[.295,.139,.014],sheet);
    });
    s.at([196.529-front.x,254.223-front.y,11.9-front.z],-90,()=>{
      panel(s,.54,.267);
      for(let i=0;i<4;i++){
        const x=-.434+i*.209,y=-.173+.093*i;
        s.box([x,y,.02],[x+.212,y+.045,.046],pale);
        s.box([x+.178,y+.031,.02],[x+.214,y+.106,.046],pale);
      }
    });
    s.at([roof.x-front.x,roof.y-front.y,roof.z-front.z],90,()=>press(s));
  },{range:40}).name='station fittings';

  street.add(road,front,s=>s.at([0,0,.038],0,()=>sign(s)),{face:-90,range:30,change(g,t){
    const order=street.life.read(BOARD);
    if(order)return false;
    g.rotation.z=-.45+.025*Math.sin(t*2.3);
    return true;
  }}).name='loose arrow';
  street.add(road,column,s=>s.at([0,0,.054],0,()=>sign(s)),{face:-90,range:29,change(g){
    const order=street.life.read(BOARD);
    if(!order)return false;
    const moving=street.hand(BOARD);
    g.position.z=column.z+.21*((moving?.value??(order.step==='socket'?1:2))-1);
  }}).name='shadow arrow';
  street.add(road,roof,s=>{
    ticket(s,-.407,.322,.097,1,pale);
    s.tube([[-.366,.329,.097],[-.366,.329,.115]],.019,red,8,true);
  },{face:90,range:21,change(g){
    const choice=street.life.read(PUNCH)?.choice;
    if(!choice)return false;
    g.position.z=roof.z+(choice==='cliff'?-.105:choice==='moon'?.105:0);
  }}).name='favourite stop';
}
