import * as T from 'three/webgpu';
import { Fittings as Geo, lettering, metalwork } from './fixtures';

const rust = 0x903f26, lead = 0x354549, iron = 0x485962, yellow = 0xe9a42d, soot = 0x231e24;
const steel = 0x9ea3a2, chalk = 0xfdf5ca;
const point = (x:number,y:number,z:number)=>new T.Vector3(x,y,z);
const rnd = (i:number)=> Math.sin(4721 * i + 341.17) * .5 + .5;
function solid(g:Geo, metalness=.29) {
  return metalwork(g, new T.MeshStandardMaterial({ vertexColors:true, roughness:.62, metalness, side:T.DoubleSide }));
}

// One slab behind the fissure keeps the yard out of the gap. Independent
// jagged skins move under the passing train, exposing a fresh mineral edge.
function split(side:number) {
  const g = new Geo();
  const lip = (i:number) => -.57 + .023*Math.sin(i*.64) + .017*(rnd(i)-.42) + .004*side;
  let y=0, x = lip(0);
  for(let i=1;i<=113;i++){
    const next = lip(i), top=i*.036;
    const a=point(x,y,-.92), b=point(next,top,-.92);
    g.hex(i%11===0 ? 0xa79377 : 0xafa081).quad(a,b,point(-.57+.693*side,top,-.92),point(-.57+.693*side,y,-.92));
    g.hex(i%3 === 0 ? 0x655247 : 0x887864).quad(a,b,point(next,top,-1.006),point(x,y,-1.006));
    if(i%3)g.hex(i%2?0x725d4d:0xc2ae86).tube([a,b],.001+.004*rnd(7*i),4);
    if(i%7===0){
      const d = .045+rnd(i*19)*.114;
      g.hex(0x514132).tube([a,point(x+side*d*.37,y+.036,-.918),point(x+side*d*.61,y+.022,-.918),point(x+side*d,y+.081,-.918)],.0024,4);
    }
    if(side===1&&y>.94&&y<1.54){
      g.hex(chalk).tube([point(-.423+.007*Math.sin(i*.5),y,-.916),point(-.423+.007*Math.sin((i+1)*.5),top,-.916)],.005+.002*rnd(i),5);
      g.hex(chalk).box(i%4? .043 : .083,.003,.005,-.394,y,-.915);
    }
    x = next;y = top;
  }
  for(let k=1;k<=665;k++){
    const p=-.57+(.061+rnd(k*4)*.624)*side;
    const h = .003 + Math.pow(rnd(k*7),7)*.031;
    g.hex([0x9a876a,0xc9b492,0x877561,0x96856e][k%4]).box(.001+rnd(k*3)*.006,h,.001,p,rnd(k*11)*3.68,-.919);
  }
  return solid(g,.02);
}

export function faultPier() {
  const root=new T.Group(), g=new Geo();
  g.hex(soot).box(1.395,4.02,.66,-.57,2.015,-1.34);
  g.hex(lead).box(1.613,.23,1.014,-.57,.126,-1.302);
  for(const x of [-1.31,.17]){
    g.hex(yellow).box(.097,4.17,.897,x,2.083,-1.3);
    g.hex(soot).box(.056,3.62,.021,x,2.21,-.843);
    for(let i=0;i<16;i++)g.hex(rust).drum(.035,.027,.036,6,x,.369+.214*i,-.817,'z');
  }
  for(const y of [.55,1.877,3.16]){
    for(const side of [-1,1]){
      g.hex(iron).box(.713,.307,.16,-.57+.387*side,y,-.941);
      g.hex(lead).box(.671,.243,.037,-.57+.401*side,y,-.853);
      for(const offset of [-.128,.128])g.hex(rust).box(.709,.017,.015,-.57+.389*side,y+offset,-.85);
      for(const x of [.24,.52,.66]){
        g.hex(soot).drum(.039,.039,.023,12,-.57+side*x,y,-.828,'z');
        g.hex(steel).drum(.028,.028,.037,6,-.57+side*x,y,-.813,'z');
      }
    }
    for(let i=0;i<4;i++){
      const good = i===0 || i===2, v = y+(i-1.5)*.067;
      for(const side of [-1,1]){
        g.hex(good?steel:rust).box(good?.17:.123,.036,.061,-.57+side*(good?.083:.115),v,-.807);
        for(let k=0;k<7;k++){
          g.hex(k%3===0 ? 0x6a6261 : steel).sphere(.011,-.57+side*(.137+.008*k),v-.017+k*.0056,-.773,6,4);
        }
        if(!good){
          g.at(-.57+side*.055,v,-.786,side*.47,0,side*.31);
          g.hex(0xb3502e).box(.05,.04,.057);g.pop();
        }
      }
    }
  }
  // The yellow gantry line follows the pier up to the red main.
  for(let i=0;i<6;i++){
    const y=4.08+3.48*i;
    g.hex(lead).box(1.488,3.48,.85,-.57,y+1.74,-1.324);
    g.hex(iron).box(1.724,.143,1.023,-.57,y,-1.324);
    for(const side of [-1,1]){
      g.hex(yellow).box(.15,3.48,.94,-.57+.7*side,y+1.74,-1.324);
      g.at(-.57,y+1.74,-.868,0,0,side*.359);
      g.hex(i%2?iron:yellow).box(.137,3.65,.088);g.pop();
    }
  }
  g.hex(yellow).box(12.38,.38,.94,-5.12,4.27,-1.327);
  for(const y of [4.04,4.54])g.hex(iron).box(12.39,.12,1.06,-5.12,y,-1.32);
  const p = lettering(768,196,c=>{
    c.fillStyle='#dda030';c.fillRect(0,0,768,196);c.fillStyle='#302923';
    c.font='800 95px serif';c.fillText('下 環   K-18',28,100);
    c.font='bold 42px monospace';c.fillText('LOWER RING   /   PIER 06',34,164);
  });
  const name=new T.Mesh(new T.PlaneGeometry(1.29,.33),p);
  name.position.set(-.57,2.711,-.896);
  const a=split(-1), b=split(1);
  root.add(a,b,solid(g),name);
  return {root, strain(n:number) {a.position.x=-n*.029;b.position.x=n*.019; b.position.y=-n*.017;}};
}
