import * as T from 'three/webgpu';
import type { Chapter } from '../chapter/chapter';
import type { Vec } from '../core/hook';
import type { ScenePlayer } from '../scene/player';
import type { LampField } from '../look/lamps';
import { HAWK_RIFLE } from '../combat/boss';
import { HAWK_ARENA } from '../places/stack/hawk';
import { Fittings as Geo, metalwork } from './fixtures';

const zAxis = new T.Vector3(0, 0, 1);
const point = (p:Vec)=>new T.Vector3(p.x,p.y,p.z);
const pi = Math.PI;
const base=0x1e2732, rim=0x839199, silver=0xb8c2c5, shell=0x34404b;

// Carried high, with a cantilever over the breastplate. The coil drops out
// of sight when he goes to the sword, instead of tracking a melee swing.
function rifle(){
  const g=new Geo(),lit=new Geo(), mount=new T.Group();
  g.hex(base).box(.136,.128,.394,-.087,.058,-.311);
  g.hex(shell).box(.094,.131,.245,-.177,.119,-.374);
  g.hex(base).drum(.083,.083,.154,16,-.214,.146,-.397,'x');
  g.hex(rim).drum(.067,.067,.161,16,-.214,.146,-.397,'x');
  g.at(-.073,.07,-.24,.43,-.32,.17);
  g.hex(shell).box(.13,.115,.256);
  g.pop();
  g.hex(base).drum(.069,.053,.37,12,0,0,-.184,'z');
  for(let i=0;i<6;i++)g.hex(i%2?rim:shell).drum(.063,.063,.026,14,0,0,-.29+.032*i,'z');
  g.hex(silver).drum(.071,.068,.071,16,0,0,-.045,'z');
  g.hex(base).drum(.048,.045,.036,16,0,0,-.016,'z');
  lit.color(4.8,.026,.008).drum(.026,.026,.006,14,0,0,.003,'z');
  g.hex(base).box(.085,.08,.188,0,.111,-.212);
  g.hex(base).drum(.038,.038,.301,12,0,.164,-.224,'z');
  g.hex(rim).drum(.046,.043,.036,16,0,.164,-.075,'z');
  lit.color(.09,2.6,3.6).drum(.033,.034,.01,16,0,.164,-.051,'z');
  for(let i=0;i<3;i++)lit.color(.068,2.7,3.6).box(.041,.014,.012,-.101,.088+.018*i,-.107);
  mount.add(metalwork(g,new T.MeshStandardMaterial({metalness:.71,roughness:.29,vertexColors:true})),
    metalwork(lit,new T.MeshBasicMaterial({vertexColors:true})));
  return mount;
}

function filament(alpha:number){
  const m=new T.MeshBasicMaterial({fog:false,color:0xff1908,depthWrite:false,transparent:true,opacity:alpha,blending:T.AdditiveBlending});
  const mesh=new T.Mesh(new T.CylinderGeometry(1,1,1,7,1,true).rotateX(pi/2).translate(0,0,.5),m);
  mesh.frustumCulled=false;
  return mesh;
}

export class HawkSight {
  readonly group = new T.Group();
  private gun=rifle();
  private line=filament(.94);
  private bloom=filament(.14);
  private dot=new T.Mesh(new T.SphereGeometry(.043,10,7),new T.MeshBasicMaterial({color:new T.Color(5,.075,.016)}));
  private flare=new T.Mesh(new T.IcosahedronGeometry(.153,1),new T.MeshBasicMaterial({color:new T.Color(9,3.41,.31)}));
  private light;
  private last = -10;
  private origin=new T.Vector3();
  private hit=new T.Vector3();

  constructor(scene:T.Scene,private readonly chapter:Chapter,private chest:T.Bone,lamps?:LampField){
    this.group.name='Neon Hawk • sight and shoulder mount';
    this.group.add(this.gun,this.line,this.bloom,this.dot,this.flare);
    this.group.visible=false;
    scene.add(this.group);
    this.light=lamps?.add({x:0,y:0,z:0,r:1,g:.02,b:.005,power:0,radius:2.7});
    chapter.g.fight.on(e=>{
      if(e.type!=='strike'||e.tell.attack.id!==HAWK_RIFLE||!e.tell.to||e.tell.cancelled)return;
      this.last=chapter.g.fight.time;
      this.origin.copy(e.tell.at);
      this.hit.copy(e.tell.to);
    });
  }

  draw(eye:Vec, run:ScenePlayer['main']){
    const {group,gun,line,bloom,flare,dot,light,chapter}=this;
    const {g}=chapter;
    const age=g.fight.time-this.last;
    const film=run?.data.id==='window-seat';
    group.visible=false;
    if(light)light.power=0;
    if((run&&!film)||Math.hypot(eye.x+25,eye.y-209,eye.z-34)>73)return;
    const shot=chapter.hawk.state.shot;
    const flash=age>=0&&age<.103;
    if(film){
      const start=HAWK_ARENA.posts[0], t=run.t, lock=run.score.lines.find(l=>l.id==='hawk.dumplings')!.end;
      const sweep=Math.max(0,Math.min(1,(t-lock+1.1)*1.23));
      this.origin.set(start.x+.097,start.y+1.477,start.z-.423);
      this.chest.getWorldPosition(this.hit);
      this.hit.x+=.034*Math.sin(t*1.45)*(1-sweep);
      this.hit.y+=.062+.14*sweep;
      this.hit.addScaledVector(this.origin.clone().sub(this.hit).normalize(),.155);
    } else if(shot) {
      this.origin.copy(shot.from);
      this.hit.copy(shot.to);
    } else if(!flash)return;
    const origin=this.origin, dir=this.hit.clone().sub(origin);
    const range=dir.length();
    if(range<.01)return;
    dir.multiplyScalar(1/range);
    // During the committed part of a tell the audience may have moved
    // behind a pipe. Recheck cover on the locked ray, never follow the dodge.
    const hit=g.fight.phys.cast(origin.x,origin.y,origin.z,dir.x,dir.y,dir.z,range);
    const length=hit?Math.min(range, hit.t):range;
    const hero=g.hero.pos;
    const projection=dir.dot(point(hero).setY(hero.y+1.11).sub(origin));
    const closest=dir.clone().multiplyScalar(projection).add(origin);
    const onTarget=!film&&projection>0&&projection<length&&Math.hypot(closest.x-hero.x,closest.z-hero.z)<.34&&
      closest.y>=hero.y+.09&&closest.y<=hero.y+1.84;
    const end=onTarget ? Math.max(.01,projection-.21) : length;
    const pinned=shot?.locked || flash, pulse=pinned?1.24:1+.14*Math.sin(g.time*13);
    group.visible=true;
    group.position.copy(origin);group.quaternion.setFromUnitVectors(zAxis,dir);
    gun.position.z=flash?-.069*(1-age/.103):0;
    const w=film?.0023:pinned?.019:.014;
    line.scale.set(w*pulse,w*pulse,end);
    bloom.scale.set(w*4.7,w*4.7,end);
    line.material.color.setRGB(flash?6:3.9,flash?1.76:pinned?.132:.009,.008);
    bloom.material.color.copy(line.material.color);
    bloom.material.opacity=film?.073:.12;
    dot.position.z=Math.max(0,end-.018);
    dot.scale.setScalar(film?.255:pinned?1.07:.84);
    flare.visible=flash;
    if(flash)flare.scale.setScalar(1-age/.107);
    if(light){
      const p=dir.clone().multiplyScalar(flash?.24:Math.max(.01,end-.24)).add(origin);
      light.x=p.x;light.y=p.y;light.z=p.z;
      light.power=flash?13:film?.22:pinned?1.82:.75;
    }
  }
}
