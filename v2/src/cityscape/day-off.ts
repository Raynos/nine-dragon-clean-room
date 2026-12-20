import * as T from 'three/webgpu';
import type { Partner } from '../chapter/shan';
import type { Vec } from '../core/hook';
import { Geo, S, V3 } from '../look/geo';
import { BLUE_WINDOW, NOODLE_PENCIL } from '../places/stack/shan';
import { Fittings, metalwork } from './fixtures';

// The drying rail projects just past the sill. Use the same pivot for
// the moving towel as for the fixed rod, pegs and bracket end caps.
const SILL=.45;

/** Third light up from the roof. The amber sash and the drying rail are
 * part of the same static street batch, independent of the conversation. */
export function cobblerWindow(g: Geo): void {
  const p=BLUE_WINDOW;
  g.at(p.x,p.y,p.z,-Math.PI/2);
  const iron=0x353433, cream=0xe1c795;
  for(let i=-1;i<=1;i++) {
    const u=i*.693;
    for(let j=0;j<2;j++){
      g.color(1.55-i*.12,j===0?.76:.88,.31).surf(S.emissive)
        .rectZ(u-.3,j?1.92:.541,u+.30,j?2.41:1.83,.191).surf(S.concrete);
    }
    g.hex(iron).box(.635,.07,.056,u,1.875,.217);
    g.hex(0x7d5440).box(.034,1.946,.08,u-.309,1.46,.223);
    g.hex(iron).box(.034,1.946,.08,u+.309,1.46,.223);
    g.hex(cream).box(.594,.027,.024,u,2.404,.255);
    // Fine cords and the gathered side of the curtain.
    if(i){
      for (let j=0;j<6;j++) g.hex([0x944e35,0xb3694a,0xd68857][j%3]).box(
        .041,1.87-j*.009,.09,u+i*(.045+j*.042),1.465,.199+(j%3)*.017);
      g.hex(cream).box(.226,.047,.131,u+i*.15,1.11,.25);
    }
  }
  g.hex(iron).box(2.07,.075,.075,0,2.456,.241);
  // A pair of child's shoes drying on the sill beside the leaves.
  for(const d of [0,1]){
    const x=.687+d*.195;
    g.at(x,.5035,.391,.074+d*.184);
    g.hex(0x423932).box(.158,.031,.303,0,0,0);
    g.hex(0x94352b).box(.15,.077,.275,0,.043,0).box(.147,.075,.13,0,.082,-.072);
    g.hex(cream).box(.151,.063,.073,0,.047,.115);
    for(let j=0;j<3;j++)g.hex(0xf9d398).box(.081,.018,.011,0,.09,.016+j*.024);
    g.hex(iron).box(.084,.014,.096,0,.12,-.072);
    g.pop();
  }
  for(const d of [-1,1]){
    g.hex(iron).box(.092,.44,.084,d,1.289,.277).box(.057,.075,SILL-.18,d,1.45,(SILL+.31)/2);
    g.hex(0x8d7054).tube([V3(d,1.131,.288),V3(d,1.453,SILL)],.022,4);
    g.hex(0x968c79).box(.075,.13,.103,d,1.51,SILL);
  }
  g.hex(0xc68f56).cyl(.033,.033,2.29,10,-1.145,1.559,SILL,'x');
  for(const u of [-.228,.5]) {
    for(const d of [-1,1])g.at(u,1.57,SILL+d*.043,0,d*.09,-.07)
      .hex(0xdec08d).box(.036,.195,.031).pop();
    g.hex(iron).cyl(.027,.027,.043,7,u-.022,1.583,SILL,'x');
  }
  g.pop();
}

/** A horizontal fold on the pole, creases between the two pegs and two
 * hand-sewn hems. Only this one mesh moves, pivoting on the drying rail. */
function towel(){
  const g=new Geo();
  const edge=(i:number,y:number)=>{
    const t=i/24;
    return V3(-.341+t*.961+.018*y, -y+.024*Math.sin(t*7.7)*y,
      .051+(.028*Math.sin(21*t+.24*y)+.012*Math.sin(57*t))*y+.063*y*y);
  };
  const stripes:[number,number][]=[[.018,0x62b6f6],[.076,0x358de1],[.65,0x207ad4],[1.062,0x1765bc],
    [1.085,0xb7dfec],[1.107,0x2878ba],[1.165,0xe6ecdb],[1.184,0x6db0c9],[1.23,0x194489],[1.252,0x103782]];
  for (let i=0;i<24;i++){
    let y=-.012;
    g.hex(0x1d61a8).quad(edge(i,y),edge(i+1,y),V3(edge(i+1,y).x,.031,-.028),V3(edge(i,y).x,.031,-.028));
    for (const [s,c] of stripes) {
      g.hex(c).quad(edge(i,s),edge(i+1,s),edge(i+1,y),edge(i,y));
      y=s;
    }
    g.hex(0x87bcdc).box(.008,.037+(i%3)*.009,.011,edge(i,y).x,edge(i,y).y-.018,edge(i,y).z);
  }
  const m=metalwork(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.98}));
  m.name='Third window • towel';m.rotation.order='YXZ';m.rotation.y=-Math.PI/2;
  m.position.set(BLUE_WINDOW.x-SILL,BLUE_WINDOW.y+1.559,BLUE_WINDOW.z);
  return m;
}

function pencil(){
  const g=new Fittings();
  g.hex(0xb43723).drum(.0094,.0094,.137,6,.008,0,0,'x');
  g.hex(0xc78f53).drum(.0024,.0093,.022,6,-.071,0,0,'x');
  g.hex(0x302c28).drum(.0001,.0024,.007,7,-.0855,0,0,'x');
  g.hex(0xe29c42).box(.077,.0007,.0017,.005,.0084,0);
  g.hex(0xb3ac99).drum(.0098,.0098,.012,9,.074,0,0,'x');
  for(const x of [.070,.073,.079])
    g.hex(0x736549).drum(.01,.01,.00084,10,x,0,0,'x');
  for(let i=0;i<7;i++) g.hex(i%3?0xe9b879:0x782316).at(.04+i*.003,.0073+.0004*(i%3),.0028,0,-.415,i%2?.35:-.24)
    .box(.0018,.0021,.003+i%3*.0014).pop();
  // Contact shadow. Even under the table, the point has to touch the tile.
  g.hex(0x472114).box(.164,.0009,.017,.003,-.009,0);
  const m=metalwork(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.63,metalness:.13}));
  m.name='Shan’s pencil';m.position.copy(NOODLE_PENCIL);m.rotation.y=.41;
  return m;
}

export class DayOff {
  private readonly pencil=pencil();
  private readonly towel=towel();
  constructor(scene:T.Scene,private readonly partner:Partner) {
    this.towel.visible=this.pencil.visible=false;
    scene.add(this.towel,this.pencil);
  }
  draw(eye:Vec,t:number):void {
    const p=NOODLE_PENCIL,b=BLUE_WINDOW;
    this.pencil.visible=this.partner.pencilVisible && Math.hypot(eye.x-p.x,eye.y-p.y,eye.z-p.z)<14;
    this.towel.visible=Math.hypot(eye.x-b.x,eye.y-b.y,eye.z-b.z)<55;
    if(this.towel.visible) this.towel.rotation.x=-.028-.025*Math.sin(t*2.12)-.035*Math.max(0,Math.sin(t*1.16-1.22))**4;
  }
}
