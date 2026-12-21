// Gauge Yard, seen before the charge, during the hold and on returning
// from the last train. Keep clear of the collar, its chalk and the welds.
import * as T from 'three/webgpu';
import type { LampField } from '../look/lamps';
import { V3 } from '../look/geo';
import { GAUGE } from '../places/stack/defense';
import { Fittings as Geo, metalwork, lettering } from './fixtures';
import { BOTH } from './hoist';

const INK=0x211c1a, IRON=0x394148, AMBER=0xe2a736, RUST=0x883e25, RED=0xc13524;
const GALV=0xbeb8a3, TIN=0x788180, COPPER=0xc07436, JADE=0x326f67;
const X=GAUGE.pier.x-.57, Y=GAUGE.pier.y, Z=GAUGE.pier.z-1.324;
const desk=GAUGE.desk.x-X;

// The west end of the gantry bears on the wall four metres behind it.
// The payout reel and the two insulated leads stay after the blast.
function jib(g:Geo) {
  g.at(-10.115,4.195,0);
  g.hex(JADE).box(.701,3.475,.391,0,1.492,-4.523);
  g.hex(INK).box(.441,.566,5.061,0,.061,-2.17);
  g.hex(IRON).box(.404,1.011,1.213,0,.173,0);
  g.hex(RUST).box(.622,.271,.252,0,.276,-.598);
  g.hex(TIN).box(.636,.19,.289,0,.783,-.23);
  for(const h of [.094,2.915])g.hex(IRON).box(.846,.393,.284,0,h,-4.372);
  for(const side of BOTH){
    const x=.229*side;
    g.hex(AMBER).box(.077,.403,4.128,x,.102,-2.506);
    g.hex(IRON).tube([V3(x,.753,-.251),V3(x,2.959,-4.458)],.095,6,true);
    g.hex(AMBER).tube([V3(x,1.534,-1.741),V3(x,2.013,-2.655)],.123,6,true);
    g.hex(TIN).drum(.312,.313,.081,10,x,.861,.187,'x');
    g.hex(INK).drum(.112,.105,.213,7,x,.861,.187,'x');
    for(const h of [.094,2.915])g.hex(COPPER).drum(.081,.073,.19,6,x,h,-4.201,'z');
  }
  for(let i=0;i<6;i++)g.hex(i%3?INK:RUST).drum(.248,.249,.068,10,-.184+i*.073,.861,.187,'x');
  g.pop();
  for(const s of BOTH){
    g.hex(INK).tube([V3(-10.115+s*.131,4.974,-.012),V3(-9.497,4.691,s*.176),
      V3(-9.193,4.697,.598*s),V3(-7.007,4.698,.597*s),
      V3(-6.554,4.645,s*.177),V3(-3.19,4.641,s*.177)],.084,7);
  }
  for (const x of [-9.447,-6.163,-4.338,-2.929,-1.899]){
    g.hex(IRON).box(.137,.234,.569,x,4.679,0);
    g.hex(IRON).box(.119,.39,.041,x,4.301,.474);
    for(const h of [4.218,4.407])g.hex(COPPER).drum(.043,.041,.045,6,x,h,.519,'z');
  }
  g.hex(INK).box(2.156,.367,.038,-3.579,4.287,.48);
  for(let i=0;i<8;i++)
    g.at(-4.441+i*.246,4.272,.499,0,0,-.619).hex(AMBER).box(.122,.42,.021).pop();
  // The side lamp picks out the torn metal on the rain shift.
  g.hex(JADE).box(.317,.474,.194,1.211,4.263,.523);
  g.hex(IRON).tube([V3(1.223,4.278,.476),V3(1.223,4.361,1.486),V3(1.223,4.703,1.613)],.063,6);
  for(const h of [4.672,5.023])g.hex(TIN).drum(.144,.169,.072,9,1.223,h,1.613);
  g.hex(JADE).drum(.214,.092,.121,9,1.223,5.105,1.613);
  for(const s of BOTH)g.hex(IRON).box(.019,.367,.026,1.223+.133*s,4.821,1.633);
}

function housing(g:Geo) {
  jib(g);
  g.hex(IRON).box(2.101,1.464,1.213,0,5.406,0);
  g.hex(RUST).box(2.152,.159,1.251,0,4.732,0);
  g.hex(INK).box(2.126,.369,1.261,0,5.429,0);
  for(const side of BOTH){
    g.hex(TIN).box(.118,1.662,1.361,side*.832,5.418,0);
    for(const h of [4.863,5.214,5.861])
      g.hex(INK).drum(.065,.062,.129,6,.832*side,h,.684,'z');
    g.hex(AMBER).box(.569,.084,.117,side*.431,5.864,.606);
  }
  for (const s of BOTH){
    g.hex(INK).tube([V3(-3.19,4.641,s*.177),V3(-1.614,4.658,s*.177),
      V3(-1.372,4.769,s*.177),V3(-1.297,5.334,s*.177),V3(-1.043,5.43,s*.177)],.084,7);
    g.hex(RED).drum(.136,.126,.218,8,-1.076,5.427,s*.177,'x');
  }
}

function spent(g:Geo) {
  jib(g);
  // Jagged edges of the two peeled-back halves meet at the last rivet.
  const cut=[.217,.081,.326,.103,-.138,.072,-.177,-.106,-.263,-.196,-.359,-.312,-.103];
  g.hex(INK).box(2.054,1.129,1.184,0,5.369,0);
  for(const side of BOTH) {
    const edge=(i:number)=>{
      const u=i/(cut.length-1), v=side<0?u:1-u;
      return V3(-1.061+2.122*u,5.537+cut[i]+side*(.046+.153*v),.712+.376*v*v);
    };
    for(let i=0;i<cut.length-1;i++) {
      const a=edge(i),b=edge(i+1), h=side<0?4.692:6.114;
      const c=V3(a.x,h,.603),d=V3(b.x,h,.603);
      g.hex(i%4===0?0x493632:0x3a3031);
      if(side<0)g.quad(c,d,b,a);
      else g.quad(a,b,d,c);
      g.hex(i%3===0?RUST:TIN).tube([a,b],.035,4);
    }
    const x=side*.832;
    g.at(x,5.029,.703,-.264,0,.057*side);
    g.hex(IRON).box(.119,.764,.237);
    for(const h of [-.157,.151])g.hex(COPPER).drum(.066,.058,.149,6,0,h,.118,'z');
    g.pop();
    g.at(x,5.929,.863,.836,0,.31*side);
    g.hex(RUST).box(.127,.617,.299);
    g.hex(INK).drum(.064,.06,.178,7,0,.122,.123,'z');
    g.pop();
    const dx=side*.097;
    g.hex(INK).tube([V3(-3.19,4.641,side*.177),V3(-1.61+dx,4.644,side*.177),
      V3(-1.584+dx,4.701,.403),V3(-1.539+dx,4.719,.633),V3(-1.401+dx,4.384,.719),
      V3(-1.342+dx,3.814,.798),V3(-1.489+dx,3.689+side*.217,.831)],.062,6);
    for(const j of BOTH)
      g.hex(j===1?COPPER:RED).tube([V3(-1.489+dx,3.689+side*.217,.831),
        V3(-1.531+j*.066,3.549+side*.217,.823),V3(-1.647+j*.126,3.434+side*.217,.842)],.014,5);
  }
  // The charge throws flakes and the old zinc straps down onto the shoe.
  for(let k=0;k<34;k++){
    const u=Math.sin(k*31.493),v=Math.sin(k*55.71),w=Math.cos(k*19.991);
    const h=.019+.022*(1+v);
    g.at(u*.932,.009,.788+.251*w,k*2.049,.163,u*.128);
    g.hex([0x594735,0x83796b,INK,0xc99963][k%4]).box(.042+.053*(1+u),h,.059);
    g.pop();
  }
  for (let k=0;k<13;k++) {
    const x=.073+k*.077;
    const h=.167+.088*Math.sin(k*2.615);
    g.hex(k%2?0x352521:0x4c3228).box(.082,h,.039,-x,4.469-h*.5,.484);
  }
}

function carbons(g:Geo) {
  // Binder clips, fluttering sheets and a strip of carbon paper above
  // the copier. The signed original remains in Ling's hands.
  g.at(desk+.563,4.171,.584);
  g.hex(IRON).box(3.034,.11,.118);
  for(let i=0;i<6;i++){
    const x=-1.205+.467*i, a=(i%3-1)*.088;
    g.at(x,0,.066,0,-.054,a);
    g.hex(i%3===0?0x375262:0xe7d5af).box(.432,.476,.026,0,-.217,.011);
    g.at(0,-.448,.012,0,-.322,0);
    g.hex(i%3===0?0x3e5164:0xc7b39b).box(.431,.073,.024,0,-.033,.008);
    g.pop();
    g.hex(INK).box(.103,.086,.04,0,-.024,.041);
    g.hex(TIN).box(.069,.066,.017,0,.029,.045);
    g.pop();
  }
  g.pop();
}

function shores(g:Geo) {
  // Two screw shores lift the head of the existing gantry from an
  // improvised sleeper. They hold the load without closing the fracture.
  g.hex(0x834d31).box(2.143,.257,1.087,-8.078,4.695,0);
  g.hex(JADE).box(.297,1.069,1.296,-.872,9.862,0);
  for(const s of BOTH){
    g.hex(IRON).box(.157,.327,1.121,-8.078+s*.754,4.717,0);
    g.hex(IRON).box(1.928,.163,1.308,0,9.862+s*.48,0);
    const z=.353*s, dx=7.021, dy=4.964, l=Math.hypot(dx,dy);
    g.at(-8.045,4.913,z,0,0,Math.atan2(dy,dx));
    g.hex(IRON).drum(.397,.364,.721,9,0,0,0,'z');
    g.hex(GALV).drum(.186,.186,l-.477,10,l/2,0,0,'x');
    g.hex(AMBER).drum(.249,.242,1.63,10,1.163,0,0,'x');
    for (const u of [.56,1.677,l-.61])
      g.hex(IRON).drum(.297,.283,.176,9,u,0,0,'x');
    for (let k=0;k<8;k++)
      g.hex(TIN).drum(.209,.214,.041,8,2.101+k*.087,0,0,'x');
    g.hex(IRON).drum(.299,.28,.466,9,l,0,0,'z');
    g.hex(COPPER).drum(.142,.134,.579,7,l,0,0,'z');
    for (const u of [3.339,5.343,7.347]){
      g.hex(RED).box(.233,.497,.481,u,0,0);
      g.hex(INK).drum(.081,.069,.121,6,u,0,.243,'z');
    }
    g.pop();
  }
  // A shop light hooked on the shoring, with its line clipped to the beam.
  g.hex(INK).tube([V3(-8.367,4.381,.609),V3(-7.894,4.779,.622),
    V3(-7.547,5.437,.611),V3(-7.034,5.759,.617),V3(-6.244,5.568,.677),
    V3(-5.614,5.594,.688),V3(-5.281,5.957,.681),V3(-5.281,5.617,.68)],.032,5);
  g.hex(JADE).drum(.364,.109,.243,10,-5.281,5.487,.68);
  g.hex(IRON).drum(.216,.211,.043,9,-5.281,5.091,.68);
  for(const s of BOTH)g.hex(TIN).box(.029,.325,.027,-5.28+s*.196,5.242,.681);
}

function slips() {
  // Share one draw and one texture for all four marked sheets.
  const g=new Geo();
  for (const i of [1,2,4,5]) {
    g.at(desk+.563-1.205+.467*i,4.171,.65,0,-.054,(i%3-1)*.088);
    g.quad(V3(-.19,-.416,.029),V3(.19,-.416,.029),V3(.19,-.067,.029),V3(-.19,-.067,.029),
      1,1);
    g.pop();
  }
  const geo=g.build(), face=geo.getAttribute('aFace');
  const uv=new Float32Array(face.count*2);
  for(let i=0;i<face.count;i++) {uv[i*2]=face.getX(i);uv[i*2+1]=face.getY(i);}
  geo.setAttribute('uv',new T.BufferAttribute(uv,2));
  const paint=lettering(272,240,c=>{
    c.fillStyle='#d5c9ac';c.fillRect(0,0,272,240);c.fillStyle='#202b32';
    c.font='bold 32px serif';c.fillText('下環   K-18',14,34);
    c.font='bold 16px monospace';c.fillText('SEVERANCE ORDER',14,58);
    for(let k=0;k<12;k++)c.fillRect(16,78+k*10,k%5===4?105:237,3);
    c.translate(196,168);c.rotate(-.221);c.strokeStyle='#9f3925';c.lineWidth=5;
    c.strokeRect(-43,-24,91,42);c.font='bold 27px monospace';c.fillStyle='#9f3925';
    c.fillText('COPY',-32,6);
  });
  return new T.Mesh(geo,paint);
}

export const yardStages={housing,spent,carbons,shores};

export class YardReturn {
  private readonly box;
  private readonly wreck;
  private readonly copies;
  private readonly brace;
  private readonly light;
  constructor(scene:T.Group,field?:LampField) {
    const root=new T.Group();
    root.name='K-18 • lower ring shoring';
    root.position.set(X,Y,Z);
    const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:.238,roughness:.647});
    const mesh=(fill:(g:Geo)=>void)=>{
      const g=new Geo();
      fill(g);
      const m=metalwork(g,mat);
      root.add(m);
      return m;
    };
    this.box=mesh(yardStages.housing);
    this.wreck=mesh(yardStages.spent);
    this.copies=mesh(yardStages.carbons);
    this.copies.add(slips());
    this.brace=mesh(yardStages.shores);
    const side=new T.Mesh(new T.CylinderGeometry(.098,.107,.299,8),
      new T.MeshBasicMaterial({color:new T.Color(1.704,.706,.248)}));
    side.position.set(1.223,4.846,1.613);
    root.add(side);
    field?.add({x:X+1.117,y:Y+4.862,z:Z+1.663,r:1,g:.522,b:.239,power:4.73,radius:4.296});
    const bulb=new T.Mesh(new T.CylinderGeometry(.131,.135,.245,9),
      new T.MeshBasicMaterial({color:new T.Color(2.713,1.932,1.211)}));
    bulb.position.set(-5.281,5.238,.68);
    this.brace.add(bulb);
    this.light=field?.add({x:X-5.281,y:Y+5.021,z:Z+.897,r:1,g:.73,b:.368,power:0,radius:7.483});
    this.update(false,false,false);
    scene.add(root);
  }
  update(open:boolean,copied:boolean,broadcast:boolean) {
    this.box.visible=!open;
    this.wreck.visible=open;
    this.copies.visible=copied;
    this.brace.visible=broadcast;
    if(this.light)this.light.power=broadcast?18:0;
  }
}
