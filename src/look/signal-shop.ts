// The electronics shop at the foot of the first stair. The receiver on
// the left has its back off and the worktop in the middle belongs to the
// operator. Keep loose parts over the real shelf, right up to the return.
import type * as T from 'three/webgpu';
import type { Look } from './index';
import { Geo, S, V3, NZ } from './geo';
import { COVERED_ROAD } from './street-plan';

const INK=0x211f20, TIN=0xb4aa96, BONE=0xe4cea2, COPPER=0xaf6232;
const JADE=0x24534d, RED=0xa43620, OAK=0x73462a, HONEY=0xcc9548;
const RUST=0x894935, GUN=0x4b5152, SEA=0x397277, BRASS=0xc6a353, LEAD=0x423832;
const SIDES=[-1,1], TAU=2*Math.PI;
const TAPE={x:-1.464,y:1.619,z:-2.752,hub:.232,axis:.419,front:.247};

function knob(g:Geo,x:number,y:number,z:number,r:number){
  g.hex(INK).surf(S.rubber).cyl(r,r*.948,.029,8,x,y,z,'z');
  g.hex(TIN).surf(S.bareMetal).cyl(r*.803,r*.804,.012,8,x,y,z+.027,'z');
}

// A perforated cloth grille, a tuning scale under glass and the wood
// cheeks of an older portable radio. Cases vary from rosewood to enamel.
function receiver(g:Geo,phone:boolean,w:number,paint:number,open=false) {
  const h=w*.603, d=w*.448;
  g.hex(paint).surf(paint===OAK?S.timber:S.lacquer).box(w,h,d,0,h*.5,0);
  for(const s of SIDES)g.hex(INK).surf(S.rubber).box(.047,.043,d+.009,s*(w*.5-.064),.021);
  g.hex(INK).box(w*.941,h*.819,.024,0,h*.518,d*.5);
  g.hex(0x846849).surf(S.cloth).box(w*.482,h*.716,.022,-w*.187,h*.512,d*.5+.013);
  const n=phone?5:9;
  for(let i=0;i<n;i++)
    g.hex(LEAD).surf(S.paintedMetal).box(.013,h*.716,.019,-w*.187+(i/(n-1)-.5)*w*.423,h*.512,d*.5+.023,NZ);
  g.hex(BRASS).surf(S.bareMetal).box(w*.397,h*.281,.033,w*.264,h*.711,d*.5+.013,NZ);
  g.color(.395,1.482,1.114).surf(S.emissive).box(w*.351,h*.16,.026,w*.264,h*.711,d*.5+.026,NZ);
  g.hex(RED).surf(S.paintedMetal).box(.009,h*.219,.012,w*.23,h*.714,d*.5+.038);
  for(const k of [.154,.373])knob(g,k*w,h*.307,d*.5+.008,w*.066);
  if(!phone)for(let i=-3;i<=3;i++)g.hex(INK).box(.006,h*(i%2?.047:.083),.005,w*(.263+i*.046),h*.671,d*.5+.04);
  if(open){
    // Speaker magnet, copper coil, switch and the flexible lead at the back.
    g.hex(INK).surf(S.rubber).box(w*.872,h*.815,.013,0,h*.51,-d*.5);
    g.hex(JADE).surf(S.lacquer).box(w*.388,h*.711,.024,w*.207,h*.513,-d*.5-.009);
    g.hex(GUN).surf(S.bareMetal).cyl(.061,h*.334,.063,11,-w*.183,h*.531,-d*.5-.066,'z');
    g.hex(COPPER).cyl(.052,.052,.086,9,-w*.183,h*.531,-d*.5-.1,'z');
    for (let j=0;j<4;j++)g.hex(j===1?RED:TIN).box(.029,.138,.034,w*.108+.044*j,h*.411,-d*.5-.034);
    g.hex(RED).surf(S.rubber).tube([V3(-.163,h*.446,-d*.5-.071),V3(-.057,.09,-d*.5-.124),
      V3(.164,.097,-d*.5-.104),V3(.164,.137,-d*.5-.034)],.007,4);
  }
}

// A bowed picture tube. The glass and lacquer surround have the same
// rounded corners. The shop uses colour bars on one and a trace on the other.
function monitor(g:Geo,phone:boolean,w:number,bar:boolean,paint:number) {
  const h=w*.737,d=w*.566;
  g.hex(paint).surf(S.paintedMetal).box(w,h,d,0,h*.5,0);
  g.hex(GUN).surf(S.bareMetal).box(w*.989,h*.938,.066,0,h*.531,d*.5-.014);
  g.hex(INK).surf(S.rubber).box(w*.921,h*.837,.081,0,h*.539,d*.5);
  g.at(-w*.074,h*.553,d*.5+.051);
  const n=phone ? 12 : 24;
  function curve(i:number,scale:number,z:number){
    const angle=i*TAU/n,u=Math.cos(angle),v=Math.sin(angle);
    const c=(t:number)=>Math.sign(t)*Math.abs(t)**.421;
    return V3(c(u)*w*.363*scale,c(v)*h*.361*scale,z);
  }
  for(let i=0;i<n;i++){
    g.hex(TIN).surf(S.bareMetal).quad(curve(i,1,0),curve(i+1,1,0),curve(i+1,.926,.019),curve(i,.926,.019));
    g.hex(bar?0x677d78:0x26443a).surf(S.lacquer)
      .quad(curve(i,.926,.019),curve(i+1,.926,.019),curve(i+1,.647,.043),curve(i,.647,.043));
  }
  g.hex(0x1e3632).surf(S.lacquer).box(w*.493,h*.503,.05,0,0,.016);
  if(bar){
    const bars=[0xe2dbbd,0xeab836,0x55aeb1,0x59a66a,0xb65994,0xcf583f,0x486d8d];
    for(let i=-3;i<=3;i++){
      const h1=(i===3||i===-3?.512:.569)*h;
      g.hex(bars[i+3]).surf(S.emissive).box(w*.081,h1*.821,.023,w*.079*i,h*.038,.036);
      g.hex(i%3===0?INK:i<0?GUN:BONE).box(w*.081,h1*.138,.023,w*.079*i,h*-.229,.036);
    }
  }else{
    for(let i=-2;i<=2;i++) {
      g.color(.092,.287,.186).surf(S.emissive)
        .box(.004,h*.476,.018,w*.089*i,0,.035)
        .box(w*.468,.004,.018,0,h*.096*i,.035);
    }
    const points=[];
    for(let i=0;i<=20;i++) points.push(V3(w*(i-10)*.023,h*(.124*Math.sin(.69*i)+.051*Math.sin(i*.35)),.055));
    g.color(.267,2.382,1.196).surf(S.emissive).tube(points,.009,4);
  }
  g.pop();
  for(const j of [.611,.812])knob(g,w*.377,h*j,d*.5+.039,w*.054);
  for(let i=0;i<4;i++)g.hex(GUN).box(w*.118,.014,.012,w*.372,h*.287+.028*i,d*.5+.041,NZ);
}

function tape(g:Geo,phone:boolean){
  const {x,y,z,hub,axis,front}=TAPE;
  g.at(x,y,z);
  g.hex(OAK).surf(S.timber).box(1.077,.739,.396,0,.369,0);
  g.hex(TIN).surf(S.bareMetal).box(.989,.685,.041,0,.369,.194,NZ);
  for(const s of SIDES){
    g.hex(INK).surf(S.rubber).cyl(.192,.192,.037,phone?11:19,s*hub,axis,.213,'z');
    g.hex(s===1?RUST:COPPER).surf(S.bareMetal).cyl(.122,.122,.022,10,s*hub,axis,.238,'z');
    g.hex(LEAD).tube([V3(s*(hub+.127),axis,front),V3(s*.371,.207,front),
      V3(s*.321,.152,front),V3(0,.152,front)],.011,5);
    g.hex(INK).surf(S.paintedMetal).box(.114,.081,.04,s*.133,.115,.229);
    g.color(1.411,.752,.196).surf(S.emissive).box(.098,.058,.021,s*.133,.12,.245);
    knob(g,s*.413,.133,.212,.043);
  }
  g.hex(GUN).box(.157,.109,.061,0,.237,.228);
  for(let i=0;i<4;i++)g.hex(i===3?RED:INK).box(.057,.034,.068,(i-1.5)*.067,.045,.22);
  g.pop();
}

function tray(g:Geo,w:number,phone:boolean) {
  g.hex(INK).surf(S.timber).box(w,.484,.46,0,.244,0);
  for(let j=0;j<3;j++)for(let i=0;i<4;i++){
    const x=w*(i-1.5)*.247,y=.088+.157*j;
    g.hex((i+2*j)%5===0?JADE:OAK).box(w*.241,.143,.067,x,y,.223,NZ);
    g.hex(BONE).surf(S.paper).box(w*.121,.044,.012,x,y+.028,.261,NZ);
    if(!phone)g.hex(BRASS).surf(S.bareMetal).box(.057,.015,.023,x,y-.026,.269,NZ);
  }
}

function inventory(g:Geo,phone:boolean,w:number,d:number) {
  const x1=w*.5-.197,back=.192-d;
  g.hex(GUN).surf(S.paintedMetal).box(w-.432,2.221,.057,0,1.971,back);
  for(const x of [-3.092,-2.074,-.866,.719,1.764,3.073]){
    g.hex(JADE).surf(S.paintedMetal).box(.054,2.123,.562,x,1.924,back+.326);
    g.hex(BRASS).surf(S.bareMetal).box(.061,.087,.591,x,2.614,back+.329);
  }
  for (const h of [.872,1.619,2.406,2.987]){
    g.hex(OAK).surf(S.timber).box(2*x1-.117,.052,.627,0,h-.027,back+.327);
    g.hex(INK).surf(S.bareMetal).box(2*x1-.19,.076,.054,0,h-.026,back+.632,NZ);
    if(h>1){
      for(const x of [-2.423,-.375,1.837]){
        g.color(.931,.757,.417).surf(S.emissive).box(1.281,.027,.051,x,h-.068,back+.558,NZ);
      }
    }
  }
  for(const y of [.224,.663]){
    g.hex(INK).surf(S.timber).box(w-.48,.026,.034,0,y-.203,back+.688,NZ);
    for(let i=-3;i<=3;i++){
      const x=i*.881;
      g.hex(i===1&&y<.5?JADE:OAK).surf(S.timber).box(.838,.369,.036,x,y,back+.683,NZ);
      g.hex(LEAD).box(.217,.056,.058,x,y+.09,back+.708,NZ);
      g.hex(BRASS).surf(S.bareMetal).box(.165,.026,.039,x,y+.102,back+.746,NZ);
      if(y>.5)g.hex(BONE).surf(S.paper).box(.171,.075,.02,x-.223,y-.027,back+.699,NZ);
    }
  }
  tape(g,phone);
  const items:[number,number,number,number][]=[
    [-2.604,1.619,.763,JADE],[-.414,.872,.681,OAK],[.325,.872,.603,RED],
    [1.219,1.619,.684,BONE],[2.462,1.619,.773,OAK],[-2.62,2.406,.633,BONE],
    [-1.326,2.406,.646,RED],[2.193,2.406,.53,SEA]
  ];
  for(const [x,y,size,c] of items){
    g.at(x,y,back+.348,Math.sin(x*4.23)*.072);
    receiver(g,phone,size,c);
    g.pop();
  }
  g.at(-1.427,.872,back+.315);monitor(g,phone,.911,false,JADE);g.pop();
  g.at(.011,1.619,back+.319);monitor(g,phone,.903,true,OAK);g.pop();
  for(const [x,y,w] of [[2.412,.872,1.096],[-.093,2.406,1.334],[-2.603,.872,.859]]){
    g.at(x,y,back+.317);
    tray(g,w,phone);
    g.pop();
  }
  for(let j=0;j<2;j++){
    g.hex(j?SEA:INK).surf(S.paintedMetal).box(.836,.284,.496,1.234,.872+.144+j*.301,back+.303);
    for(const s of SIDES)knob(g,1.231+s*.292,1.051+j*.301,back+.542,.053);
    g.hex(INK).box(.397,.093,.067,1.235,1.063+j*.301,back+.532);
    for(let k=0;k<5;k++)
      g.color(j?.36:1.13,j?1.36:.71,.4).surf(S.emissive).box(.049,.036,.016,1.101+.067*k,1.062+.301*j,back+.567);
  }
  for(let i=0;i<7;i++){
    const h=.312+Math.cos(i*9.16)*.053;
    g.hex([RED,JADE,BONE,LEAD][i%4]).surf(S.paper).box(.097,h,.349,.873+.118*i,2.406+h*.5,back+.319);
    g.hex(TIN).box(.084,.152,.017,.873+.118*i,2.58,back+.489,NZ);
  }
}

function loops(g:Geo,x:number,y:number,r:number,z:number,dye:number,n:number) {
  const path=[];
  for(let i=0;i<=n;i++){
    const a=i/n*Math.PI*2;
    path.push(V3(x+Math.sin(a)*r,y+1.21*r*Math.cos(a),z));
  }
  g.hex(dye).surf(S.rubber).tube(path,.037,5);
  g.hex(BONE).surf(S.paper).box(.087,.123,.092,x+r,y,z);
  g.hex(BRASS).surf(S.bareMetal).box(.071,.068,.181,x,y+r*1.19,z-.074);
}

// Keep the deep parts on the wall above standing height. Underneath,
// shallow service plates, job tickets, test leads and the fuse board.
function ends(g:Geo,w:number,phone:boolean) {
  for(const s of SIDES) {
    g.at(s*(w*.5-.18),0,-1.548,-s*Math.PI/2);
    g.hex(JADE).surf(S.paintedMetal).box(2.786,1.286,.052,0,1.887,.02);
    g.hex(s===1?0x733e22:0x413832).surf(S.timber).box(2.689,1.171,.047,0,1.884,.042);
    g.hex(INK).box(2.93,.1,.219,0,2.571,.09);
    for(const x of [-1.284,-.578,.571,1.281]){
      g.hex(TIN).surf(S.bareMetal).box(.036,1.109,.035,x,1.875,.078);
      const dx=x>0?-.148:.148;
      g.hex(INK).tube([V3(x,2.479,.084),V3(x,2.741,.077),V3(x+dx,2.918,.139),
        V3(x+dx,2.963,.166)],.027,5);
    }
    g.hex(JADE).surf(S.paintedMetal).box(2.875,.108,.216,0,2.986,.063);
    // Coils hang around a peg. A pair of strips bind each bundle.
    if (s===1) for(let k=0;k<3;k++){
      const x=(k-1)*.363;
      loops(g,x,2.058,.134+.015*k,.108,[INK,RED,SEA][k],phone?9:14);
      g.hex(k===1?RED:INK).surf(S.rubber).tube([V3(x+.132,2,.106),V3(x+.124,1.594,.102),
        V3(x+.046,1.434+.052*k,.095)],.012,4);
    }
    else {
      // One return carries loudspeakers from three different cabinets.
      g.hex(INK).surf(S.lacquer).box(.939,.942,.078,0,1.887,.092);
      for (const [x,y,r] of [[-.124,1.945,.304],[.291,1.624,.147],[.299,2.196,.102]]) {
        const n=phone ? 9 : 14;
        g.hex(TIN).surf(S.bareMetal).cyl(r,r,.032,n,x,y,.116,'z');
        g.hex(0x694e3b).surf(S.paper).cyl(r*.903,r*.348,.054,n,x,y,.145,'z');
        g.hex(INK).surf(S.rubber).cyl(r*.359,r*.313,.029,n,x,y,.19,'z');
      }
      g.hex(RED).surf(S.rubber).tube([V3(-.103,1.643,.149),V3(.071,1.508,.167),
        V3(.266,1.498,.155),V3(.337,1.591,.146)],.01,4);
    }
    if(s===1) {
      // An enamel backplate for the dry shelf tools. Keep the fuse box on the other wall.
      g.hex(JADE).surf(S.paintedMetal).box(.797,.637,.031,1.018,1.914,.084);
    } else {
      g.hex(TIN).surf(S.paintedMetal).box(.522,.833,.082,s*.909,1.922,.098);
      for(let j=0;j<3;j++){
        const x=s*.909+(j-1)*.143;
        g.hex(INK).surf(S.rubber).box(.113,.496,.052,x,1.837,.151);
        g.hex(j===1?RED:BONE).surf(S.lacquer).box(.117,.137,.058,x,1.71+j*.115,.164);
      }
      g.hex(LEAD).box(.412,.153,.04,s*.909,2.199,.152,NZ);
      g.color(1.541,.373,.046).surf(S.emissive).box(.059,.063,.032,s*.815,2.202,.171);
    }
    for(let k=0;k<6;k++){
      const x=-s*.914+(k%3-1)*.196,y=k<3?1.667:2.158;
      g.at(x,y,.088,0,0,Math.sin(k*17)*.096);
      g.hex(k%3===0?HONEY:BONE).surf(S.paper).box(.187,.277,.013);
      if(!phone)for(let j=0;j<3;j++)g.hex(j?GUN:RED).box(.125-j*.013,.013,.012,0,.085-.054*j,.009,NZ);
      g.hex(INK).box(.071,.034,.028,0,.132,.016,NZ);
      g.pop();
    }
    g.pop();
  }
}

export function repairShop(g:Geo,w:number,d:number,phone:boolean) {
  inventory(g,phone,w,d);
  ends(g,w,phone);
  g.at(-1.551,.94,-.27,.071);receiver(g,phone,.835,OAK,true);g.pop();
  g.at(.226,.94,-.327,-.16);receiver(g,phone,.672,SEA);g.pop();
  g.hex(TIN).surf(S.bareMetal).tube([V3(.352,1.339,-.414),V3(.604,1.893,-.458)],.012,5);
  for(const x of [-1.976,.613])g.hex(JADE).surf(S.paintedMetal).box(.069,.861,.062,x,.466,.063);
  for(const h of [.175,.836])g.hex(JADE).surf(S.paintedMetal).box(2.681,.053,.069,-.681,h,.059);
  g.hex(INK).surf(S.rubber).box(.89,.425,.044,-1.359,.489,.065,NZ);
  for (let j=-3;j<=3;j++)g.hex(TIN).surf(S.bareMetal).box(.843,.026,.049,-1.359,.489+j*.049,.084,NZ);
  for(let i=0;i<3;i++){
    const x=-.438+i*.251;
    g.at(x,.586,.081,0,0,Math.cos(i*21)*.09);
    g.hex(i===1?0xb4c4a3:BONE).surf(S.paper).box(.219,.277,.008);
    g.hex(RED).box(.119,.038,.013,0,.073,.008);
    g.hex(LEAD).surf(S.bareMetal).box(.082,.043,.026,0,.133,.015);
    g.pop();
  }
  // New lengths are cut from rolls suspended clear of the aisles.
  for(let j=0;j<3;j++) {
    const x=-2.448+.951*j;
    const drop=.129*Math.sin(j*2.106);
    g.hex(j===1?RED:INK).surf(S.rubber).tube([V3(x,3.277,-.971),V3(x,2.808+drop,-.997),
      V3(x+.102,2.608+drop,-.946),V3(x+.236,2.551+drop,-.926),V3(x+.397,2.583+drop,-.934),
      V3(x+.504,2.698+drop,-.951),V3(x+.544,3.275,-.987)],.018,5);
  }
}

function spool(g:Geo,phone:boolean) {
  const n=phone?10:16;
  g.hex(GUN).surf(S.bareMetal).cyl(.164,.164,.021,n,0,0,-.019,'z');
  g.hex(TIN).cyl(.151,.154,.019,n,0,0,-.006,'z');
  for(let i=0;i<3;i++){
    g.at(0,0,0,0,0,TAU*i/3);
    g.hex(INK).surf(S.rubber).cyl(.039,.043,.017,7,0,.092,.009,'z');
    g.hex(BRASS).box(.039,.126,.009,0,-.083,.015,NZ);
    g.pop();
  }
  g.hex(LEAD).surf(S.bareMetal).cyl(.042,.045,.037,7,0,0,.01,'z');
  g.hex(BONE).box(.023,.053,.013,0,0,.043);
}

export function playback(look:Look,root:T.Group){
  const shop=COVERED_ROAD.shops.find(s=>s.id==='radio')!;
  const spools=SIDES.map(side=>{
    const mesh=look.kit.chunk(), g=new Geo();
    spool(g,look.tier.name==='phone');
    mesh.addGeo(g);
    const part=mesh.build();
    part.name='Covered Road • tape spool';
    part.position.set(shop.x-TAPE.x-TAPE.hub*side,shop.y+TAPE.y+TAPE.axis,shop.wall-TAPE.z-.272);
    part.rotation.y=Math.PI;
    part.traverse(o=>{o.castShadow=false;o.userData.moving=true;});
    root.add(part);
    return part;
  });
  return (time:number)=>{
    // Both hubs pull at the same tape speed.
    for(const part of spools)part.rotation.z=-time*.962;
  };
}
