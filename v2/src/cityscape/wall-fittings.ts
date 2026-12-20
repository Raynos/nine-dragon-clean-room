// Reconditioned cold-room doors, drive sheaves and gauges. The dark
// recess is a real backing plate, with the controls proud of its face.
import { Geo, S, NX, NZ, PX, V3 } from '../look/geo';
import type { Rng } from '../look/rng';

import type { Fitting } from '../ground/shop-fronts';
export type { Fitting } from '../ground/shop-fronts';
const IRON=0x333531, INK=0x171c1f, MOSS=0x296656, YELLOW=0xcd9033, COPPER=0x9e5431;
const TIN=0xb8b5a4, TILE=0x548782, PAPER=0xe8d3a7, DARK=0x293f44, WINE=0x902d21, STEEL=0x77786d;
const BOTH=[-1,1], END=NX|PX|NZ, TAU=2*Math.PI;

// Paper goods on the walk to the lantern maker. The alternating depth
// is the actual fold in the paper. The bamboo ribs meet at a single pin.
function fan(g:Geo, x:number, radius:number, dye:number, phone:boolean) {
  const folds=phone?12:20;
  const point=(u:number,v:number,out:ReturnType<typeof V3>)=>{
    const theta=(u-.5)*2.493, d=radius*v;
    const crease=Math.cos(u*folds*Math.PI);
    out.set(Math.sin(theta)*d, Math.cos(theta)*d, .126+.036*crease*v);
  };
  g.at(x,1.264,0);
  g.hex(dye).surf(S.paper).grid(folds,1,(u,v,p)=>point(u,.283+.717*v,p));
  g.hex(PAPER).grid(folds,1,(u,v,p)=>{ point(u,.826+.079*v,p);p.z+=.002; });
  g.hex(0xc79254).surf(S.timber);
  for (let i=0;i<=folds;i+=2) {
    const p=V3(0,0,0);
    point(i/folds,i===0||i===folds?1:.389,p);
    g.tube([V3(0,0,.134),p],.011,4);
  }
  g.hex(YELLOW).surf(S.bareMetal).cyl(.029,.029,.039,7,0,0,.134,'z');
  g.pop();
}

export function paperGoods(g:Geo,w:number,r:Rng,phone:boolean) {
  const timber=r.pick([0x673b2b,0x4f3824,0x5f3025]);
  g.hex(0x2c1c18).surf(S.timber).box(w,2.378,.082,0,1.852,.042,NZ);
  for(const d of BOTH){
    g.hex(timber).box(.166,3.274,.14,d*(w*.5-.051),1.9,.082,NZ);
    g.hex(WINE).box(w*.479,.544,.049,d*w*.244,.695,.107,NZ);
    g.hex(YELLOW).surf(S.bareMetal).box(.036,.17,.054,.139*d,.687,.149,NZ);
  }
  for(const y of [1.026,2.189,2.691,3.471]) {
    g.hex(timber).surf(S.timber).box(w,.103,.172,0,y,.096,NZ);
    g.hex(COPPER).surf(S.bareMetal).box(w+.02,.019,.032,0,y-.031,.171,END);
  }
  for(const d of [-1,0,1]) {
    const radius=w*(d?.138:.163), x=d*w*.302;
    fan(g,x,radius,d===0?0xbc3720:d>0?0x65978e:0xe7b764,phone);
    // Bundled sheets in three coloured lots. The bands are paper, too.
    const n=r.int(3,5), dye=r.pick([WINE,0xb24d26,TILE,0x886b36]);
    for(let i=0;i<n;i++)g.hex(i%2?dye:0xe2b669).surf(S.paper)
      .box(w*.216+.024*(i%2),.066,.086,x,2.273+i*.068,.119,NZ);
    g.hex(PAPER).box(.096,n*.068+.004,.11,x,2.239+n*.034,.117,NZ);
  }
  // Three little lanterns hung under the lintel. On the unfinished one
  // the opening between the ribs reveals the back of the cabinet.
  for (const d of [-1,0,1]) {
    g.at(d*w*.291,3.076,.329);
    g.hex(IRON).surf(S.bareMetal).box(.048,.051,.381,0,.381,-.139,NZ);
    g.hex(INK).cyl(.019,.019,.189,5,0,.209);
    for (const s of BOTH)g.hex(YELLOW).cyl(.117,.117,.069,9,0,.228*s-.035);
    const seg=phone?6:9;
    if(d!==1)g.surf(S.emissive).color(d ? 1.735 : 1.891, d ? .116 : .761, d ? .053 : .219)
      .sphere(.258,0,0,0,seg,6,.974,1.023,.974);
    g.hex(0xac713d).surf(S.timber);
    for(let i=0;i<seg;i++) {
      const a=i*TAU/seg;
      g.tube(Array.from({length:5},(_,j)=>{
        const r=.113+.151*Math.sin(Math.PI*j/4);
        return V3(Math.cos(a)*r,(j-2)*.109,Math.sin(a)*r);
      }),.009,4);
    }
    g.hex(WINE).surf(S.cloth).cyl(.028,.014,.134,6,0,-.396);
    g.pop();
  }
}

// A cook's hatch. The wall recess hides the back of the bowls, so only
// the front half and the worn ring around each rim need a surface.
export function pantry(g:Geo,r:Rng,w:number,phone:boolean) {
  const timber = r.pick([0x693831,0x775236,0x4f5747]);
  const jars = r.pick([0xb2814a,0x885541,0x316160]);
  g.hex(INK).surf(S.rubber).box(w,1.994,.064,0,1.97,.029,NZ);
  for(const s of BOTH) {
    g.hex(timber).surf(S.timber).box(.136,2.169,.153,s*(w*.5-.059),1.964,.084,NZ);
    g.hex(TILE).surf(S.tile).box(w*.486,.545,.086,s*w*.246,.663,.048,NZ);
    g.hex(IRON).surf(S.paintedMetal).box(.169,.046,.047,s*.224,.814,.114,NZ);
  }
  for (const y of [.974,1.548,2.203,2.956]) {
    g.hex(timber).surf(S.timber).box(w+.077,.095,.18,0,y,.091,NZ);
    g.hex(COPPER).surf(S.bareMetal).box(w+.079,.027,.018,0,y-.022,.179,END);
  }
  const cols=Math.max(3,Math.floor((w-.434)/.456)),step=(w-.434)/cols;
  const sign=r.chance(.5)?1:-1, panel=w*r.range(.176,.314);
  for(let i=0;i<cols;i++) {
    const x=(i+.5-cols/2)*step;
    if (x*sign+.191>w*.5-panel-.137) continue;
    const count=r.int(2,5);
    if(i%4!==2) {
      const glaze=r.pick([PAPER,0xd6d4c0,0x729995,0xe3cca4]);
      for(let j=0;j<count;j++) {
        const y=1.015+j*.076;
        g.hex(glaze).surf(S.tile).grid(phone?4:7,1,(u,v,p)=>{
          const angle=(u-.5)*Math.PI;
          p.set(x+.183*(.48+.52*v)*Math.sin(angle),y+v*.132,.071+(.067+v*.037)*Math.cos(angle));
        },.473,.134);
        g.hex(glaze===PAPER?TILE:PAPER).rectZ(x-.146,y+.104,x+.146,y+.121,.178);
      }
    }
    if(i%4===2||r.chance(.71)) {
      const base=i%4===2?1.024:1.595,h=r.range(.217,.344);
      g.hex(jars).surf(S.tile).grid(phone?4:7,2,(u,v,p)=>{
        const a=(u-.5)*Math.PI;
        p.set(x+(.127+.045*Math.sin(Math.PI*v))*Math.sin(a),base+h*v,.074+.089*Math.cos(a));
      },.461,h);
      g.hex(timber).surf(S.timber).box(.287,.048,.099,x,base+h,.116,NZ);
      g.hex(PAPER).surf(S.paper).rectZ(x-.062,base+.056,x+.062,base+.175,.169);
      g.hex(WINE).rectZ(x-.019,base+.073,x+.019,base+.151,.173);
    }
    if(i%3===1) {
      g.hex(COPPER).surf(S.timber).box(.362,.267,.107,x,2.377,.12,NZ);
      for(const h of [2.287,2.394,2.492])g.hex(timber).box(.374,.032,.116,x,h,.121,END);
    } else if (i%3===0) {
      // Enamel chopstick pot and bamboo ends above the stock.
      g.hex(i%2?WINE:0x465d9e).surf(S.tile).box(.184,.218,.114,x,2.355,.121,NZ);
      g.hex(PAPER).box(.198,.022,.127,x,2.449,.123,END);
      for (let k=-2;k<=2;k++) g.hex(k===1?COPPER:0xc5945b).surf(S.timber)
        .tube([V3(x+.023*k,2.43,.111),V3(x+.073*k,2.704+.041*(k%2),.127)],.012,4);
    } else if (!phone) {
      g.hex(0xa84d2f).surf(S.paintedMetal).box(.192,.461,.116,x,2.477,.118,NZ);
      g.hex(TIN).box(.176,.117,.109,x,2.739,.117,NZ);
      for(const a of [2.289,2.683])g.hex(PAPER).box(.202,.036,.118,x,a,.122,END);
      g.hex(STEEL).tube([V3(x+.072,2.646,.11),V3(x+.169,2.631,.11),
        V3(x+.154,2.461,.11),V3(x+.058,2.439,.11)],.017,4);
    }
  }
  // Sliding screens hide part of the stock. A small strip light hangs
  // below the hood, high enough to leave the service corridor open.
  const x=(w*.5-panel*.5-.137)*sign;
  g.hex(MOSS).surf(S.paintedMetal).box(panel,1.803,.027,x,1.956,.161,NZ);
  g.hex(TIN).surf(S.bareMetal).box(.054,.275,.019,x-sign*panel*.413,1.73,.18,NZ);
  for(let j=0;j<4;j++)g.hex(INK).rectZ(x-panel*.366,2.38+j*.072,x+panel*.366,2.41+j*.072,.179);
  g.hex(IRON).box(w+.192,.189,.496,0,3.119,.217,NZ);
  g.surf(S.emissive).color(1.698,1.016,.489).box(1.262,.042,.088,0,3.012,.381,NZ);
  g.surf(S.concrete);
}

function cold(g:Geo,w:number,phone:boolean) {
  g.hex(INK).surf(S.rubber).box(w,2.84,.043,0,1.794,.033,NZ);
  for (const d of BOTH) {
    const x=d*w*.245, edge=d*(w*.5-.123);
    g.hex(TIN).surf(S.bareMetal).box(w*.463,2.713,.071,x,1.793,.081,NZ);
    g.hex(TILE).surf(S.paintedMetal).box(w*.46,.41,.038,x,.808,.11,NZ);
    g.hex(INK).surf(S.rubber).box(.747,.458,.046,x,2.03,.132,NZ);
    g.color(.319,.668,.755).surf(S.emissive).rectZ(x-.303,1.858,x+.303,2.206,.159);
    g.hex(IRON).surf(S.bareMetal).box(.049,.328,.045,x,2.027,.158,NZ);
    for(const y of [.722,1.496,2.91]) {
      g.hex(IRON).box(.337,.117,.07,edge,y,.127,NZ);
      g.hex(TIN).box(.067,.22,.08,edge+d*.038,y,.13,NZ);
      if(!phone) g.hex(COPPER).box(.047,.049,.097,edge-d*.087,y,.136,NZ);
    }
    g.hex(MOSS).box(.109,.526,.038,d*.168,1.388,.14,NZ);
    g.hex(IRON).box(.043,.377,.04,d*.168,1.388,.169,NZ);
  }
  g.hex(IRON).box(w+.25,.239,.318,0,3.267,.156,NZ);
  g.hex(STEEL).box(w+.12,.077,.406,0,3.188,.203,NZ);
  g.color(.53,1.419,1.773).surf(S.emissive).box(1.42,.066,.067,0,3.104,.314,NZ);
}

function sheave(g:Geo,w:number,r:Rng,phone:boolean) {
  const colour=r.pick([WINE,MOSS,YELLOW]);
  g.hex(DARK).surf(S.corrugated).box(w,2.349,.028,0,2.175,.021,NZ);
  for(const d of BOTH){
    g.hex(IRON).surf(S.paintedMetal).box(.186,2.331,.124,d*(w*.5-.079),2.174,.072,NZ);
    g.hex(YELLOW).box(.22,.143,.177,d*(w*.5-.079),2.846,.093,NZ);
  }
  g.at(0,2.157,.087);
  for(const y of [-.872,.868])g.hex(INK).surf(S.rubber).box(w,.108,.054,0,y,0,NZ);
  g.at(0,0,0,0,Math.PI/2);
  g.hex(IRON).surf(S.bareMetal).lathe([[.744,-.041],[.883,-.041],[.883,.042],[.744,.042],[.744,-.042]],phone?18:30);
  g.hex(colour).lathe([[.743,.048],[.846,.049],[.831,.064],[.76,.065]],phone?18:30);
  g.pop();
  for(let i=0;i<8;i++) {
    g.hex(colour).surf(S.paintedMetal).at(0,0,0,0,0,i*TAU/8)
      .box(.116,.713,.078,0,.446,0,NZ);
    if(!phone)g.hex(TIN).box(.048,.09,.06,0,.646,.039,NZ);
    g.pop();
  }
  g.hex(IRON).cyl(.262,.265,.089,12,0,0,-.014,'z');
  g.hex(YELLOW).cyl(.182,.145,.029,8,0,0,.068,'z');
  g.pop();
  for(const h of [1.155,3.156])g.hex(IRON).box(w,.082,.092,0,h,.121,END);
  if(!phone)for(let k=-5;k<=5;k++)g.hex(STEEL).box(.024,1.987,.015,k*.213,2.156,.176,END);
}

function dial(g:Geo,x:number,y:number,r:Rng,phone:boolean) {
  g.at(x,y,.076);
  g.hex(IRON).surf(S.bareMetal).cyl(.341,.336,.064,14,0,0,0,'z');
  g.hex(YELLOW).cyl(.306,.291,.017,14,0,0,.064,'z');
  g.color(.914,.683,.346).surf(S.emissive).cyl(.254,.254,.01,14,0,0,.081,'z');
  const n=phone?5:11;
  for(let j=0;j<n;j++)g.hex(j===0?WINE:INK).surf(S.paintedMetal)
    .at(0,0,0,0,0,-1.982+3.964*j/(n-1)).box(.024,.069,.007,0,.208,.096,NZ).pop();
  g.hex(WINE).at(0,0,0,0,0,r.range(-1.164,1.663)).box(.03,.24,.016,0,.065,.1,NZ).pop();
  g.pop();
}

// A separate bank of ducts above the working instruments. Straight runs
// meet across the bay boundaries and the junctions sit on saddles.
export function manifold(g:Geo, w:number, code:Fitting, joint:boolean, phone:boolean) {
  const dye = code==='pump'?MOSS:code==='ice'?TILE:code==='winch'?YELLOW:WINE;
  for (const j of [0,1]) {
    const h = 4.168+j*.443, b = j===0?.143:.191;
    g.hex(j===0?STEEL:dye).surf(S.paintedMetal)
      .cyl(b,b,w,phone?6:9,-w*.5,h,.243,'x',false);
    for(const s of BOTH)g.hex(IRON).surf(S.bareMetal)
      .cyl(b+.039,b+.039,.102,8,(w*.5-.351)*s-.051,h,.243,'x',false);
  }
  for(const s of BOTH)g.hex(IRON).box(.121,1.089,.561,s*w*.369,4.418,.263,NZ);
  if (joint) {
    g.hex(DARK).box(1.677,1.168,.536,0,4.411,.277,NZ);
    g.hex(dye).box(1.684,.107,.662,0,4.991,.292,NZ);
    for (let i=0;i<6;i++)g.hex(i%2?TIN:STEEL)
      .at(0,4.013+i*.147,.621,0,.391).box(1.406,.043,.273,0,0,0,END).pop();
  }
}

function receiver(g:Geo,w:number,r:Rng,hot:boolean,phone:boolean) {
  const base=hot?COPPER:TILE, alt=hot?WINE:MOSS;
  g.hex(INK).surf(S.rubber).box(w,2.33,.047,0,2.142,.036,NZ);
  g.hex(base).surf(S.paintedMetal).box(w-.184,2.177,.072,0,2.126,.066,NZ);
  for(const d of BOTH) {
    const x=d*(w/2-.286);
    g.hex(IRON).surf(S.bareMetal).box(.227,2.309,.071,x,2.131,.106,NZ);
    for(const h of [1.145,2.602,3.064])g.hex(YELLOW).box(.286,.092,.055,x,h,.148,NZ);
    if(hot) {
      g.hex(INK).surf(S.rubber).box(.69,1.563,.023,.993*d,2.153,.109,NZ);
      for(let j=0;j<7;j++) {
        const y=1.477+.221*j;
        g.color(1.36,.251,.039).surf(S.emissive).rectZ(.993*d-.264,y,.993*d+.264,y+.075,.131);
        g.hex(IRON).surf(S.bareMetal).box(.682,.043,.084,.993*d,y+.091,.143,NZ);
      }
    } else {
      g.hex(alt).surf(S.paintedMetal).box(.291,1.844,.078,1.174*d,2.169,.127,NZ);
      g.color(.114,1.031,.827).surf(S.emissive).rectZ(1.174*d-.046,1.382,1.174*d+.046,2.578,.173);
      for(let j=0;j<5;j++)g.hex(TIN).surf(S.bareMetal).box(.119,.019,.014,1.174*d+.08,j*.318+1.547,.175,NZ);
    }
  }
  for(const d of BOTH)dial(g,d*.391,2.54,r,phone);
  g.hex(INK).surf(S.rubber).box(1.078,.498,.044,0,1.657,.133,NZ);
  for(let k=-2;k<=2;k++)g.hex(k<0?YELLOW:alt).surf(S.paintedMetal)
    .box(.123,.239,.043,k*.189,1.666,.156,NZ);
  g.hex(IRON).surf(S.bareMetal).box(w+.173,.213,.326,0,3.338,.15,NZ);
  for(const i of [-1,1])g.hex(base).tube([V3(i*.335,3.409,.072),V3(i*.335,3.607,.238),V3(i*.774,3.778,.241)],.067,5);
}

function bunks(g: Geo,w:number,r:Rng,phone:boolean) {
  const a=(w-.361)*.5;
  for (let i=0;i<2;i++) {
    for (const d of BOTH) {
      const x=d*(a/2+.031), y=1.101+i*1.226, open=r.chance(.34);
      g.hex(INK).surf(S.timber).box(a+.052,1.247,.057,x,y+.581,.04,NZ);
      if(open)g.color(1.17,.543,.167).surf(S.emissive).rectZ(x-a*.44,y+.203,x+a*.443,y+1.012,.072);
      const dye=r.pick([0x335e62,0xa8664b,0x705d51,0x537448,0x7b4648]);
      for(let j=0;j<6;j++) {
        if(open && j>1 && j<5)continue;
        const mid=x+(j-2.5)*a/6;
        g.hex(dye).surf(S.cloth).box(a*.16,1.011,.077,mid,y+.617,.096,NZ);
        g.hex(STEEL).box(a*.166,.044,.065,mid,y+.232,.114,NZ);
      }
      g.hex(YELLOW).surf(S.bareMetal).box(a+.047,.046,.118,x,y+1.152,.076,NZ);
      g.hex(PAPER).surf(S.cloth).box(.579,.157,.069,x+.071,y+.124,.109,NZ);
      if(!phone) for(let j=0;j<3;j++)g.hex(IRON).surf(S.bareMetal)
        .box(.049,.393,.046,x-.48+j*.48,y+.211,.161,NZ);
    }
  }
  for(const d of [-1,0,1])g.hex(IRON).box(.082,2.585,.142,d*(a+.036),2.332,.074,NZ);
}

export function fitting(g:Geo,w:number,r:Rng,trade:Fitting,phone:boolean) {
  switch(trade) {
    case 'ice': return cold(g,w,phone);
    case 'winch': return sheave(g,w,r,phone);
    case 'bunks': return bunks(g,w,r,phone);
    default: return receiver(g,w,r,trade==='heat',phone);
  }
}

// The laundry opens on the landing between the two flights. Each drum
// sits behind a dark seal, with a copper hinge and a coin slide above it.
export function laundrette(g:Geo, w:number, r:Rng, phone:boolean) {
  const count=6, pitch=w/count, segments=phone?10:16;
  g.hex(IRON).surf(S.paintedMetal).box(w,.463,.116,0,.521,.059,NZ);
  for(let i=0;i<count;i++) {
    const x=(i+.5)*pitch-w*.5;
    g.at(x,.693,0);
    const coat=i<3?MOSS:i===3?WINE:0x274659;
    g.hex(coat).surf(S.paintedMetal).box(pitch-.022,1.809,.099,0,.912,.051,NZ);
    g.hex(DARK).box(pitch-.041,.381,.044,0,1.553,.108,NZ);
    g.hex(TIN).surf(S.bareMetal).box(.341,.186,.037,.44,1.561,.143,NZ);
    g.hex(INK).box(.187,.039,.013,.453,1.562,.167,NZ);
    const y=.717;
    g.hex(TIN).cyl(.534,.493,.026,segments,0,y,.106,'z');
    g.hex(INK).surf(S.rubber).cyl(.447,.46,.022,segments,0,y,.133,'z');
    g.hex(i===3?0x36443a:0x254047).surf(S.bareMetal).cyl(.367,.381,.012,segments,0,y,.156,'z');
    if(i!==3) {
      const dye=r.pick([PAPER,TILE,WINE,0xb5c3cb,YELLOW]);
      g.hex(dye).surf(S.cloth).at(.021,y-.171,.171,0,0,r.range(-.27,.34))
        .box(.517,.129,.007,.014,0,0,NZ).pop();
      // Cloth settles at the bottom of the drum, behind the reflection.
      if(!phone) for(const d of BOTH)g.hex(d===1?0x97887a:0xd8cdab).surf(S.cloth)
        .at(.144*d,y-.144,.175,0,0,d*.738).box(.271,.086,.006,0,0,0,NZ).pop();
      g.hex(0xc9d8cb).surf(S.bareMetal).at(-.176,y+.17,.17,0,0,.648)
        .box(.224,.034,.007,0,0,0,NZ).pop();
      g.hex(0xa8b5b5).at(-.146,y+.137,.171,0,0,.648).box(.14,.011,.005,0,0,0,NZ).pop();
    }
    g.hex(COPPER).box(.162,.307,.069,-.506,y,.134,NZ);
    g.hex(TIN).box(.227,.067,.063,.512,y+.039,.136,NZ);
    if(!phone)for(const d of BOTH)g.hex(IRON).cyl(.031,.031,.016,6,-.511,y+d*.091,.169,'z');
    g.hex(TIN).cyl(.103,.089,.046,8,-.487,1.554,.135,'z');
    g.hex(INK).box(.027,.116,.006,-.487,1.57,.183,NZ);
    if(!phone)for(let k=-3;k<=3;k++)g.at(-.487,1.554,.138,0,0,k*.651)
      .hex(k===0?YELLOW:TIN).box(.018,.042,.013,0,.143,0,NZ).pop();
    g.hex(PAPER).surf(S.paper).rectZ(-.593,.096,-.341,.157,.11);
    g.color(i===3?2:.118,i===3?.317:1.309,.125).surf(S.emissive).rectZ(-.236,1.512,-.117,1.579,.142);
    g.pop();
  }
  g.hex(TIN).surf(S.bareMetal).box(w+.121,.094,.251,0,2.547,.104,NZ);
  for (const d of BOTH) {
    const x=d*w*.29;
    g.hex(DARK).surf(S.rubber).box(w*.359,.433,.081,x,3.16,.065,NZ);
    for(let i=0;i<4;i++)g.hex(STEEL).surf(S.paintedMetal).box(w*.36,.048,.105,x,3.01+i*.102,.111,END);
    g.hex(IRON).box(w*.426,.163,.624,x,2.703,.279,NZ);
    g.color(1.731,1.834,1.602).surf(S.emissive).box(w*.324,.061,.097,x,2.609,.477,NZ);
  }
}
