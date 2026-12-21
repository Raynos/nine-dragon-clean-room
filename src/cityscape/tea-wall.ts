// Seven's old tea advert doubles as the scorecard. Three wax-paper
// slips record which pieces delivered mate, even after a return visit.
import * as T from 'three/webgpu';
import { Rng } from '../core/rng';
import type { TeaTable } from '../chapter/tea-table';
import { Fittings, lettering, metalwork } from './fixtures';

const honey=0xe5a252, reed=0xba702c, brass=0xe1b163, brown=0x49231a, red=0xbb3923;
const teal=0x195454, cream=0xf5d699, charcoal=0x271922;

function advert(ctx:CanvasRenderingContext2D) {
  const rng=new Rng('last tram at seven');
  const ink='#113338', leaf='#1c5753', paper='#f6d498', vermilion='#a53721';
  function fill(paint:string,x:number,y:number,w:number,h:number) {
    ctx.fillStyle=paint; ctx.fillRect(x,y,w,h);
  }
  function stroke(col:string,width:number) {
    ctx.strokeStyle=col; ctx.lineWidth=width; ctx.stroke();
  }
  function ball(x:number,y:number,r:number,col:string) {
    ctx.beginPath(); ctx.arc(x,y,r,0,2*Math.PI); ctx.fillStyle=col; ctx.fill();
  }
  ctx.save();
  ctx.scale(ctx.canvas.width/1200,ctx.canvas.height/700);
  fill(paper,0,0,1200,700);
  fill('#d9a263',22,22,1156,656);
  fill(leaf,26,26,1148,648);
  fill(paper,36,36,1128,628);
  // A winter sun over the tower tram and the hills below the tea gardens.
  const sky=ctx.createLinearGradient(0,50,0,545);
  sky.addColorStop(0,'#f8d899'); sky.addColorStop(1,'#e2a559');
  ctx.fillStyle=sky; ctx.fillRect(48,48,826,540);
  ball(428,267,183,'#c44727');
  for(let i=0;i<36;i++) {
    const x=rng.range(64,766), y=rng.range(100,373);
    fill('#ffe3a991',x,y,rng.range(38,112),rng.range(1,5));
  }
  const hills=['#bd7746','#92492b','#40716a','#23545a'];
  for(const [i,col] of hills.entries()) {
    ctx.beginPath(); ctx.moveTo(48,586);
    for(let x=48;x<874;x+=4) {
      const h=319+i*47-76*Math.cos(x*.01+i*.9)-23*Math.cos(x*.048-i)+rng.range(-9,9);
      ctx.lineTo(x,h);
    }
    ctx.lineTo(874,586); ctx.closePath(); ctx.fillStyle=col; ctx.fill();
  }
  for(let x=48;x<872;) {
    const w=rng.range(27,61), y=rng.range(311,454)+73*Math.sin(x*.024);
    fill(ink,x,y,w,586-y); fill(leaf,x+3,y+4,w*.56,581-y);
    fill(ink,x-3,y-7,w+5,10); fill(ink,x+12,y-19,14,12);
    for(let j=y+12;j<548;j+=22) for(let u=x+7;u<x+w-7;u+=14) {
      fill(rng.chance(.52)?paper:ink,u,j,7,12);
    }
    x+=w+3;
  }
  // Two opposing cabins suspended above the street.
  for(const off of [0,14]) {
    ctx.beginPath(); ctx.moveTo(48,43+off); ctx.quadraticCurveTo(451,251+off,880,69+off);
    stroke(ink,4);
  }
  for(const [x,y] of [[283,131],[657,144]]) {
    ctx.beginPath(); ctx.moveTo(x,y-2); ctx.lineTo(x,y+56); stroke(ink,9);
    fill(ink,x-55,y+45,110,78); fill(paper,x-49,y+50,98,66);
    fill(vermilion,x-46,y+84,92,29); fill(ink,x-61,y+42,122,9);
    for(const u of [-43,-13,17]) fill(ink,x+u,y+56,25,24);
    ball(x,y+99,9,paper);
  }
  fill(vermilion,875,48,276,540);
  ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.font='900 124px "Nine Dragon Song","Songti TC",serif';
  ctx.fillStyle=paper;
  [...'七記茶莊'].forEach((c,i)=>ctx.fillText(c,1013,121+i*132));
  fill(ink,48,568,1103,84);
  ctx.font='700 35px Georgia,serif';ctx.fillStyle=paper;
  ctx.fillText('S E V E N ’ S     •     D R A G O N   G A T E',599,610,1032);
  for(let i=0;i<2600;i++) {
    fill(rng.chance(.6)?'#50270f27':'#ffedc038',rng.range(0,1200),rng.range(0,700),rng.range(.8,4.3),rng.range(1.2,5.9));
  }
  for(const x of [300,601,900]) {
    fill('#260f1524',x,0,3,700); fill('#fff5b328',x+3,0,2,700);
  }
  const shade=ctx.createLinearGradient(0,0,0,700);
  shade.addColorStop(0,'#45160491'); shade.addColorStop(.2,'#fff4c100');
  shade.addColorStop(.73,'#40130706'); shade.addColorStop(1,'#230e0a7a');
  ctx.fillStyle=shade;ctx.fillRect(0,0,1200,700);
  ctx.restore();
}

function steamer(g:Fittings,x:number,z:number,layers:number) {
  g.at(x,.901,z);
  g.hex(brown).cyl(.209,.207,.01,22);
  for(let i=0;i<layers;i++) {
    const b=.01+.123*i;
    g.hex(i%2?reed:honey).cyl(.191,.191,.118,24,0,b,0,'y',false);
    for(const h of [.006,.091]) g.hex(i%2?honey:reed).cyl(.2,.2,.022,24,0,b+h,0,'y',false);
    for(let j=0;j<6;j++) g.at(0,b+.059,0,j*Math.PI/3+i*.27)
      .hex(0x87502d).box(.015,.112,.008,0,0,.197).pop();
  }
  const y=.01+.123*layers;
  g.hex(reed).cyl(.204,.204,.044,24,0,y);
  for(let i=-6;i<=6;i++) g.hex(i%2?honey:0xda8b34)
    .box(2*Math.sqrt(.039-(i*.03)**2),.008,.028,0,y+.046,i*.03);
  g.hex(brown).tube([new T.Vector3(-.06,y+.05,0),new T.Vector3(-.047,y+.09,0),
    new T.Vector3(.047,y+.09,0),new T.Vector3(.06,y+.05,0)],.012,5);
  g.pop();
}

function copperPot(g:Fittings) {
  g.at(-.25,.9,.46);
  // Camping hob, fire grate and a battered copper neck. Geo cylinders
  // start at the given Y. The pot sits on the top of the brass ring.
  g.hex(charcoal).box(.69,.052,.65,0,.026,0);
  g.hex(teal).box(.65,.051,.623,0,.069,0);
  g.hex(brass).box(.653,.007,.625,0,.058,0);
  for(const x of [-.233,.225]) g.hex(brown).drum(.039,.039,.034,10,x,.055,.321,'z');
  g.hex(red).cyl(.242,.242,.014,24,0,.094);
  g.hex(inkMetal).cyl(.23,.222,.027,24,0,.108);
  g.hex(0x974820).cyl(.192,.245,.094,24,0,.135);
  g.hex(0xb15c24).cyl(.245,.257,.067,24,0,.229);
  g.hex(0xca7540).cyl(.257,.224,.055,24,0,.296)
    .cyl(.224,.15,.079,24,0,.351);
  g.hex(brass).cyl(.243,.247,.011,24,0,.222)
    .cyl(.257,.258,.008,24,0,.294)
    .cyl(.161,.161,.009,24,0,.429)
    .cyl(.164,.071,.03,24,0,.443);
  g.hex(charcoal).cyl(.035,.052,.041,12,0,.473);
  g.hex(0xa55724).tube([new T.Vector3(-.174,.223,.022),new T.Vector3(-.29,.26,.022),
    new T.Vector3(-.373,.407,.022),new T.Vector3(-.422,.474,.022)],.05,12);
  g.hex(brass).at(-.422,.474,.022,0,0,.55).drum(.057,.057,.02,14)
    .hex(brown).drum(.044,.044,.004,14,0,.011,0).pop();
  for(const side of [-1,1]) {
    g.hex(charcoal).tube([new T.Vector3(0,.286,side*.263),new T.Vector3(0,.555,side*.237),
      new T.Vector3(0,.629,side*.146),new T.Vector3(0,.629,0)],.021,8);
    g.hex(brass).drum(.041,.041,.044,12,0,.296,side*.26,'z');
  }
  g.hex(brown).drum(.034,.034,.267,10,0,.629,0,'z');
  for(let i=-4;i<=4;i++) g.hex(reed).drum(.035,.035,.011,10,0,.629,.028*i,'z');
  g.pop();
}

// Faint overlapping veils over the spout. The whole plane tilts from its
// foot, so the steam never slides off the end of the kettle.
function steam() {
  const mat=lettering(128,256,ctx=>{
    for(let i=0;i<43;i++) {
      const t=i/43, x=64+Math.sin(t*9)*23*t, y=256-t*255, r=7+t*53;
      const a=ctx.createRadialGradient(x,y,0,x,y,r);
      a.addColorStop(0,'rgba(255,236,207,'+(.095*(1-t)**2)+')');
      a.addColorStop(1,'#ffeccf00');
      ctx.fillStyle=a; ctx.fillRect(x-r,y-r,2*r,2*r);
    }
  });
  mat.transparent=true; mat.depthWrite=false; mat.side=T.DoubleSide;
  const veil=new T.Mesh(new T.PlaneGeometry(.384,.734).translate(0,.367,0),mat);
  veil.position.set(-.678,1.391,.482);
  return veil;
}

export function teaCounter() {
  const g=new Fittings();
  // The door leaves the right-hand receipt rail visible from the entrance.
  g.hex(charcoal).box(3.73,2.47,.074,0,2.106,0);
  for(let i=0;i<27;i++) {
    g.hex([0x593322,0x623627,0x6d402b,0x583526][i%4]).box(.131,2.37,.047,-1.765+i*.136,2.11,.045);
  }
  for(const y of [1.04,3.3]) g.hex(brown).box(3.75,.129,.158,0,y,.078);
  g.hex(0x301616).box(2.22,1.34,.087,-.08,2.295,.106);
  g.hex(brass).box(2.17,1.29,.026,-.08,2.295,.155);
  for(const x of [-1.59,1.47]) {
    g.hex(teal).box(.459,1.78,.097,x,2.212,.111);
    for(const dir of [-1,1]) g.hex(honey).box(.026,1.806,.031,x+dir*.22,2.21,.165);
    for(const y of [1.35,3.07]) g.hex(brass).box(.461,.027,.035,x,y,.162);
  }
  for(const x of [-.905,.74]) {
    g.hex(charcoal).box(.024,.22,.025,x,3.36,.27);
    g.hex(charcoal).box(.024,.025,.23,x,3.46,.16);
  }
  g.hex(teal).box(2.27,.062,.244,-.08,3.237,.249);
  g.hex(cream).drum(.029,.029,2.1,9,-.08,3.179,.314,'x');
  for(const x of [-1.16,1]) g.hex(inkMetal).box(.11,.117,.16,x,3.173,.285);
  copperPot(g);
  // A stamp box, three tins of tea and two stacks of bamboo steamers.
  steamer(g,1.373,.37,4);
  steamer(g,.851,.31,2);
  for(const [x,r,h] of [[-1.43,.152,.412],[-1.075,.134,.291],[-.783,.119,.32]]) {
    g.hex(teal).cyl(r,r,h,14,x,.901,.377);
    g.hex(brass).cyl(r+.007,r+.007,.034,14,x,.901+h,.377);
    g.hex(red).cyl(r*.37,r*.37,.027,10,x,.939+h,.377);
    g.hex(cream).box(r*.9,h*.56,.024,x,.905+.48*h,.372+r);
    for(const y of [.35,.47,.59]) g.hex(brown).box(r*.54,.012,.025,x,.905+y*h,.375+r);
  }
  g.hex(brown).box(.24,.07,.181,.319,.936,.314);
  for(const x of [.25,.32,.39]) g.hex(red).cyl(.027,.024,.074,9,x,.965,.328);
  return g;
}
const inkMetal=0x294448;

function record(ctx:CanvasRenderingContext2D, mask:number) {
  ctx.fillStyle='#143e3a'; ctx.fillRect(0,0,192,768);
  ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillStyle='#ffdb90'; ctx.font='bold 52px "Nine Dragon Song",serif';
  ctx.fillText('殘局',96,55);
  for(let i=0;i<3;i++) {
    ctx.save(); ctx.translate(96,191+209*i); ctx.rotate([-.052,.032,-.017][i]);
    ctx.fillStyle='#102423'; ctx.fillRect(-76,-81,161,192);
    ctx.fillStyle=['#ead6a9','#ffedbc','#e6c89b'][i]; ctx.fillRect(-80,-88,160,190);
    ctx.fillStyle='#6e5942'; ctx.fillRect(-73,-34,146,2);
    ctx.fillStyle='#37281c'; ctx.font='700 35px Georgia,serif'; ctx.fillText(['I','II','III'][i],0,-58);
    ctx.fillStyle='#b45b36'; ctx.fillRect(-15,-96,30,12);
    if(mask & (1<<i)) {
      ctx.translate(4,33); ctx.rotate(-.21);
      ctx.strokeStyle='#a6321c'; ctx.lineWidth=6;
      ctx.beginPath(); ctx.arc(0,0,56,0,2*Math.PI); ctx.stroke();
      ctx.lineWidth=2; ctx.beginPath(); ctx.arc(0,0,49,0,2*Math.PI); ctx.stroke();
      ctx.fillStyle='#9c2f1c'; ctx.font='900 76px "Nine Dragon Song",serif'; ctx.fillText(['俥','兵','傌'][i],0,4);
    } else {
      ctx.strokeStyle='#9a724e'; ctx.lineWidth=2;
      ctx.beginPath(); ctx.arc(0,33,49,0,2*Math.PI); ctx.stroke();
    }
    ctx.restore();
  }
}

export class TeaWall extends T.Group {
  private readonly slips:T.MeshBasicMaterial;
  private mask=0;
  private readonly veil=steam();
  constructor(phone:boolean) {
    super();
    this.name='Seven’s back counter';
    this.position.set(-62.122,0,-39); this.rotation.y=-Math.PI/2;
    this.add(this.veil,metalwork(teaCounter(), new T.MeshStandardMaterial({vertexColors:true,roughness:.66,metalness:.14})));
    const sheet=(mat:T.Material,w:number,h:number,x:number,y:number,z:number)=>{
      const mesh=new T.Mesh(new T.PlaneGeometry(w,h),mat);
      mesh.position.set(x,y,z); this.add(mesh);
    };
    sheet(lettering(phone?720:1200,phone?420:700,advert),2.12,1.237,-.08,2.295,.172);
    sheet(lettering(192,768,ctx=>{
      ctx.fillStyle='#942c19'; ctx.fillRect(0,0,192,768);
      ctx.fillStyle='#ffdd9a'; ctx.font='900 123px "Nine Dragon Song","Songti TC",serif';
      ctx.textAlign='center'; ctx.textBaseline='middle';
      [...'茶樓點心'].forEach((c,i)=>ctx.fillText(c,96,128+i*169));
    }),.411,1.667,-1.59,2.21,.163);
    this.slips=lettering(192,768,ctx=>record(ctx,0));
    sheet(this.slips,.411,1.667,1.47,2.21,.163);
  }
  mark(table:TeaTable,seconds:number) {
    this.veil.rotation.z=.15+.14*Math.sin(seconds*1.92)+.04*Math.sin(seconds*4.1);
    this.veil.scale.y=1+.15*Math.sin(seconds*2.3);
    this.veil.material.opacity=.68+.19*Math.sin(seconds*1.78);
    const mask=Number(table.solved(0))+2*Number(table.solved(1))+4*Number(table.solved(2));
    if(this.mask===mask) return;
    this.mask=mask;
    const canvas=this.slips.map!.image as HTMLCanvasElement;
    record(canvas.getContext('2d')!,mask);
    this.slips.map!.needsUpdate=true;
  }
}
