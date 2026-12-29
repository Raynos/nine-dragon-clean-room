// The existing pump, hull and counters have four different local zeros.
// Keep the work on those surfaces, including after their owners go home.
import { BARE, BLUE_RIM, BRASS, CHINA, DARK, INOX, STEEL, WOOD, ball, bowl, can, cloth, dyed, turned, worn } from '../../../look/things/make';
import type { Scenery } from '../scenery';
import { banks } from './banks';
import { cord, jade, red, returned, slip, soot, white } from './ware';

const skin=dyed([.091,.326,.081],{wet:.88});
const stripe=dyed([.44,.587,.074],{wet:.9});
const stream=dyed([.44,.78,.75],{wet:1});
export const lastPot=(h:number)=>h>=19&&h<22;

export function melon(street:Scenery) {
  const {id,p,face}=banks.melon;
  // The courtyard pump turns west. Its spout is at (-.144,.7,-.1)
  // above a .42 m stone lip, on the far side from Uncle Bing's hands.
  street.add(id,p,s=>{
    s.at([-.144,.42,-.1],0,()=>{
      turned(s,[0,0,0],[[.126,.001],[.143,.03],[.142,.061],[.132,.062],[.121,.027],[0,.027]],
        STEEL,14,{paints:[DARK,STEEL,INOX,STEEL,stream]});
      ball(s,[0,.126,0],.109,skin,12,.92);
      for(let i=0;i<9;i++)s.at([0,.126,0],i*40,()=>{
        s.tube([[.008,.094,.022],[.023,.06,.087],[.008,.005,.108],[-.014,-.05,.092],[.012,-.093,.035]],
          i%2?.009:.006,stripe,5);
      });
      s.tube([[.01,.215,.014],[.037,.246,.02],[.065,.234,0]],.009,WOOD,6,true);
      s.tube([[.04,.235,.012],[.081,.239,.031],[.118,.208,.041]],.018,skin,5,true);
    });
  },{face,range:15}).name='kitchen/cooling melon';
  street.add(id,p,s=>{
    s.tube([[-.144,.704,-.1],[-.144,.638,-.1]],.006,stream,5);
    for(const k of [0,.028,.055]) ball(s,[-.228,.581-k,-.177],.009,stream,5);
  },{face,range:12,change(g,t,h){
    g.position.y=p.y-.006*Math.sin(t*31);
    return h>=6 && h<19 && t%6.3<3.83;
  }}).name='kitchen/pump drip';
}

export function paint(street:Scenery) {
  const {id,p,face}=banks.paint;
  // The market boat is already raised .19 m on the meadow. The plank
  // crosses both sides at the broadest rib, 43 cm above its own origin.
  street.add(id,p,s=>{
    worn(s,[-.655,.424,-.155],[.662,.457,.138],BARE,WOOD,.016);
    can(s,[-.212,.457,.008],.117,.149,STEEL,14,red);
    s.tube([[-.315,.56,.014],[-.279,.707,.014],[-.149,.707,.014],[-.101,.56,.014]],.007,DARK,6);
    s.tube([[-.226,.58,-.013],[-.155,.807,-.101]],.018,BARE,6,true);
    for(const x of [-.574,.574]) {
      s.tube([[x,.463,-.054],[x,.951,-.067],[x,.951,1.352],[x,.456,1.352]],.017,WOOD,6,true);
      s.tube([[x,.542,-.064],[x,.302,-.062]],.022,cord,5,true);
    }
    // Three grease-pencil cuts and one clean stripe at the shadow edge.
    for(const x of [.108,.187,.244]) s.box([x,.457,-.126],[x+.014,.462,.021],soot);
    s.box([.342,.457,-.125],[.419,.464,.091],red);
    for(const [z,x,y] of [[0,.622,.424],[.417,.62,.429],[.833,.61,.439],[1.25,.581,.465]] as const) {
      s.box([-x-.008,y-.117,z-.054],[-x+.034,y,z+.054],slip);
      s.box([-x-.012,y-.093,z-.045],[-x+.025,y-.072,z+.045],red);
    }
  },{face,range:22}).name='kitchen/shade cuts';
  street.add(id,p,s=>{
    cloth(s,(u,v)=>[-.595+1.19*u,.972-.058*Math.sin(Math.PI*u)+.011*Math.sin(v*19),-.118+v*1.534],6,9,white,{stripes:jade});
    for(const x of [-.56,.56]) s.box([x-.011,.952,-.158],[x+.012,.976,1.435],jade);
  },{face,range:24,change:(_g,_t,h)=>h>=7&&h<17}).name='kitchen/paint shade';
  street.add(id,p,s=>{
    s.tube([[-.583,.972,-.076],[.587,.972,-.076]],.063,white,8,true);
    for(const x of [-.433,.309]) s.tube([[x,.972,-.16],[x,.972,.003]],.014,jade,6,true);
  },{face,range:19,change:(_g,_t,h)=>h<7||h>=17}).name='kitchen/rolled shade';
}

export function soup(street:Scenery) {
  const {id,p,face}=banks.soup;
  street.add(id,p,s=>{
    // The tea counter's rear rail is higher than the top. Clamp there
    // and leave the customer's edge clear for the existing meal.
    s.tube([[-.918,1.084,-.345],[-.918,1.682,-.32],[-.918,1.682,.142],[-.198,1.682,.142],[-.198,1.074,-.345]],.019,BRASS,6);
    can(s,[-.647,.996,.047],.216,.196,DARK,14,STEEL);
    can(s,[-.647,1.18,.047],.224,.021,INOX,14,slip);
    for(const x of [-.875,-.419])s.tube([[x,1.167,.116],[x,1.18,-.026]],.018,WOOD,5,true);
    bowl(s,[.187,.996,.021],.123,.094,CHINA,BLUE_RIM,14);
    returned(s,[.497,.995,.016],3);
  },{face,range:17}).name='kitchen/last pot';
  for(const [i,dx] of [-.664,-.477].entries()){
    const a=face*Math.PI/180;
    const eye={x:p.x+Math.cos(a)*dx+Math.sin(a)*.142,y:p.y+1.682,z:p.z-Math.sin(a)*dx+Math.cos(a)*.142};
    street.add(id,eye,s=>{
      s.tube([[0,-.059,-.043],[0,.026,-.023],[0,.026,.029],[0,-.35,.041]],.012,STEEL,6,true);
      s.tube([[0,-.073,.031],[0,-.196,.036]],.021,i?WOOD:red,7,true);
      bowl(s,[0,-.382,.109],.068,.055,STEEL,INOX,10);
    },{face,range:14,change(g,t,h){
      const swing=lastPot(h) && t%9<2.6 ? Math.sin(t%9*Math.PI*3/2.6)**2 : 0;
      g.rotation.z=(i?-1:1)*(-.026+.097*swing);
    }}).name='kitchen/ladle '+i;
  }
}

export function cup(street:Scenery) {
  const {id,p,face}=banks.cup;
  street.add(id,p,s=>{
    // The seeds of this stall put fruit all the way to its edge. A small
    // board hooks over the end, just inside its right-hand post.
    for(const z of [.29,.641]){
      s.tube([[1.184,.71,z],[1.329,.71,z],[1.329,.866,z],[1.51,.866,z]],.018,STEEL,6);
      s.tube([[1.329,.458,z],[1.487,.855,z]],.019,BRASS,6);
    }
    worn(s,[1.306,.862,.246],[1.566,.896,.703],WOOD,BARE,.011);
    s.at([1.431,.896,.465],0,()=>{
      can(s,[0,0,0],.107,.012,BLUE_RIM,16,CHINA);
      turned(s,[0,.013,0],[[.078,0],[.074,.076],[.051,.119],[.047,.131],[0,.131]],CHINA,14,
        {paints:[CHINA,CHINA,BLUE_RIM,CHINA]});
      s.tube([[0,.098,-.052],[0,.089,-.11],[0,.03,-.109],[0,.024,-.066]],.012,CHINA,6);
      s.box([-.014,.143,-.014],[.014,.146,.014],red);
    });
    s.tube([[1.342,.897,.271],[1.345,.898,.65]],.009,cord,5,true);
  },{face,range:16}).name='kitchen/kept place';
}
