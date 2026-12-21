import * as T from 'three/webgpu';
import type { Game } from '../game/game';
import { districtShop } from '../chapter/vendors';
import { CART, worktop } from '../look/worktop';
import type { Vec } from '../core/hook';
import { onStall, STALLS, type Counter } from '../places/stack/counters';
import { Fittings as Geo, lettering, metalwork } from './fixtures';

const ink=0x22232b, tin=0x96a09b, brass=0xde9d4b, ivory=0xf2dfb3, red=0xaf3424;
const plank=0x814530, bronze=0x754124, copper=0xcd6845, forest=0x274e47;
const paint={
  smith:[0x31506d, '刀具打磨','SQUARE WORKSHOP','SMITH', '16'],
  pang: [0xb74622, '鐵路物資','RAILWAY SURPLUS','PANG', '09'],
  ho:   [0x225d65, '繩纜帆布','CORD & CANVAS','HO', '27'],
  fei:  [0x8e3028, '飛記鞋檔','BOOTS & REPAIRS','FEI', '18'],
  fong: [0x17796a, '太平醫材','CLINIC SUPPLIES','FONG', '03'],
  chow: [0xa56024, '龍脈五金','SALVAGE & TOOLS','CHOW', '42'],
} as const;

// Painted tin fascia, including the tiny painted fasteners and the faded
// stroke inside the edge of the enamel. Lit from a hood over the ticket.
function nameplate(s:Counter) {
  const [body,zh,title,owner,no]=paint[s.id];
  const mat=lettering(768,144,c=>{
    const enamel='#'+body.toString(16).padStart(6,'0');
    c.fillStyle='#ffdfaa';c.fillRect(0,0,768,144);
    c.fillStyle=enamel;c.fillRect(4,4,760,136);
    c.strokeStyle='#ece3aa';c.lineWidth=2;c.strokeRect(13,12,742,120);
    c.fillStyle='#ffefbf';c.fillRect(23,22,113,100);
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=enamel;
    c.font='bold 24px sans-serif';c.fillText(owner,79,40,106);
    c.font='900 65px sans-serif';c.fillText(no,79,88);
    c.fillStyle='#fff1c9';c.font='900 84px "Nine Dragon Song",serif';c.fillText(zh,326,76,330);
    c.fillRect(505,26,2,92);
    c.font='900 39px sans-serif';
    const split=title.indexOf(' ');
    c.fillText(title.slice(0,split),629,50,208);
    c.fillText(title.slice(split+1),629,96,208);
    for(const x of [11,757])for(const y of [11,133]){
      c.fillStyle='#673631';c.beginPath();c.arc(x,y,4.5,0,Math.PI*2);c.fill();
      c.fillStyle='#bdaa8a';c.fillRect(x-3,y-1,6,2);
    }
  });
  const sign=new T.Mesh(new T.PlaneGeometry(2.325,.437),mat);
  sign.position.set(0,2.294,.33);
  return sign;
}

function trolley(s:Counter,g:Geo) {
  const tone=paint[s.id][0], wood=s.id==='fei'||s.id==='ho';
  // The step is a steel shelf between the axles, with turned box corners
  // and an exposed bank of little drawers for parts.
  g.hex(ink).box(2.11,.64,.672,0,.55,0);
  g.hex(wood?bronze:tin).box(2.16,.071,.7,0,.243,0);
  for(const j of [-1,1]){
    for(const k of [-1,1]){
      g.hex(ink).drum(.136,.136,.099,12,j*.872,.136,k*.283,'z');
      g.hex(tin).drum(.092,.092,.104,10,j*.872,.136,k*.283,'z');
      g.hex(brass).drum(.032,.032,.123,8,j*.872,.136,k*.283,'z');
      g.hex(tone).box(.075,.393,.048,j*.872,.37,k*.244);
    }
    g.hex(tone).box(.055,.634,.706,j*1.057,.581,0);
    g.hex(brass).box(.084,.625,.065,j*1.037,.58,.325);
    g.hex(wood?plank:ink).box(.083,1.36,.084,j*1.046,1.54,-.28);
    for(const y of [1.02,1.81,1.976])g.hex(brass).box(.097,.048,.104,j*1.046,y,-.28);
    g.hex(tone).at(j*1.044,1.955,-.081,0,.848).box(.056,.569,.049).pop();
    for(let row=0;row<3;row++){
      const y=.377+.194*row;
      g.hex(wood?plank:tone).box(.97,.174,.051,j*.499,y,.35);
      g.hex(ink).box(.245,.054,.012,j*.499,y,.378);
      g.hex(brass).box(.211,.021,.043,j*.499,y+.015,.396);
      g.hex(ivory).box(.122,.062,.008,j*.808,y,.379);
      g.hex(red).box(.027,.036,.009,j*.845,y,.384);
    }
  }
  g.hex(wood?plank:tin).box(2.215,.089,.771,0,.924,0);
  g.hex(brass).box(2.25,.026,.791,0,.936,0);
  g.hex(forest).box(1.64,.012,.57,0,.972,.041);
  g.hex(ink).box(2.372,.456,.349,0,2.295,.145);
  g.hex(tone).box(2.413,.083,.867,0,2.538,0);
  g.hex(brass).box(2.427,.026,.085,0,2.518,.408);
  g.hex(ink).box(2.345,.074,.819,0,2.043,-.008);
  for(let i=-6;i<=6;i++){
    g.hex(i%2?tone:ivory).at(i*.175,2.462,-.411,0,-.115).box(.174,.172,.03).pop();
  }
  // Cord for the hand-painted tin and an inspection light above the work.
  g.hex(ink).drum(.009,.009,.179,5,-.922,1.93,.18);
  g.hex(tone).drum(.126,.042,.088,10,-.922,1.837,.18);
  g.hex(brass).drum(.13,.13,.019,10,-.922,1.793,.18);
}

function spool(g:Geo,x:number,y:number,z:number,r:number,color:number){
  g.hex(bronze).drum(r,r,.024,16,x,y+.012,z);
  g.hex(bronze).drum(r,r,.024,16,x,y+r*1.68,z);
  for(let i=0;i<7;i++)g.hex(i%2?color:plank).drum(r*.84,r*.84,r*.222,13,x,y+.024+(i+.5)*r*.219,z);
  g.hex(ink).drum(.028,.028,.012,8,x,y+r*1.69+.013,z);
}

// Square's blade shop. A foot-powered grindstone with its water tray,
// drive belt and unfinished blanks. The narrow hone is in front of the smith.
function smith(g:Geo) {
  g.hex(forest).box(.73,.101,.324,.592,1.035,-.102);
  g.hex(copper).box(.67,.024,.307,.592,1.095,-.102);
  for(const z of [-.245,.04]){
    for (const side of [-1,1])g.at(.629+side*.078,1.216,z,0,0,side*.443).hex(ink).box(.059,.336,.046).pop();
    g.hex(brass).drum(.054,.054,.059,10,.629,1.365,z,'z');
  }
  g.hex(0x756a5a).drum(.261,.261,.142,24,.629,1.365,-.106,'z');
  g.hex(0xa39980).drum(.233,.233,.153,24,.629,1.365,-.106,'z');
  g.hex(bronze).drum(.092,.092,.183,16,.629,1.365,-.106,'z');
  g.hex(tin).drum(.025,.025,.45,9,.629,1.365,-.105,'z');
  g.hex(ink).drum(.047,.047,.042,10,.629,1.365,.09,'z');
  g.hex(bronze).drum(.085,.085,.056,12,.341,1.139,.09,'z');
  for(const side of [-1,1])g.hex(ink).at(.485+side*.044,1.251-side*.046,.09,0,0,-.67+side*.10).box(.012,.371,.027).pop();
  g.hex(brass).drum(.022,.022,.072,8,.341,1.139,.09,'z');
  g.hex(bronze).box(.535,.058,.048,.481,1.959,-.266);
  for(let i=0;i<4;i++){
    const x=.25+i*.148;
    g.hex(plank).drum(.021,.023,.137,7,x,1.879,-.217);
    g.hex(brass).box(.083,.015,.059,x,1.811,-.217);
    g.hex(tin).box(.061,.248,.021,x,1.681,-.217);
    g.hex(0xe2e0d6).box(.013,.247,.013,x+.034,1.681,-.217);
    g.hex(bronze).drum(.012,.012,.074,7,x,1.915,-.215,'z');
  }
  for(let i=0;i<3;i++){
    g.hex([0x633924,0x99523c,0x43556d][i]).at(.193,1.007+.066*i,.217,.19-.04*i)
      .box(.529,.06,.136).hex(brass).box(.054,.063,.139,.184).pop();
  }
}

function pang(g:Geo){
  for(const [x,r,c] of [[.51,.226,copper],[.849,.14,red],[-.869,.146,brass]])spool(g,x,.971,x < 0 ? .135 : -.071,r,c);
  // The striped rack is cut down from the railway's platform fence.
  g.hex(ink).box(.833,.566,.045,.603,1.618,-.306);
  for(let i=0;i<7;i++){
    const x=.252+i*.116;
    g.hex(i%2?brass:red).at(x,1.848,-.274,0,0,-.37).box(.065,.087,.017).pop();
    g.hex(tin).box(.009,.393,.038,x,1.536,-.261);
    g.hex(i%2?copper:ink).drum(.033,.03,.138,6,x,1.434,-.235);
  }
  g.hex(ink).at(-.154,1.008,.118,-.358).box(.652,.06,.183).hex(brass).box(.486,.012,.037,0,.032,-.005).pop();
}

function ho(g:Geo){
  // Tall bolts of sailcloth have visible paper cores.
  for(let i=0;i<4;i++){
    const h=.54+.126*(i%3);
    g.at(.325+i*.183,.982,-.172,0,-.086,i*.032-.05)
      .hex([0xebab56,0xd46746,ivory,0x41a9a3][i]).drum(.096,.096,h,12,0,h/2)
      .hex(plank).drum(.056,.056,.042,9,0,h+.023)
      .hex(brass).drum(.098,.098,.033,12,0,.31).pop();
  }
  for(let i=0;i<4;i++)g.hex([0xc25235,0x2b7e91,0xeece8b,0xcd7953][i]).at(-.818,1.017+.066*i,.124,.053*i).box(.422,.067,.451).hex(brass).box(.035,.068,.46,.114).pop();
  spool(g,.628,.972,.132,.158,ivory);spool(g,.251,.975,.117,.102,0xcd8158);
}

function fei(g:Geo){
  // A post-bed cobbler's machine. Hand wheel, foot, fly shaft and needle.
  g.hex(ink).box(.658,.066,.288,.598,1.021,-.046)
    .drum(.077,.065,.445,10,.796,1.229,-.076)
    .drum(.076,.083,.424,12,.606,1.427,-.076,'x')
    .drum(.071,.042,.193,10,.382,1.351,-.071);
  g.hex(brass).drum(.142,.142,.051,14,.863,1.421,-.08,'x')
    .drum(.007,.007,.198,6,.382,1.168,-.071)
    .box(.067,.017,.052,.382,1.076,-.079)
    .box(.245,.025,.019,.612,1.43,.003);
  g.hex(ink).drum(.102,.102,.057,14,.863,1.421,-.08,'x');
  for(const [i,x] of [-.879,-.693,-.142,.089].entries()){
    const leather=i<2?0x6a3427:0xab532e;
    g.at(x,.982,.167,.129*i-.33)
      .hex(ink).box(.146,.046,.322,0,.023,0)
      .hex(leather).box(.141,.074,.303,0,.082,0).box(.145,.194,.161,0,.149,-.079)
      .hex(brass).box(.148,.014,.165,0,.211,-.079);
    for(let k=0;k<3;k++)g.hex(ivory).box(.066,.012,.016,0,.141+.022*k,.009);
    g.pop();
  }
}

function fong(g:Geo){
  g.hex(forest).box(.786,.921,.073,.598,1.443,-.262);
  for(let j=0;j<3;j++){
    const y=1.012+j*.293;
    g.hex(ivory).box(.781,.034,.242,.598,y,-.173);
    for(let i=0;i<5;i++){
      const x=.311+i*.14, h=(j+i)%2?.143:.188;
      g.hex(i%2?0x724736:0x66a199).drum(.052,.055,h,8,x,y+.016+h/2,-.181);
      g.hex(ivory).drum(.057,.057,.071,8,x,y+h*.501,-.181);
      g.hex(j===1?red:brass).drum(.046,.046,.039,8,x,y+h+.035,-.181);
    }
  }
  for(let i=0;i<2;i++)for(let j=0;j<3;j++)g.hex(i?ivory:0xd3e3da)
    .drum(.07,.07,.154,10,-.88+j*.15+.061*i,1.051+i*.121,.181,'z');
  g.hex(ivory).box(.402,.247,.237,.692,1.11,.18);
  g.hex(red).box(.14,.042,.015,.692,1.109,.305).box(.044,.142,.016,.692,1.109,.305);
}

function chow(g:Geo){
  g.hex(ink).box(.77,.78,.092,.598,1.417,-.279);
  for(let i=0;i<3;i++){
    const x=.361+i*.231;
    g.hex(copper).drum(.043,.043,.673,10,x,1.333,-.121);
    for(const y of [1.162,1.432])g.hex(brass).drum(.063,.062,.081,8,x,y,-.121);
    g.hex(tin).drum(.11,.11,.127,12,x,1.647,-.064,'z');
    g.hex(ivory).drum(.085,.085,.012,12,x,1.647,.005,'z');
    g.hex(red).at(x,1.647,.014,0,0,(i-1)*.814).box(.009,.09,.006,0,.025).pop();
  }
  for(let i=0;i<3;i++){
    const y=1.043+i*.123;
    g.hex(i%2?brass:tin).drum(.064,.064,.417,10,-.765,y,.036,'x');
    g.hex(copper).drum(.081,.081,.063,10,-.592,y,.036,'x');
    g.hex(bronze).drum(.052,.052,.013,10,-.558,y,.036,'x');
  }
  for(let i=0;i<4;i++)g.hex(i%2?tin:plank).drum(.117,.117,.078,8,.069+i*.249,1.023,.203)
    .hex(ink).drum(.065,.065,.011,9,.069+i*.249,1.068,.203);
}

function dress(scene:T.Scene,s:Counter,metal:T.Material,lit:T.Material,phone:boolean) {
  const root=new T.Group(),g=new Geo();
  trolley(s,g); ({smith,pang,ho,fei,fong,chow})[s.id](g);
  g.at(-.54,CART.y,CART.z-s.apron);
  worktop(g,s.id);
  g.pop();
  const frame=metalwork(g,metal);
  frame.castShadow=!phone;
  const lamp=new Geo();
  lamp.drum(.053,.07,.079,10,-.922,1.752,.18)
    .drum(.016,.016,1.489,6,.104,2.01,.315,'x');
  const pilot=metalwork(lamp,lit);
  root.add(frame,nameplate(s),pilot);
  root.rotation.y=s.yaw;root.position.copy(onStall(s));scene.add(root);
  return { root, pilot, id:s.id };
}

export class Outfitters {
  private stalls;
  constructor(scene:T.Scene,metal:T.Material,phone:boolean){
    const lit=new T.MeshBasicMaterial({color:0xffeaa0});
    this.stalls=STALLS.map(s=>dress(scene,s,metal,lit,phone));
  }
  update(g:Game,eye:Vec) {
    for(const {id,root,pilot} of this.stalls){
      const p=root.position;
      root.visible=Math.abs(eye.y-p.y)<21&&(eye.x-p.x)**2+(eye.z-p.z)**2<51**2;
      if(root.visible) pilot.visible=!!districtShop(g,id);
    }
  }
}
