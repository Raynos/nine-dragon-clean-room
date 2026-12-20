// Seven marked the spare key and the hatch beneath the sign with the same
// green knot and a numbered slip. Each moving assembly is a single draw.
import * as T from 'three/webgpu';
import type { Geo } from '../look/geo';
import { LATCH } from '../places/stack/storeroom';
import { Fittings, lettering } from './fixtures';

const green=0x21d983, jade=0x15835a, ink=0x201c1e, red=0xad301c, lacquer=0x642218;
const brass=0xc68131, gold=0xf9bb52, dark=0x744126, white=0xf6daa0;
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);

function loop(g:Fittings,r:number,t:number,n:number) {
  g.tube(Array.from({length:n+1},(_,i)=>v(r*Math.sin(2*Math.PI*i/n),r*Math.cos(2*Math.PI*i/n),0)),t,7);
}

// The two strokes of 七 are cut into the enamel. The tag has a brass eyelet.
function seven(g:Fittings) {
  g.hex(lacquer).box(.108,.168,.014,0,-.067,0);
  g.hex(white).box(.098,.158,.004,0,-.067,.008);
  g.hex(brass).drum(.012,.012,.02,10,0,0,0,'z');
  g.hex(ink).drum(.006,.006,.022,8,0,0,0,'z');
  g.hex(red).tube([v(-.038,-.076,.012),v(.034,-.058,.012)],.006,5,true)
    .tube([v(-.012,-.032,.012),v(-.012,-.1,.012),v(-.005,-.108,.012),v(.026,-.108,.012),v(.033,-.094,.012)],.006,5,true);
}

function knot(g:Fittings) {
  for(const s of [-1,1]){
    g.hex(s<0?jade:green).tube([v(0,.033,0),v(.023*s,.048,0),v(.053*s,.028,0),v(0,-.027,.006),
      v(-.037*s,.009,.012),v(-.03*s,.025,.015),v(0,.002,.012),v(.034*s,-.029,0),v(0,-.064,0)],.009,6);
  }
  g.hex(gold).drum(.014,.014,.021,8,0,.052).drum(.015,.016,.017,8,0,-.063);
  g.hex(green).drum(.019,.019,.022,8,0,0,.012,'z');
  g.hex(white).drum(.006,.006,.004,7,-.005,.006,.024,'z');
}

export function brassKey() {
  const g=new Fittings();
  g.hex(green).tube([v(-.035,1.985,.021),v(-.022,1.893,.049),v(.004,1.705,.087)],.011);
  g.hex(jade).tube([v(-.036,1.985,.02),v(-.046,1.899,.056),v(.004,1.705,.087)],.008);
  g.at(.004,1.648,.087); knot(g); g.pop();
  g.hex(green).tube([v(.004,1.589,.087),v(.017,1.474,.057),v(.016,1.438,.095),v(.018,1.476,.119),v(.004,1.59,.091)],.01);
  g.hex(jade).tube([v(.004,1.593,.087),v(-.096,1.498,.074),v(-.127,1.454,.074)],.007);
  g.at(-.127,1.454,.074,-.26,0,-.29); seven(g); g.pop();
  g.at(.018,1.376,.09);
  g.hex(dark); loop(g,.086,.019,22);
  g.hex(gold).at(0,0,.008); loop(g,.086,.014,22); g.pop();
  g.hex(brass); loop(g,.064,.005,20);
  g.hex(gold).drum(.018,.018,.203,10,0,-.194);
  g.hex(brass).drum(.03,.026,.027,10,0,-.116).drum(.024,.024,.012,10,0,-.266);
  g.hex(gold).box(.069,.066,.024,.04,-.223,0).box(.034,.02,.024,.078,-.2,0)
    .box(.052,.021,.024,.087,-.246,0).box(.019,.032,.024,.104,-.24,0);
  g.hex(dark).box(.042,.009,.003,.047,-.221,.012);
  g.hex(white).drum(.021,.021,.006,10,0,-.136);
  return g.pop();
}

function bolt(g:Fittings) {
  g.hex(ink).box(.694,.144,.027,0,0,.152);
  g.hex(brass).box(.676,.127,.036,0,0,.168);
  g.hex(dark).box(.592,.103,.026,0,0,.188);
  g.hex(gold).drum(.029,.029,.63,10,0,0,.217,'x');
  for(const s of [-1,1]){
    g.hex(lacquer).box(.071,.15,.091,s*.227,0,.207);
    g.hex(brass).box(.057,.146,.094,s*.227,0,.21);
    for(const y of [-.049,.049])
      g.hex(gold).drum(.013,.011,.014,8,s*.227,y,.263,'z');
  }
  g.hex(ink).drum(.126,.119,.046,8,0,0,.235,'z');
  g.hex(brass).drum(.114,.114,.042,8,0,0,.265,'z');
  g.hex(dark).drum(.083,.083,.007,16,0,0,.289,'z');
  g.hex(gold).drum(.069,.064,.021,18,0,0,.298,'z');
  g.hex(ink).drum(.02,.02,.006,10,0,.016,.31,'z').box(.019,.047,.008,0,-.017,.31);
  for(const s of [-1,1])
    g.hex(gold).drum(.009,.009,.01,7,s*.083,0,.289,'z');
  g.hex(brass).at(0,-.122,.256); loop(g,.041,.009,13); g.pop();
  g.hex(green).tube([v(.008,-.156,.235),v(-.011,-.165,.274),v(0,-.215,.273)],.01);
  g.at(0,-.273,.273); knot(g); g.pop();
  g.hex(green).tube([v(0,-.333,.273),v(.013,-.386,.264)],.009);
  g.at(.013,-.386,.264,0,0,.13); seven(g); g.pop();
}

// The two sections lift into separate guides behind the shop sign.
export function servingCounter() {
  const g=new Fittings();
  g.hex(0x13292a).box(2.208,1.19,.046,0,.605,.06);
  for(let i=-6;i<=6;i++) {
    const x=i*.164;
    g.hex([0x214d49,0x2a5951,0x275150][(i+6)%3]).box(.158,.963,.042,x,.622,.098);
    g.hex(0x427066).box(.008,.96,.011,x-.072,.622,.117);
  }
  for(const y of [.095,1.099]) {
    g.hex(lacquer).box(2.204,.137,.072,0,y,.126);
    g.hex(brass).box(2.205,.012,.012,0,y+.033,.163);
  }
  for(const side of [-1,1]) {
    const x=.938*side;
    g.hex(dark).box(.117,1.136,.075,x,.584,.138);
    g.hex(lacquer).box(.08,1.118,.08,x,.584,.141);
    g.hex(brass).at(x,.96,.232,0,.63).box(.047,.443,.041).pop();
    g.hex(gold).box(.086,.032,.225,x,1.134,.251);
    for(const y of [.091,.33,.834])
      g.hex(brass).drum(.02,.018,.014,9,x,y,.188,'z');
  }
  g.hex(ink).box(2.203,.065,.264,0,1.142,.202);
  g.hex(lacquer).box(2.202,.084,.331,0,1.186,.218);
  g.hex(red).box(2.204,.021,.338,0,1.221,.219);
  g.hex(gold).box(2.203,.008,.009,0,1.18,.385);
  g.at(0,.91,0); bolt(g); g.pop();
  return g;
}

export function teaGrille() {
  const g=new Fittings();
  g.hex(lacquer).box(2.205,.077,.32,0,1.2,-.134).box(2.205,.102,.096,0,2.492,-.03);
  for(let i=-4;i<=4;i++) {
    if(i===0 || i===1)continue;
    const x=i*.222, h=[.259,.282,.318][(i+4)%3];
    g.at(x,1.239,-.151,i*.087);
    g.hex([0x23624e,0x962e16,0x283e52][(i+6)%3]).cyl(.091,.091,h,12);
    g.hex(brass).drum(.095,.096,.029,12,0,h).drum(.093,.093,.011,12,0,.017);
    g.hex(gold).drum(.05,.053,.014,10,0,h+.02);
    g.hex(white).box(.072,.127,.01,0,h*.55,.091);
    g.hex(red).box(.048,.046,.006,0,h*.55+.024,.097);
    for(const j of [0,1,2])g.hex(ink).box(.006,.031,.005,(j-1)*.014,h*.55-.026,.097);
    g.pop();
  }
  for(let i=-5;i<=4;i++) {
    const x=(i+.5)*.222;
    g.hex(ink).box(.028,1.24,.046,x,1.848,-.006);
    g.hex(0x994026).box(.018,1.24,.009,x,1.848,.019);
    g.hex(brass).box(.031,.058,.048,x,1.281,-.005);
  }
  for(const y of [1.651,2.225,2.437]){
    g.hex(lacquer).box(2.205,.05,.06,0,y,-.005);
    g.hex(brass).box(2.205,.008,.007,0,y,.026);
  }
  for(let i=-4;i<=4;i++)g.hex(0xab542c).at(i*.222,2.33,.003,0,0,Math.PI/4).box(.141,.141,.036).pop();
  return g;
}

// Permanent trim and the hook are batched with the tea racks.
export function teaFascia(g:Geo) {
  g.at(LATCH.x,0,LATCH.z,-Math.PI/2);
  g.hex(0x172e30).box(2.53,1.25,.321,0,3.171,.255);
  for(let i=0;i<8;i++)g.hex(0x294745).box(2.494,.136,.044,0,2.638+.152*i,.406);
  g.hex(lacquer).box(2.536,.077,.432,0,2.565,.259);
  g.hex(gold).box(2.536,.012,.013,0,2.567,.476);
  g.hex(dark).box(1.702,.479,.07,0,2.887,.443);
  for(const s of [-1,1]){
    g.hex(ink).box(.078,2.56,.303,1.147*s,1.28,.095);
    g.hex(lacquer).box(.128,3.46,.112,1.185*s,1.73,.255);
    g.hex(brass).box(.014,3.451,.021,1.157*s,1.73,.312);
    for(const y of [.183,1.194,2.396])
      g.hex(dark).box(.155,.147,.138,1.186*s,y,.258);
  }
  g.pop();
  g.at(-72.06,1.973,-35.54);
  // The existing shelf is 60 cm behind the peg. Bolt the display
  // rail to that shelf, with two small gussets below the tongue.
  for(const s of [-1,1]){
    const x=-.036+s*.45;
    g.hex(lacquer).box(.046,.056,.69,x,.045,-.35);
    g.hex(brass).at(x,-.028,-.478,0,-.47).box(.028,.026,.334).pop();
    g.hex(dark).box(.066,.209,.046,x,-.035,-.619);
  }
  g.hex(lacquer).box(1.094,.065,.086,-.036,.046,-.058).box(.169,.105,.073,-.037,0,-.079);
  for(let i=-1;i<=1;i++){
    const x=-.036+i*.36;
    g.hex(dark).box(.348,.269,.048,x,.189,-.023);
    for(const s of [-1,1]) g.hex(gold).cyl(.009,.009,.022,7,x+.114*s,.046,-.014,'z');
  }
  g.hex(brass).cyl(.024,.024,.144,9,-.036,0,-.113,'z').cyl(.031,.029,.014,9,-.036,0,.028,'z');
  g.pop();
}

// The price cards at the stall and the sign round the back share one
// sheet of lettering and one draw. Both remain after taking the key.
export function teaSigns(phone:boolean) {
  const n=phone?512:1024;
  const paper=lettering(n,n/2,ctx=>{
    ctx.scale(n/1024,n/1024);
    const wash=ctx.createLinearGradient(0,0,0,256);
    wash.addColorStop(0,'#39120d'); wash.addColorStop(.35,'#77251a'); wash.addColorStop(1,'#3e150c');
    ctx.fillStyle=wash; ctx.fillRect(0,0,1024,256);
    ctx.strokeStyle='#dca452'; ctx.lineWidth=6; ctx.strokeRect(14,14,996,228);
    ctx.lineWidth=2; ctx.strokeRect(26,26,972,204);
    ctx.textBaseline='middle';ctx.textAlign='center';
    ctx.fillStyle='#f6d79c';
    ctx.font='bold 134px serif'; ctx.fillText('茶庫',203,127);
    ctx.fillRect(384,54,4,148);
    ctx.font='bold 78px sans-serif'; ctx.fillText('TEA STORES',691,132,534);
    for(const [i,[name,english]] of [['茉莉','JASMINE'],['烏龍','OOLONG'],['普洱','PU’ER']].entries()){
      ctx.save();
      ctx.translate(i*340,256);
      ctx.fillStyle=i===1?'#742515':'#e6ce9f'; ctx.fillRect(0,0,340,256);
      ctx.strokeStyle=ctx.fillStyle=i===1?'#f8d278':'#3e3123'; ctx.lineWidth=4;
      ctx.strokeRect(11,11,318,234);
      ctx.font='bold 113px serif';ctx.fillText(name,170,99);
      ctx.font='bold 42px serif';ctx.fillText(english,170,199);
      ctx.fillRect(58,164,224,2);
      ctx.restore();
    }
    for(let i=0;i<1900;i++){
      ctx.fillStyle=i%3?'#32130913':'#ffc07414';
      ctx.fillRect((i*2063)%1024,Math.sin(i*.226)*245+253,i%29+1,1.4);
    }
  });
  const pos:number[]=[],uv:number[]=[],idx:number[]=[];
  function panel(x:number,y:number,z:number,w:number,h:number,u:number,t:number,span:number,side=false) {
    const j=pos.length/3;
    for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]) {
      const dx=(a-.5)*w;
      pos.push(x+(side?0:dx),y+(b-.5)*h,z+(side?dx:0));
      uv.push((u+4+a*(span-8))/1024,1-(t+4+(1-b)*248)/512);
    }
    idx.push(j,j+1,j+2,j,j+2,j+3);
  }
  panel(LATCH.x-.482,2.887,LATCH.z,1.63,.405,0,0,1024,true);
  for(let i=0;i<3;i++) panel(-72.096+(i-1)*.36,2.162,-35.536,.328,.247,i*340,256,340);
  const sheet=new T.BufferGeometry();
  sheet.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  sheet.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  sheet.setIndex(idx);
  return new T.Mesh(sheet,paper);
}
