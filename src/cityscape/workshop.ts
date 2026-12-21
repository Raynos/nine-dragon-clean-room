import * as T from 'three/webgpu';
import type { Chapter } from '../chapter/chapter';
import { LANTERN_CART } from '../chapter/shoes';
import type { Vec } from '../core/hook';
import { SQUARE_Y as Y } from '../ground/atlas';
import { Fittings as Geo, lettering, metalwork } from './fixtures';

const red=0x9e2518, black=0x201817, brass=0xd89f41, green=0x144441, hide=0x623725, flax=0xd6bd90;
function mesh(g:Geo) {
  const m=metalwork(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.62,metalness:.17}));
  m.castShadow=true;
  return m;
}
function nameplate(s:string,w:number,h:number) {
  return new T.Mesh(new T.PlaneGeometry(w,h),lettering(512,160,c=>{
    c.fillStyle='#441312'; c.fillRect(0,0,512,160);
    c.lineWidth=6; c.strokeStyle=c.fillStyle='#ffd184'; c.strokeRect(10,10,492,140);
    c.font='bold 94px serif'; c.textAlign='center'; c.fillText(s,256,115,445);
  }));
}
function cart() {
  const a=new T.Group(),g=new Geo();
  for(const d of [-1,1]){
    // Turned hubs, open spokes, iron tyres, two shafts and a folding foot.
    const x=d*.505;
    g.hex(black).drum(.384,.384,.09,30,x,.384,0,'x',false);
    g.hex(brass).drum(.345,.345,.094,30,x,.384,0,'x',false);
    g.hex(hide).drum(.08,.069,.226,12,x,.384,0,'x');
    for(let i=0;i<8;i++)g.at(x,.384,0,0,i*Math.PI/8).hex(i%2?red:hide).box(.07,.756,.035).pop();
    g.hex(hide).box(.08,.095,2.18,d*.329,.48,.246);
    g.hex(brass).drum(.065,.065,.282,10,d*.329,.48,1.18,'z');
    g.hex(black).box(.072,.46,.088,d*.318,.23,.61);
    for(const k of [-1,1])g.hex(brass).drum(.037,.035,.51,8,d*.432,.728,k*.715);
  }
  g.hex(green).box(.88,.114,1.541,0,.546);
  for(let i=0;i<3;i++) {
    for(const d of [-1,1])g.hex(i===1?red:hide).box(.051,.082,1.434,d*.412,.651+i*.126);
    g.hex(hide).box(.812,.07,1.1,0,.625+i*.124);
  }
  // One wicker chest, a pair of rolled quilts, and the unlit frames of Yee's trade.
  g.hex(flax).box(.735,.36,.67,0,1,.308);
  for(let i=0;i<10;i++)g.hex(hide).box(.742,.008,.681,0,.84+i*.034,.308);
  for(const d of [-1,1]) {
    g.hex(red).box(.041,.363,.702,d*.234,1,.308);
    g.hex(d===1?green:brass).drum(.132,.132,.719,16,0,1.313,.298+d*.154,'x');
    for(const k of [-1,1])g.hex(flax).drum(.137,.137,.034,16,k*.248,1.313,.298+d*.154,'x');
  }
  for(let i=0;i<3;i++){
    const h=1.18+i*.18;
    g.at((i-1)*.24,h,-.346+(i%2)*.173);
    g.hex(i===1?0xc14916:red).sphere(.219,0,0,0,12,9,.99,1.222,.99);
    for(const d of [-1,1])g.hex(brass).drum(.121,.121,.046,12,0,d*.252);
    for(let j=0;j<5;j++)g.at(0,0,0,Math.PI*j/5).hex(brass)
      .tube(Array.from({length:17},(_,k)=>new T.Vector3(.22*Math.cos(k*Math.PI/8),.268*Math.sin(k*Math.PI/8),0)),.006,4).pop();
    g.hex(red).drum(.025,.017,.207,6,0,-.367);
    g.pop();
  }
  const board=nameplate('余  YEE',.827,.256);
  board.position.set(0,.782,-.757); board.rotation.y=Math.PI;
  const side=board.clone(); side.position.set(.497,.788,.042); side.rotation.y=Math.PI/2;
  a.add(mesh(g),board,side);
  const belts=new Geo();
  for(const d of [-1,1]){
    belts.at(0,1.315,.059,0,d*.73);
    belts.hex(black).box(1.017,.082,.091);
    for(const x of [-.478,.478])belts.hex(black).box(.053,.927,.091,x,-.414);
    belts.pop();
  }
  const ties=mesh(belts),notice=nameplate('扣  SEIZED',.676,.212);
  notice.position.set(.527,1.17,.044); notice.rotation.set(.17,1.57,0);
  ties.add(notice); a.add(ties);
  const {x,y,z}=LANTERN_CART; a.position.set(x,y,z);
  return {a,ties};
}

function exit(){
  const a=new T.Group(),g=new Geo();
  g.hex(0x090806).box(1.753,2.442,.067,0,1.221,.03);
  for(const d of [-1,1]){
    g.hex(hide).box(.192,2.61,.313,d*.928,1.305);
    for(const y of [.225,2.275])g.hex(brass).box(.202,.176,.327,d*.928,y);
  }
  g.hex(green).box(2.216,.257,.377,0,2.537);
  for(const y of [.034,2.36])g.hex(brass).box(3.62,.054,.175,-.788,y,.137);
  // Lasts and a boot lying on its side outside the false wall.
  for(const d of [-1,1]){
    g.at(1.44+d*.117,.062,.298,d*.22);
    g.hex(black).sphere(.079,0,0,0,10,4,1,.59,1.96);
    g.hex(hide).drum(.082,.063,.224,10,0,.121,-.061);
    g.pop();
  }
  const leaf=new Geo();
  leaf.hex(green).box(1.7,2.301,.075);
  for(let i=-5;i<=5;i++){
    leaf.hex(i%3?hide:0x7b4433).box(.141,1.381,.027,i*.154,-.446,.051);
    leaf.hex(flax).box(.016,.892,.036,i*.145,.671,.049);
  }
  for(let i=0;i<=5;i++)leaf.hex(hide).box(1.69,.04,.036,0,.24+.16*i,.06);
  for(const y of [-1.03,.19,1.063])leaf.hex(red).box(1.706,.109,.108,0,y,.056);
  leaf.hex(brass).box(.418,.124,.135,.65,-.043,.073).drum(.064,.064,.23,12,.67,-.04,.138,'z');
  const panel=mesh(leaf), sign=nameplate('補鞋   FEI',1.23,.35);
  panel.position.set(0,1.196,.138); sign.position.set(0,.63,.09); panel.add(sign);
  a.add(mesh(g),panel); a.position.set(3,Y-10,88.184);
  return {a,panel};
}
function brake(mended:boolean) {
  const g=new Geo();
  // On the south lever's cross grip. A loose end hangs below the failed strap.
  if(!mended)g.at(-.146,-.104,0,0,0,-.266).hex(hide).box(.074,.316,.056).pop();
  for(let i=0;i<(mended?13:3);i++){
    g.hex(i%2?0x902711:mended?0xb33115:hide).drum(.064,.063,.022,11,-.131+i*.021,0,0,'x');
  }
  if(mended)for(const d of [-1,1])g.hex(brass).drum(.069,.069,.017,12,.138*d,0,0,'x');
  const strap=mesh(g); strap.position.set(56,Y-20+.837,73.344-.391);
  return strap;
}
function prints(x:number,y:number,z:number,count:number,yaw:number) {
  const g=new Geo();
  for(let i=0;i<count;i++){
    const right=i%2===0;
    g.at((right?-.13:.13)+.042*Math.sin(i*1.39),0,i*.628,right?-.14:.17);
    // Fei's lifted right heel presses a much darker crescent into the stone.
    g.hex(right?0x161513:0x413e38);
    for(let j=-6;j<=6;j++) g.at(0,0,-.044,j*.216).box(.024,.004,right?.068:.022,0,0,-.087).pop();
    for(let j=0;j<5;j++)g.box(.12-.003*j*j,.004,.016,0,0,.074+.023*j);
    if(right)for(let j=0;j<4;j++)g.box(.019,.004,.088+j*.013,.022*j-.035,0,-.164);
    g.pop();
  }
  const m=mesh(g); m.castShadow=false; m.position.set(x,y+.011,z); m.rotation.y=yaw;
  return m;
}
export class Workshop {
  private cart=cart();
  private door=exit();
  private straps=[brake(false),brake(true)];
  private trail=[prints(-84.9,Y,85.55,13,2),prints(-49.44,Y-4.5,81.8,11,1.55),
    prints(-16.921,Y-10,79.27,9,1.361),prints(-11,Y-10,80.738,13,.074),prints(-10.39,Y-10,89.15,17,1.33)];
  constructor(scene:T.Scene) { scene.add(this.cart.a,this.door.a,...this.straps,...this.trail); }
  draw(eye:Vec,c:Chapter){
    const near=(m:T.Object3D,d:number)=>m.position.distanceToSquared(eye as T.Vector3)<d*d;
    this.cart.a.visible=near(this.cart.a,36);
    this.door.a.visible=near(this.door.a,32);
    this.cart.ties.visible=!(c.shoes.public&&c.shoes.cleared);
    this.door.panel.position.x=-1.68*c.shoes.panel;
    this.straps.forEach((s,i)=>s.visible=near(s,14)&&Number(c.trolley.repaired)===i);
    for(const m of this.trail)m.visible=near(m,23)&&!c.shoes.cleared;
  }
}
