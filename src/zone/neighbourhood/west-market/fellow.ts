import { Object3D, Vector3, type Group } from 'three/webgpu';
import type { Hero } from '../../../hero/hero';
import { hairOf } from '../../../hero/cuts';
import type { Outfit } from '../../../hero/garments';
import { BRASS, WOOD } from '../../../look/things/make';
import { Standing } from '../../../one/standing';
import { partsOf } from '../../../yard/parts';
import { stands } from '../../city/now';
import type { Role } from '../../stories/story';
import type { Scenery } from '../scenery';
import { handsOf } from './carry';
import { board } from './forks';
import { goods, objects, POLE, TOWEL } from './jobs';
import { red } from './reed';
import { stops, turns } from './stops';
import { partner, pointAt, startOf } from './turns';

const role: Role = {
  seed: 9167,
  params:{ height:1.67, build:.11, sex:0, age:27, skin:.53 },
  outfit:{ coat:{ col:[.073,.169,.243], trim:[.775,.453,.145], hem:.77, flare:.044, sleeve:1.43, sash:null, belt:null },
    trousers:[.046,.053,.057], boots:{col:[.037,.024,.018],top:1.16,sole:.014},
    bracers:null,scarf:null,hat:null,sword:false,hook:false,hair:hairOf('fringe'),held:null } as Outfit,
};
const zAxis = new Vector3(0,0,1);
const other = new Vector3();
export function middle(h: Hero, out: Vector3) {
  h.sockets.gripL.getWorldPosition(out);
  h.sockets.gripR.getWorldPosition(other);
  return out.add(other).multiplyScalar(.5);
}

/** Only while there is a paid reason to visit this stair. One fine body
 * comes in behind the fork and is returned when the street is put away. */
export function fellow(street: Scenery) {
  const { o, life } = street, { game } = o;
  let chai: Standing | undefined, over=false, ready: Promise<void> | undefined;
  const a=new Vector3(), b=new Vector3(), span=new Vector3();
  const grips: Object3D[]=[];
  const kit = objects.map(what=>street.add('rope-street',turns[5],s=>board(s,what),{
    range:24, change:()=>!!chai && handsOf(o.visit)?.work.id===POLE && !o.film &&
      goods(handsOf(o.visit)!.occurrence)===what,
  }));
  const line = street.add('rope-street',turns[5],s=>{
    // Two cross grips, linked by a loose loop through the load.
    for (const k of [-1,1]) {
      const z=.5*k;
      s.tube([[-.314,0,z],[.314,0,z]],.029,WOOD,6);
      for(const x of [-.265,.265]) {
        s.tube([[x-.023,0,z],[x+.023,0,z]],.034,BRASS,6);
        s.tube([[x,0,z],[.041*Math.sign(x),-.182,.28*k]],.017,red,5);
      }
    }
  },{range:24,change:()=>!!chai && handsOf(o.visit)?.work.id===POLE && !o.film});
  line.name = 'market/straps';
  kit.forEach((g,i)=>{g.name='market/raised-'+objects[i];});
  const hidden = () => { if(chai)chai.body.group.visible=false; line.visible=false; for(const g of kit)g.visible=false; };
  async function prepare() {
    const parts = await partsOf(role);
    if(over)return;
    const make = await Standing.making(game.scene,role,{...stops.sling,facing:0},{parts,holds:true});
    const s = make();
    if(over){ s.stop(); return; }
    s.body.group.visible=false;
    s.body.group.name = 'market/chai';
    game.light.edge?.on(s.body.group);
    const { view } = game as { view?: { makes?(g: Object3D): Promise<void> } };
    try { await view?.makes?.(s.body.group); }
    catch (error) { s.stop(); throw error; }
    if(over){ s.stop(); return; }
    chai=s;
    s.looks=()=>game.hero.pos;
    s.speaks=()=>life.read(POLE)?.step.startsWith('go') && o.visit.city.clock.now-life.read(POLE)!.updated < 1.05 || false;
  }
  function draw(dt:number){
    if(over)return;
    const pack=handsOf(o.visit), job=life.read(POLE), here=pack?.work.id===POLE;
    if(!stands('rope-street') || o.film || !o.calm || (job?.result || !job && life.read(TOWEL)?.result!=='won')) return hidden();
    const leg=here?pack.leg:job?Number(job.step.slice(4)):0;
    if(!Number.isInteger(leg) || leg<0 || leg>5)return hidden();
    const origin=pointAt(startOf(leg));
    if(!o.near(origin,19))return hidden();
    if(!ready)ready=prepare().catch((e:unknown)=>console.warn('Setting the other end on the board',e));
    if(!chai)return;
    const p=partner(leg,here ? game.hero.pos : origin,here ? pack.upper : job?.who!=='lower');
    const walked=chai.body.group.visible;
    const oldX=chai.pos.x, oldZ=chai.pos.z;
    chai.put(p.x,p.z,p.facing);
    chai.pos.y=p.y-.04;
    chai.body.group.visible=true;
    const vel=chai.st.vel;
    if(walked && dt>0){
      const rate=1/Math.max(dt,Math.hypot(p.x-oldX,p.z-oldZ)/2.24);
      vel.x=(p.x-oldX)*rate;
      vel.z=(p.z-oldZ)*rate;
    }
    chai.bears=here?'load':null;
    if(here && !grips.length){
      for(const socket of [chai.body.sockets.gripL,chai.body.sockets.gripR]){
        const handle=new Object3D();handle.name='held';socket.add(handle);grips.push(handle);
      }
    }
    if(!here)for(const h of grips.splice(0))h.removeFromParent();
    chai.draw(dt);
    if(!here || !game.him.group.visible){
      for(const g of kit)g.visible=false;
      line.visible=false;
      return;
    }
    middle(game.him,a);middle(chai.body,b);
    span.subVectors(b,a);
    const length=span.length();
    span.normalize();
    const cargo:Group=kit[objects.indexOf(goods(pack.occurrence))];
    line.position.lerpVectors(a,b,.5);
    line.quaternion.setFromUnitVectors(zAxis,span);
    line.scale.z=length;
    cargo.position.copy(line.position);
    cargo.position.y-=.238;
    cargo.quaternion.copy(line.quaternion);
  }
  function stop(){
    if(over)return;
    over=true;
    for(const h of grips.splice(0))h.removeFromParent();
    chai?.stop();
    game.extras.delete(extra);
  }
  const extra={draw,stop};
  game.extras.add(extra);
  street.onEnd(stop);
  return { draw, ready:()=>ready };
}
