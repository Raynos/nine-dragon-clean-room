// Ho's balance and the high wind line. All movement reads the same clock,
// mass, branch and wind inputs the player actually used.
import * as T from 'three/webgpu';
import type { Vec } from '../core/hook';
import type { Kite } from '../chapter/kite';
import { canopyHeight, KITE } from '../places/stack/kite';
import { Fittings as Geo, lettering, metalwork } from './fixtures';
import { workshopMetal } from './hoist';

const ink = 0x172629, satin = 0xbb261b, brass = 0xcb923c, stone = 0xb8ab86;
const paper = 0xf4da9c, leaf = 0x11655a, wood = 0x75351c;
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const P = (m: T.Object3D, x: number, y: number, z: number, a = 0) => {
  m.position.set(x,y,z); m.rotation.y = a; return m;
};
function build(geo: Geo, metal = .36) {
  return metalwork(geo, new T.MeshStandardMaterial({ vertexColors: true, metalness: metal, roughness: .54, side: T.DoubleSide }));
}
const close = (a: Vec, b: Vec, d: number) => Math.abs(a.y - b.y) < d && Math.hypot(a.x - b.x, a.z - b.z) < d;
function plaque(s: string, w: number, h: number, dye = '#0e4543', font = 94) {
  const print = lettering(512, 152, c => {
    c.fillStyle = dye; c.fillRect(0,0,512,152);
    c.fillStyle = c.strokeStyle = '#ffe8ac'; c.lineWidth = 4; c.strokeRect(6,6,500,140);
    c.font = 'bold ' + font + 'px serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(s,256,80,460);
  });
  return new T.Mesh(new T.PlaneGeometry(w,h),print);
}
function weight(i: number, n: number) {
  const g = new Geo(), r = .135 + n * .012, h = .19 + n * .028;
  g.hex(ink).drum(r,r*1.04,.054,16,0,.027);
  g.hex(brass).drum(r * .84,r,h,16,0,h/2+.04);
  g.hex(wood).drum(r*.865,r*.89,.074,16,0,h+.032);
  g.hex(paper).drum(r*.74,r*.75,.029,16,0,h+.084);
  g.hex(i & 1 ? leaf : satin).tube(Array.from({length:13},(_,j)=> V(.087*Math.cos(j*Math.PI/12),h+.068+.11*Math.sin(j*Math.PI/12),0)),.018);
  for(let j=0;j<n;j++) g.at(0,0,0,(j-(n-1)/2)*.27).hex(ink).box(.023,.09,.018,0,h/2+.04,r*.93).pop();
  const obj = new T.Group();
  const label = plaque(String(n),.162,.156,'#57241a',126);
  label.rotation.x = -.84;
  obj.add(build(g,.68), P(label,0,h+.077,r*.845));
  return obj;
}
function pan(short: boolean) {
  const group = new T.Group(), g = new Geo();
  g.hex(ink).box(1.71,.066,2,0,-.052);
  for (let i = 0; i < 8; i++) g.hex(i%2 ? 0x954c28 : wood).box(.196,.069,1.92,(i-3.5)*.207,-.023);
  for (const s of [-1,1]) {
    g.hex(brass).box(.046,.099,2,.837*s,-.015);
    g.hex(brass).box(1.72,.1,.053,0,-.015,s*.978);
    for (const side of [-1,1]) g.hex(stone).drum(.035,.037,.079,8,side*.778,.01,s*.905);
  }
  const name=P(plaque(short ? '短  ·  ×2' : '長  ·  ×4',1.25,.4,short?'#9b2317':'#105a50'),0,.019,0,-Math.PI/2);
  name.rotation.order = 'YXZ'; name.rotation.x = -Math.PI/2;
  group.add(build(g),name);
  return group;
}
// Paper swallow. Curved shoulders, forked tail, brushwork feathers and two
// white eyes are readable all the way down on the scaffold.
function swallow(dye: string) {
  const mat = lettering(768,768,c => {
    c.translate(384,375); c.lineJoin = 'round';
    const path = (fill:string, draw:()=>void, stroke='#201d22', width=8) => {
      c.beginPath(); draw(); c.closePath(); c.fillStyle=fill; c.fill();
      c.strokeStyle=stroke; c.lineWidth=width; c.stroke();
    };
    for(const s of [-1,1]) {
      c.save(); c.scale(s,1);
      path(dye,()=>{c.moveTo(-6,-242); c.quadraticCurveTo(97,-223,359,-314); c.quadraticCurveTo(292,-68,85,53); c.lineTo(220,311); c.lineTo(0,166);});
      path('#ffe196',()=>{c.moveTo(33,-163);c.quadraticCurveTo(162,-139,334,-282);c.quadraticCurveTo(267,-97,62,-15);});
      for(let i=0;i<6;i++){
        c.save(); c.translate(90+i*34,-92-i*20); c.rotate(.6-i*.04);
        path('#153c3f',()=>c.ellipse(0,0,9,53-i*3,.21,0,Math.PI*2),'#752b16',2); c.restore();
      }
      path('#ffb130',()=>{c.moveTo(22,73); c.lineTo(172,250); c.lineTo(0,145);});
      c.restore();
    }
    path('#152c32',()=>c.ellipse(0,-90,77,226,0,0,Math.PI*2));
    path('#f5d397',()=>c.ellipse(0,-52,49,127,0,0,Math.PI*2));
    for (const s of [-1,1]) {
      path('white',()=>c.arc(s*35,-235,27,0,Math.PI*2));
      path('#112127',()=>c.arc(s*31,-240,12,0,Math.PI*2));
    }
    path('#fa5832',()=>{c.moveTo(-19,-202);c.lineTo(19,-202);c.lineTo(0,-164);});
  });
  mat.alphaTest = .48; mat.side = T.DoubleSide;
  return new T.Mesh(new T.PlaneGeometry(2,2,2,2),mat);
}
function bench() {
  const obj = new T.Group(), g = new Geo(), {x,y,z} = KITE.rack;
  // Rack and operating pedals are low enough to cross.
  for (const s of [-1,1]) {
    g.hex(ink).box(1.72,.08,.81,.42,.041,s*.9);
    for (const xx of [0,.84]) {
      g.hex(brass).drum(.325,.325,.037,16,xx,.087,s*.9);
      g.hex(wood).drum(.292,.292,.041,16,xx,.092,s*.9);
    }
    const j=2.8;
    g.hex(wood).post(.16,3.18,.166,j,0,3.11*s);
    for (const l of [.3,1.83,2.49,2.81]) g.hex(brass).drum(.13,.13,.078,12,j,l,s*3.11);
    g.hex(ink).box(.33,.1,.33,j,.045,s*3.11);
    g.hex(leaf).box(.26,.16,.23,j,3.16,s*3.11);
    for (let k=0;k<6;k++) {
      g.hex(k%2 ? satin : brass).drum(.06,.06,.43,10,j-.035,3.1, (k%2===0 ? 1 : -1)*(.55+Math.floor(k/2)*.62),'z');
    }
  }
  g.hex(wood).box(.115,.112,6.96,2.8,3.12);
  g.hex(ink).post(.153,.6,.15,4.6,0);
  g.hex(brass).box(.42,.16,.31,4.6,.62);
  g.hex(satin).box(.193,.051,.41,4.6,.727);
  const mark = P(plaque('何 記 紙 鳶',2.5,.58,'#84271b'),2.67,3.53,0,-Math.PI/2);
  obj.add(build(g,.24),mark);
  const kite = swallow('#af2119');
  for(const s of [-1,1]) {
    const foil=kite.clone(); foil.scale.setScalar(.69);
    P(foil,2.62,2.43,s*2.76,-Math.PI/2 + s*.4); foil.rotation.z=.16*s;
    obj.add(foil);
  }
  const beam = new Geo();
  beam.hex(brass).box(.175,.10,5.4);
  beam.hex(leaf).box(.203,.165,1.17,0,0,1.84);
  beam.hex(satin).box(.203,.165,1.17,0,0,-1.84);
  for (const i of [-1,1]) for(let j=0;j<4;j++) beam.hex(paper).box(.213,.17,.042,0,0,(1.6+.126*j)*i);
  const scale=P(build(beam),2.8,2.59,0);
  const left=pan(true),right=pan(false);
  left.position.z=-1.8;right.position.z=1.8;
  left.position.x=right.position.x=2.8;
  const blocks=[1,2,3,6].map((n,i)=>weight(i,n));
  obj.add(scale,left,right,...blocks); obj.position.set(x,y,z);
  return {obj,scale,left,right,blocks};
}

function deck() {
  const g = new Geo(), obj = new T.Group(), {x,y,z}=KITE.canopy;
  g.hex(wood).box(2.9,.11,4.3,0,-.102);
  for(let i=0;i<13;i++) g.hex(i===0||i===12 ? leaf : i%2 ? 0xc8391f : 0xa42216).box(.22,.066,4.28,(i-6)*.222,-.033);
  for(const i of [-1,1]){
    for (const d of [1.38,1.50]) g.hex(paper).box(2.85,.016,.061,0,.002,i*d);
    for (const j of [-1,1]) g.hex(brass).drum(.072,.08,.214,8,1.36*j,-.044,i*2.04);
    for(let k=0;k<12;k++)g.hex(k%2 ? satin:brass).box(.223,.3,.062,(k-5.5)*.237,-.176,i*2.12);
  }
  for(let i=0;i<4;i++) g.at(0,0,0,i*Math.PI/2).hex(paper).box(.087,.018,1.44,.7,.005).pop();
  const bird = swallow('#ed9128'); bird.rotation.x=-Math.PI/2;
  obj.add(build(g,.14),P(bird,0,.021,0)); obj.position.set(x,y,z);
  return obj;
}

function reel() {
  const g = new Geo(), drum = new Geo(), {x,y,z}=KITE.line, obj=new T.Group();
  const worn = 0xc88653, steel = 0x404449;
  for (const s of [-1, 1]) {
    const a = s * .308;
    g.hex(steel).box(.16,.088,.74,a,.059);
    g.hex(worn).box(.147,.021,.719,a,.103);
    for (const d of [-1, 1]) {
      g.hex(ink).drum(.034,.03,.032,6,a,.129,d*.309);
      g.hex(leaf).at(a,.597,d*.129,0,-d*.234).box(.09,1.042,.102).pop();
    }
    for (const h of [.24,.35,.75]) g.hex(steel).box(.077,.04,.59-h*.48,a,h);
    g.hex(ink).drum(.098,.098,.1,20,a,1.09,0,'x');
    // Brass tyre, narrow enamel spokes and hammered pins instead of
    // opaque cheeks so the player can see the line pulling off the hub.
    drum.at(.241*s,0,0,0,0,-Math.PI/2);
    drum.hex(brass).lathe([[.247,-.02],[.27,-.02],[.278,-.012],[.278,.012],[.27,.02],[.247,.02],[.247,-.02]],32);
    drum.hex(ink).drum(.122,.122,.047,20);
    for (let i=0; i<8; i++) {
      drum.at(0,0,0,i*Math.PI/4);
      drum.hex(i===0 ? satin : leaf).box(.144,.029,.036,.183);
      drum.hex(paper).box(.038,.031,.019,.21);
      drum.hex(steel).drum(.009,.009,.048,6,.263);
      drum.pop();
    }
    drum.pop();
    drum.hex(brass).drum(.069,.069,.151,20,s*.316,0,0,'x');
    drum.hex(steel).drum(.048,.048,.023,6,s*.393,0,0,'x');
  }
  g.hex(wood).box(.58,.101,.181,0,.31);
  g.hex(steel).box(.62,.04,.144,0,.71);
  drum.hex(satin).drum(.144,.144,.455,28,0,0,0,'x');
  for (let i=-12;i<=12;i++) drum.hex(i%5 ? (i%2 ? 0xb63d28 : 0xcb4a1f) : 0xedbc6e)
    .drum(.148,.151,.015,24,i*.0178,0,0,'x',false);
  drum.hex(brass).box(.036,.34,.058,.374,-.155);
  drum.hex(steel).drum(.029,.029,.211,12,.466,-.307,0,'x');
  drum.hex(wood).drum(.044,.039,.161,12,.48,-.307,0,'x');
  for (const u of [.409,.554]) drum.hex(brass).drum(.046,.046,.012,12,u,-.307,0,'x');
  const pad = KITE.roof;
  g.hex(brass).drum(.55,.56,.05,28,pad.x-x,.034,pad.z-z);
  g.hex(leaf).drum(.512,.512,.055,28,pad.x-x,.042,pad.z-z);
  const mark=plaque('取 景',.73,.365);
  mark.rotation.x = -Math.PI/2; mark.rotation.z = Math.PI;
  const finish=workshopMetal(), axis=new T.Mesh(drum.build(),finish);
  axis.position.y=1.09;
  obj.add(new T.Mesh(g.build(),finish),axis,P(mark,pad.x-x,.075,pad.z-z));
  obj.position.set(x,y,z); return {obj,axis};
}

export class WindLine {
  private stall = bench();
  private canopy = deck();
  private winch = reel();
  private wing = swallow('#ce2916');
  private cord = new T.InstancedMesh(new T.CylinderGeometry(.014,.014,1,5,1,true),new T.MeshBasicMaterial({color:0xffbc78}),12);
  private first=V(0,0,0);
  private last=V(0,0,0);
  private delta=V(0,0,0);
  private trim=-1;
  private angle=0;
  private lastTime=0;
  private stream = new T.InstancedMesh(new T.BoxGeometry(.07,.8,.021),new T.MeshBasicMaterial(),84);
  private stub = new T.Object3D();
  private unit=V(0,1,0);
  constructor(scene:T.Scene,private readonly activity:Kite) {
    this.wing.scale.setScalar(2.6);
    this.stream.frustumCulled=this.cord.frustumCulled=false;
    for(let i=0;i<84;i++) this.stream.setColorAt(i,new T.Color([paper,0xfa6131,0xda3620][i%3]));
    scene.add(this.stall.obj,this.canopy,this.wing,this.winch.obj,this.cord,this.stream);
  }
  draw(eye:Vec, seconds:number) {
    const {stall:{obj,scale,left,right,blocks},canopy,wing,winch,cord,stream,stub}=this;
    obj.visible=close(KITE.rack,eye,42); canopy.visible=close(KITE.canopy,eye,51);
    wing.visible=winch.obj.visible=cord.visible=close(KITE.line,eye,56);
    stream.visible=Math.hypot(eye.x-KITE.canopy.x,eye.z-KITE.canopy.z)<64 && eye.y>KITE.canopy.y-20;
    if(!obj.visible&&!canopy.visible&&!wing.visible&&!stream.visible) return;
    const s = this.activity.state;
    if(obj.visible) {
      scale.rotation.x=s.tilt*.129;
      left.position.y=.175+s.tilt*.129; right.position.y=.175-s.tilt*.129;
      s.weights.forEach(({held,at,pan},i)=>{
        const m=blocks[i];
        m.visible=!held;
        m.position.set(at.x-obj.position.x,pan==='rack'?.112:pan==='left'?left.position.y+.02:right.position.y+.02,at.z-obj.position.z);
        m.rotation.y=Math.atan2(eye.x-at.x,eye.z-at.z);
      });
    }
    canopy.position.y=canopyHeight(s.canopy);
    stream.visible=stream.visible&&s.canopy>.975;
    if(stream.visible) {
      for(let j=0;j<84;j++) {
        const u=(j*.61803399*68+seconds*9.3)%68, a=.4*u+j*1.021;
        stub.position.set(64.97+1.82*Math.cos(a),canopy.position.y+.42+u,-53.1+1.7*Math.sin(a));
        stub.rotation.set(.34*Math.cos(a),a,.42*Math.sin(a));stub.scale.y=.52+.38*Math.sin(a+j);stub.updateMatrix();
        stream.setMatrixAt(j,stub.matrix);
      }
      stream.instanceMatrix.needsUpdate=true;
    }
    if (wing.visible) {
      const t=seconds*.74, {first,last,delta}=this;
      const dt = Math.max(0,seconds-this.lastTime);
      this.lastTime=seconds;
      if(this.trim!==s.trim) {
        // One third of a turn moves the handle to the next wind stop.
        this.angle=(s.trim-1)*Math.PI*2/3;
        this.trim=s.trim;
      }
      winch.axis.rotation.x+=(this.angle-winch.axis.rotation.x)*(1-Math.exp(-7*dt));
      wing.position.set(68+Math.sin(t)*2,KITE.line.y+8+s.trim*2+Math.sin(t*3)*.47,-43.3+2*Math.cos(.53*t));
      wing.rotation.set(.21+.13*Math.sin(t),Math.PI-.38,.34*Math.cos(t*1.9));
      first.set(KITE.line.x,KITE.line.y+1.237,KITE.line.z);
      last.copy(first);
      for(let j=0;j<cord.count;j++) {
        const u=(j+1)/cord.count, sag=u*(1-u)*(2.1-s.trim);
        const p=stub.position.lerpVectors(first,wing.position,u);
        p.y-=sag*2.93;
        p.x+=sag*.44*Math.sin(t*3-u*1.8);
        delta.subVectors(p,last);
        stub.scale.set(1,delta.length()+.002,1);
        stub.quaternion.setFromUnitVectors(this.unit,delta.normalize());
        last.copy(p);
        p.addScaledVector(delta,-.5*(stub.scale.y-.002));
        stub.updateMatrix(); cord.setMatrixAt(j,stub.matrix);
      }
      cord.instanceMatrix.needsUpdate=true;
    }
  }
}
