// The pot is heated over the charcoal tray. The reed goes in on one
// side of the hinge. The sliced lead stays out on a clean patch of cloth.
import type { Wear } from '../../../../pages/one/stage';
import { east } from '../../../districts/west-market/where';
import { steamMesh } from '../../../look/parts/steam';
import { BRASS, WOOD, can, turned, wire } from '../../../look/things/make';
import { stands } from '../../city/now';
import type { Scenery } from '../scenery';
import { BASKET } from './basket';
import { band, blue, coal, dark, ink, lead, pale, red, rice, table } from './reed';
import { pakAway } from './rounds';
import { road } from './stops';

const market='west-market';
const foot=road(8.15,-9.755,-.05);
const face=east(8.15), turn=face*Math.PI/180, sn=Math.sin(turn), cs=Math.cos(turn);
const pot={x:foot.x-cs*.223, y:foot.y+1.036, z:foot.z+sn*.223};
export function bench(street:Scenery){
  const order=()=>street.life.read(BASKET);
  const steaming=()=>order()?.step==='wrap';
  const hot=()=>steaming() || street.o.visit.hour>=5 && street.o.visit.hour<22;
  street.add(market,foot,s=>{
    table(s,.853,.592);
    // Footing stays deep in the dark, even seen up the hill. The lighter
    // circles are where two heavy frames sheltered the wall from rain.
    for(const x of [-.756,.753]){
      s.box([x-.139,-.014,-.449],[x+.129,.191,-.168],ink);
      s.box([x-.053,.175,-.393],[x+.055,2.248,-.294],WOOD);
      s.tube([[x,1.726,-.351],[x,2.166,.581]],.039,dark,6);
      band(s,[x,1.449,-.348],.067,pale);
    }
    for(let i=0;i<10;i++){
      const y=i*.211;
      s.box([-.816,y,-.486],[.826,y+.205,-.437],i%3?dark:WOOD);
    }
    for(const x of [-.48,.475]){
      s.tube([[x-.19,1.624,-.419],[x-.191,1.104,-.419],[x,1.061,-.419],
        [x+.193,1.112,-.419],[x+.187,1.602,-.419]],.032,WOOD,5);
      s.box([x-.039,1.692,-.436],[x+.036,1.747,-.241],ink);
    }
    for(let i=0;i<6;i++){
      const x=-.925+i*.307;
      s.box([x,2.182,-.486],[x+.319,2.225,.714],i%2?blue:ink);
      s.box([x,2.103-i%3*.027,.683],[x+.299,2.203,.716],i===1?red:blue);
    }
    wire(s,[-.747,2.112,.484],[.746,2.105,.484],.157,.012,pale);
    for(let i=0;i<6;i++){
      const x=-.642+i*.111;
      s.tube([[x,1.63,.494],[x-.013,2.124,.475]],.013,i%2?rice:pale,5);
      s.tube([[x-.034,1.712,.498],[x+.037,1.721,.496]],.009,red,5);
    }
    for(const x of [-.643,.152]){
      s.box([x-.071,.592,-.183],[x+.076,.777,.194],ink);
      s.box([x-.061,.775,-.194],[x+.064,.81,.203],dark);
    }
    s.box([-.554,.595,-.173],[.053,.636,.184],ink);
    // Wok and lapped cane steamer.
    turned(s,[-.223,.703,0],[[0,0],[.174,.03],[.281,.102],[.28,.128],[.254,.141]],lead,12);
    for(let i=0;i<4;i++){
      const y=.829+.053*i;
      turned(s,[-.223,y,0],[[.227,0],[.241,.022],[.238,.051],[.21,.049]],i===2?dark:pale,12);
    }
    s.box([.252,.596,-.219],[.746,.608,.243],blue);
    for(let i=0;i<4;i++){
      const x=.474+i*.058;
      s.box([x,.609,.166],[x+.039,.617,.219],rice);
    }
    for(const x of [.259,.683])s.box([x-.029,.164,-.162],[x+.029,.471,.173],WOOD);
    for(let i=0;i<4;i++){
      const z=i*.075-.114;
      s.tube([[.207,.256,z],[.368,.237,z],[.703,.251,z]],.025,pale,5);
    }
  },{face}).name='market/pak';
  street.add(market,pot,s=>{
    turned(s,[0,0,0],[[.248,0],[.249,.025],[.112,.071],[0,.078]],pale,12);
    s.tube([[-.056,.061,0],[-.056,.132,0],[.056,.132,0],[.056,.069,0]],.019,dark,5);
  },{face,change(g,t){
    const raised=steaming() ? .111 : hot() ? .008+.008*Math.sin(t*8) : 0;
    g.position.y=pot.y+raised;
    g.rotation.z=steaming() ? .273 : 0;
  }}).name='market/steamer';
  street.add(market,foot,s=>{
    for(let i=0;i<7;i++){
      const x=-.49+i*.073;
      s.box([x,.635,.109],[x+.059,.67+(i%3)*.013,.16],i%3?red:coal);
    }
  },{face,change:hot}).name='market/hot-coals';
  // Loaned out while Pak visits the lower house. He carries the seal
  // inside when he gets back, leaving the clean pad on the bench.
  street.add(market,foot,s=>{
    s.box([.261,.609,.089],[.421,.679,.218],BRASS,{bevel:.011});
    turned(s,[.34,.672,.148],[[.055,0],[.028,.057],[.049,.106],[.046,.141],[0,.147]],dark,8);
    s.box([.263,.706,.051],[.415,.824,.082],rice);
    for(let i=0;i<3;i++){
      const x=.297+i*.03;
      s.box([x,.719,.081],[x+.018,.773+i*.018,.091],i===2?red:ink);
    }
    s.tube([[.344,.819,.076],[.328,.828,.114],[.324,.798,.153]],.009,red,5);
  },{face,change:(_g,_time,hour)=>pakAway(hour)}).name='market/loan-stamp';
  street.add(market,foot,s=>{
    s.tube([[-.317,1.029,-.116],[-.263,1.112,.099],[-.16,1.156,.231],[.16,1.174,.214]],.022,dark,6);
    for(let i=0;i<5;i++){
      const x=i*.034;
      s.tube([[x,1.147,.202],[x,1.196,.233]],.019,i===3?lead:rice,5);
    }
  },{face,change:steaming}).name='market/soft-reed';
  street.add(market,foot,s=>{
    can(s,[.373,.609,.015],.073,.021,lead,8);
    s.tube([[.416,.628,.012],[.649,.638,-.098]],.024,lead,5);
    s.box([.623,.621,-.127],[.693,.659,-.076],BRASS);
    s.tube([[.232,.741,-.211],[.338,.924,-.163],[.646,.864,-.129],[.714,.624,-.153]],.031,dark,7);
    for(let i=0;i<3;i++){
      const x=.514+i*.025;
      s.tube([[x,.861,-.136],[x,.919,-.154]],.015,i===1?rice:red,5);
    }
  },{face,change:()=>!!order()?.result || order()?.load==='lead' || order()?.load==='brass' || order()?.load==='handles'}).name='market/spoon';

  // Reuse the city noise and a single local plume. The warm sample is
  // measured on the charcoal bed. It adds no light to the district.
  const {o}=street,noise=(o.game as {screen?:{wear?:Wear}}).screen?.wear?.dirt.noise;
  if(!noise)return;
  const steam=steamMesh([{at:[0,0,0],wide:.231,high:.773,thick:.75}],
    [{at:[0,-.36,.135],colour:[.97,.51,.29],power:3,reach:1.6,kind:'room',inside:true}],noise);
  const {mesh}=steam;
  mesh.position.copy(pot);mesh.visible=false;
  o.game.scene.add(mesh);
  street.each(t=>{
    mesh.visible=hot() && !o.film && stands(market) && o.near(pot,19);
    if(!mesh.visible)return;
    steam.time.value=t;
    mesh.scale.y=(steaming()?1.17:.55)+.095*Math.cos(t*1.6);
  });
  street.onEnd(()=>{
    mesh.removeFromParent();mesh.geometry.dispose();
    for(const mat of Array.isArray(mesh.material)?mesh.material:[mesh.material])mat.dispose();
  });
}
