// Yard side of the steam circuit. The dial is bolted to the mass behind the
// south passage, high enough to keep the entire entry and the camera clear.
import * as T from 'three/webgpu';
import { Geo, S, V3 } from '../look/geo';
import { GAUGE, PURGE_SECONDS } from '../places/stack/defense';
import { DIAL_SWEEP as TRAVEL } from '../places/stack/heat-network';
import { BOTH } from './hoist';

const DARK = 0x222528, IRON = 0x424346, OXIDE = 0x79251a, TEAL = 0x2f6b63;
const BRASS = 0xb17437, EDGE = 0xe7b96c, BLACK = 0x1a1411, RED = 0xc42b17;
const PI = Math.PI;
const X = GAUGE.entrances.south.at.x, Y = GAUGE.desk.y + 9.81, Z = 69.239;
const FACE = 2.367, FRONT = 1.467;

// The indicator upstream keeps reading supply while the local receiver empties.
// Use the defense's actual remaining cooldown as the recharge clock.
export function receiverAngle(upstreamAngle: number, remaining: number): number {
  const t = Math.max(0, Math.min(1, remaining / PURGE_SECONDS));
  const opening = Math.min(1, (1 - t) * PURGE_SECONDS / .28);
  return upstreamAngle + (.5 * TRAVEL - upstreamAngle) * .891 * t * opening;
}

export function receiverFrame(g: Geo, phone: boolean) {
  const n = phone ? 36 : 68;
  g.at(X,Y,Z,PI);
  // The cast yoke carries two feed headers, each bolted to the concrete.
  for (const d of BOTH) {
    g.hex(IRON).surf(S.bareMetal).box(16.859,.48,.486,0,d*2.505,.006);
    g.hex(BRASS).box(16.978,.058,.562,0,d*2.285,.037);
    g.hex(OXIDE).surf(S.paintedMetal).box(.721,6.614,.479,d*7.483,0,.24);
    g.hex(IRON).box(.557,5.647,.385,d*3.758,0,.183);
    for (const a of BOTH) {
      g.hex(DARK).surf(S.bareMetal).box(.674,.81,.493,3.758*d,a*2.517,.355);
      g.hex(BRASS).cyl(.143,.131,.154,7,3.758*d,a*2.517,.561,'z');
      g.hex(BRASS).at(d*3.469,a*2.069,.381,0,0,d*a*.398).box(2.236,.186,.229).pop();
    }
    for (const a of BOTH) {
      const y = a===1 ? .944 : -.297, r = a===1 ? .415 : .221;
      g.hex(a===1 ? OXIDE : TEAL).surf(S.paintedMetal).cyl(r,r,5.716,phone ? 8 : 15,d===1 ? 2.715 : -8.431,y,.598,'x');
      for(const at of [3.371,5.852,7.432]) {
        g.hex(IRON).surf(S.bareMetal).cyl(r*1.29,r*1.29,.203,phone ? 8 : 13,d*at-.101,y,.598,'x');
        g.hex(BRASS).cyl(r*1.14,r*1.14,.31,phone ? 8 : 13,d*at-.155,y,.598,'x');
        g.hex(EDGE).cyl(r*1.326,r*1.326,.043,phone ? 8 : 13,d*at-.022,y,.598,'x',false);
      }
    }
    g.hex(BRASS).tube([V3(2.78*d,-.805,.437),V3(4.826*d,-.805,.437),V3(5.057*d,-1.066,.437),
      V3(5.057*d,-1.873,.437),V3(5.294*d,-2.092,.437),V3(8.176*d,-2.092,.437)],.081,6);
    // A bank of narrow cooling fins, a ceramic insulator and two trouble lamps.
    g.hex(BLACK).box(2.604,1.097,.321,5.304*d,1.993,.289);
    for(let i=0; i<9; i++) g.hex(i%3 ? IRON : BRASS).box(.107,.9,.447,(4.276+i*.261)*d,1.994,.389);
    g.hex(EDGE).cyl(.228,.224,.555,9,6.574*d,-1.886,.349);
    for(let i=0;i<3;i++) g.hex(DARK).cyl(.26,.26,.04,9,6.574*d,-1.823+i*.152,.349);
    g.hex(IRON).surf(S.paintedMetal).box(1.722,.674,.681,3.612*d,-1.56,.322);
    g.hex(BLACK).box(1.591,.557,.334,3.612*d,-1.56,.648);
    g.color(4.151,1.54,.29).surf(S.emissive).box(1.397,.359,.117,3.612*d,-1.56,.843);
    for(let i=-2;i<=2;i++) g.hex(IRON).surf(S.bareMetal).box(.031,.538,.096,3.612*d+i*.287,-1.56,.932);
  }
  // Rolled lip, gasket, stepped brass bezel and raised hexagonal dogs.
  g.hex(BLACK).surf(S.bareMetal).cyl(3.014,2.979,.716,n,0,0,-.163,'z');
  g.hex(TEAL).surf(S.paintedMetal).cyl(3.213,3.184,.416,n,0,0,.443,'z');
  g.hex(IRON).cyl(3.091,3.017,.25,n,0,0,.832,'z');
  g.hex(BRASS).surf(S.bareMetal).cyl(2.956,2.931,.302,n,0,0,.968,'z');
  g.hex(EDGE).cyl(2.72,2.597,.135,n,0,0,1.253,'z');
  g.hex(OXIDE).cyl(2.562,2.527,.061,n,0,0,1.386,'z');
  g.hex(DARK).cyl(2.462,2.429,.061,n,0,0,1.398,'z');
  // The backing is also present in tools without a DOM.
  g.color(.763,.567,.323).surf(S.emissive).cyl(FACE,FACE,.017,n,0,0,FRONT-.029,'z');
  for(let i=0;i<24;i++) {
    g.at(0,0,0,0,0,i*PI/12);
    g.hex(DARK).surf(S.bareMetal).cyl(.124,.128,.108,8,0,2.814,1.232,'z');
    g.hex(i%4 ? BRASS : EDGE).cyl(.098,.09,.119,6,0,2.814,1.298,'z');
    if(!phone) g.hex(BLACK).box(.111,.022,.038,0,2.814,1.409);
    g.pop();
  }
  g.pop();
}

// One static sheet. All indices, hand angles and the red arc use the same sweep.
function face(phone:boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = phone ? 384 : 768;
  const c=canvas.getContext('2d')!, size=canvas.width;
  c.translate(size/2,size/2); c.scale(size/512,size/512);
  const shade=c.createRadialGradient(-32,-46,15,0,0,256);
  shade.addColorStop(0,'#fff2c8'); shade.addColorStop(.77,'#eac080');
  shade.addColorStop(.93,'#b58244'); shade.addColorStop(1,'#452815');
  c.fillStyle=shade; c.fillRect(-256,-256,512,512);
  // Radial wear, oil from the centre shaft and water marks around the gasket.
  let seed=367;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(let i=0;i<1150;i++){
    const a=random()*2*PI, r=248*(1-random()**3);
    c.fillStyle=i%3 ? 'rgba(78,29,10,.135)' : 'rgba(255,249,190,.171)';
    c.fillRect(Math.cos(a)*r,Math.sin(a)*r,random()*3.2,random()*(r>198 ? 12 : 4));
  }
  const ink='#30201a', hot='#a52213', normal='#176958';
  function arc(r:number,w:number,start:number,end:number,colour:string) {
    c.strokeStyle=colour; c.lineWidth=w; c.beginPath();
    c.arc(0,0,r,(start-.5)*TRAVEL-PI/2,(end-.5)*TRAVEL-PI/2);
    c.stroke();
  }
  arc(230,4,0,1,ink); arc(164,2,0,1,ink); arc(238,10,.4375,.625,normal);
  arc(234,16,.75,1,hot);
  c.textAlign='center'; c.textBaseline='middle';
  for(let i=0;i<=80;i++){
    const angle=(i/80-.5)*TRAVEL, major=i%10===0;
    c.save(); c.rotate(angle);
    c.fillStyle=i>=60 ? hot : ink;
    c.fillRect(major ? -3 : -1.5,-231,major ? 6 : 3,major ? 30 : i%5 ? 10 : 20);
    c.restore();
    if(major){
      c.fillStyle=i>=60 ? hot : ink;
      c.font='bold 28px Georgia,serif';
      c.fillText(String(i/5),181*Math.sin(angle),-181*Math.cos(angle));
    }
  }
  c.fillStyle=ink; c.font='bold 21px "Songti TC",serif'; c.fillText('總 管 壓 力',0,-98);
  c.font='bold 19px Georgia,serif'; c.fillText('bar',0,-67);
  c.fillStyle=hot; c.font='bold 16px Georgia,serif'; c.fillText('K · 18',0,95);
  c.strokeStyle=ink; c.lineWidth=2; c.strokeRect(-52,116,104,30);
  c.fillStyle=ink; c.font='bold 15px monospace'; c.fillText('NO. 0362',0,132);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  const disc = new T.Mesh(new T.CircleGeometry(FACE,phone ? 36 : 68),new T.MeshBasicNodeMaterial({map}));
  disc.position.z=FRONT;
  disc.name='K-18 pressure scale';
  return disc;
}

export class YardMeter {
  readonly group = new T.Group();
  readonly hand: T.Mesh;
  constructor(material:T.Material,phone:boolean) {
    this.group.name='Gauge Yard • south receiver';
    this.group.position.set(X,Y,Z);
    this.group.rotation.y=PI;
    if (typeof document!=='undefined') this.group.add(face(phone));
    const g = new Geo();
    g.hex(BLACK).surf(S.bareMetal).box(.135,1.821,.034,0,.623,.001);
    g.hex(RED).cyl(.112,.009,.621,8,0,1.441,.044);
    g.hex(BLACK).box(.253,.391,.076,0,-.405,.018);
    g.hex(BRASS).cyl(.289,.283,.112,17,0,0,.059,'z');
    g.hex(BLACK).cyl(.219,.219,.142,17,0,0,.121,'z');
    g.hex(EDGE).cyl(.093,.093,.152,12,0,0,.176,'z');
    this.hand = new T.Mesh(g.build(),material);
    this.hand.name='Pressure hand';
    this.hand.position.z=FRONT+.081;
    this.group.add(this.hand);
  }
  update(upstreamAngle:number, remaining:number):void {
    this.hand.rotation.z = receiverAngle(upstreamAngle, remaining);
  }
}
