// The crosshead pump is visible over the repair stair at the west end
// of Gauge Yard. Its throw and rod length set the actual piston travel.
import * as T from 'three/webgpu';
import type { Vec } from '../core/hook';
import { Geo, S, V3 } from '../look/geo';
import { BOTH, CIRCLE } from './hoist';
import { GAUGE } from '../places/stack/defense';

const IRON=0x4c4b41, DARK=0x241f1d, TEAL=0x246054, GOLD=0xda9b45;
const RED=0xac3825, SOOT=0x49291d, BRASS=0xa97847, WHITE=0xe7cd96;

export const PUMP = {
  x:-8.367, y:GAUGE.pier.y+10.071, z:49.128, radius:3.418, throw:1.803, rod:4.587,
  crown:4.753, bore:7.069, cap:11.413,
};
const {x,y,z,radius,throw:crank,rod} = PUMP;

export function stroke(angle:number){
  const pin=-crank*Math.sin(angle), lift=crank*Math.cos(angle);
  const reach=Math.sqrt(rod*rod-pin*pin);
  return { pin,lift,top:lift+reach,swing:Math.atan2(pin,reach) };
}

function hoop(g:Geo,r:number,w:number,n:number,offset:number) {
  const path=[];
  for(let i=0;i<=n;i++)path.push(V3(Math.cos(CIRCLE*i/n)*r,Math.sin(CIRCLE*i/n)*r,offset));
  g.tube(path,w,6);
}

function flywheel(phone:boolean){
  const g=new Geo(), n=phone?24:40;
  g.hex(RED).surf(S.paintedMetal);
  hoop(g,radius,.284,n,0);
  g.hex(BRASS).surf(S.bareMetal);
  hoop(g,radius-.039,.099,n,.241);
  g.hex(DARK);
  hoop(g,radius-.406,.122,n,.028);
  for(let i=0;i<10;i++){
    g.at(0,0,0,0,0,CIRCLE*i/10);
    g.hex(RED).surf(S.paintedMetal).box(.376,2.877,.373,0,1.909,0);
    g.hex(SOOT).box(.284,2.331,.084,0,1.779,.163);
    g.hex(IRON).box(.098,2.61,.081,0,1.912,.18);
    g.hex(i%5===0?WHITE:GOLD).box(.539,.247,.391,0,3.032,0);
    if(!phone)for(const k of BOTH)
      g.hex(BRASS).cyl(.068,.064,.069,6,k*.167,3.026,.184,'z');
    g.pop();
  }
  g.hex(DARK).surf(S.bareMetal).cyl(.834,.831,.639,n/2,0,0,-.369,'z');
  g.hex(BRASS).cyl(.738,.738,.137,n/2,0,0,.264,'z');
  g.hex(IRON).cyl(.627,.589,.11,n/2,0,0,.401,'z');
  // Cast counterweight opposite the pin.
  g.hex(TEAL).surf(S.paintedMetal).box(.587,3.199,.383,0,.124,.432);
  g.hex(RED).cyl(.674,.613,.459,n/2,0,-1.449,.289,'z');
  g.hex(GOLD).box(.779,.103,.077,0,-1.541,.736);
  g.hex(DARK).cyl(.456,.431,.486,n/2,0,crank,.209,'z');
  g.hex(BRASS).cyl(.288,.265,.654,n/2,0,crank,.514,'z');
  return g.build();
}

function connectingRod(phone:boolean) {
  const g=new Geo(), n=phone?8:14;
  g.hex(IRON).surf(S.bareMetal).box(.344,rod,.199,0,rod*.5,.884);
  for(const d of BOTH) g.hex(BRASS).box(.071,rod-.266,.297,.192*d,rod*.5,.892);
  for(const v of [0,rod]) {
    g.hex(TEAL).surf(S.paintedMetal).cyl(.373,.373,.333,n,0,v,.731,'z');
    g.hex(DARK).cyl(.289,.284,.113,n,0,v,1.059,'z');
    g.hex(GOLD).surf(S.bareMetal).cyl(.157,.157,.138,8,0,v,1.136,'z');
  }
  return g.build();
}

function piston(phone:boolean) {
  const g=new Geo();
  g.hex(IRON).surf(S.bareMetal).box(1.317,.633,.673,0,0,.632);
  g.hex(GOLD).box(1.34,.115,.719,0,.203,.652);
  g.hex(0xc1b29a).cyl(.231,.231,PUMP.crown-.24,phone?8:12,0,.24,.632);
  g.hex(BRASS).cyl(.423,.364,.386,9,0,.259,.632);
  return g.build();
}

export class ReturnPump {
  private readonly group=new T.Group();
  private readonly wheel: T.Mesh;
  private readonly arm: T.Mesh;
  private readonly plunger: T.Mesh;
  constructor(parent:T.Group,material:T.Material,phone:boolean){
    this.group.position.set(x,y,z);
    this.group.rotation.y=Math.PI/2;
    this.group.name='Gauge Yard return pump';
    this.wheel=new T.Mesh(flywheel(phone),material);
    this.arm=new T.Mesh(connectingRod(phone),material);
    this.plunger=new T.Mesh(piston(phone),material);
    this.group.add(this.wheel,this.arm,this.plunger);
    parent.add(this.group);
  }
  update(eye:Vec,seconds:number) {
    this.group.visible=eye.y<225 && Math.abs(eye.z-z)<74 && Math.abs(eye.x-x)<87;
    if(!this.group.visible)return;
    const phase=seconds*.918, angle=phase+.067*Math.sin(phase*2);
    const {pin,lift,top,swing}=stroke(angle);
    this.wheel.rotation.z=angle;
    this.arm.rotation.z=swing;
    this.arm.position.set(pin,lift,0);
    this.plunger.position.y=top;
  }
}

export function pumpFrame(g:Geo,phone:boolean) {
  const n=phone?11:18;
  g.at(x,y,z,Math.PI/2);
  // Two iron jambs bring the main bearings back to the concrete piers.
  g.hex(DARK).surf(S.bareMetal).box(8.827,.832,1.058,0,0,-1.062);
  g.hex(IRON).cyl(.821,.849,1.375,n,0,0,-1.399,'z');
  for(const d of BOTH){
    const u=d*4.194;
    g.hex(TEAL).surf(S.paintedMetal).box(.848,9.719,.977,u,.709,-1.027);
    for(const i of BOTH) {
      g.hex(IRON).box(.186,9.796,1.224,u+.337*i,.709,-.973);
      g.hex(BRASS).box(1.153,.214,1.371,u,3.571*i,-.951);
      g.hex(RED).tube([V3(.289*d,0,-1.188),V3(u,3.563*i,-1.188)],.282,5);
    }
    g.hex(DARK).box(.767,.514,3.667,u,-4.015,-2.163);
    g.hex(IRON).box(.821,.472,2.109,u,5.497,-.661);
    g.hex(RED).box(1.162,.232,1.379,u,.046,-1.064);
    g.hex(GOLD).box(.621,.438,.261,u,-1.79,-.444);
    g.color(1.721,.569,.104).surf(S.emissive).box(.406,.117,.299,u,-1.802,-.389);
    g.hex(BRASS).surf(S.bareMetal).box(.212,4.622,.44,d*.768,4.735,.629);
    g.hex(IRON).box(.227,1.198,.511,d*.773,3.915,.661);
    g.hex(RED).tube([V3(d*.752,5.673,.591),V3(u,5.527,-.918)],.22,5);
  }
  g.hex(TEAL).box(8.91,.512,1.977,0,5.515,-.858);
  g.hex(IRON).box(8.936,.115,2.012,0,5.196,-.858);
  g.hex(RED).cyl(.838,.851,PUMP.cap-PUMP.bore,n,0,PUMP.bore,.632);
  for(const h of [7.112,7.683,10.666,11.291]) {
    g.hex(IRON).cyl(.942,.937,.1,n,0,h,.632);
    g.hex(BRASS).cyl(.949,.949,.061,n,0,h+.117,.632);
  }
  g.color(1.954,.438,.098).surf(S.lacquer).cyl(.924,.924,.161,n,0,7.468,.632);
  g.hex(BRASS).surf(S.bareMetal).tube([V3(0,10.794,.632),V3(-.653,10.817,.631),
    V3(-1.221,10.996,.607),V3(-1.537,11.53,.592),V3(-1.853,11.76,.591)],.307,n);
  g.pop();
}
