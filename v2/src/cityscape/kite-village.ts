// Siu's bare working deck is a communal drying yard. The kite frames,
// home workshops and balcony cupboards are on the far side of its rails.
import { Geo, S, NY, NZ, V3 } from '../look/geo';
import { rng, type Rng } from '../look/rng';
import { BOTH, garment } from './hoist';
import { kite } from './court-work';
import { ivy } from './yard';

const IRON=0x454846, BLACK=0x1e2121, OXIDE=0x984222, JADE=0x146659, BRASS=0xc7914a, PAPER=0xe8cb97;
const WOOD=0x795139, TRAY=0x995630, BLUE=0x387492, STEEL=0x6b7774;
const PAINT=[0xad2717,0xb89046,0x2e7567,0x425a6e,0xe9b358];

function shelf(g: Geo) {
  // The edge seen from the scaffold is a cantilever. Its main columns
  // transfer the load to the 325 m terrace behind the last flight.
  for (const x of [71.2,78.1,84.82,87.23]) {
    for (const z of [-76.73,-70.01,-63.22,-56.83]) {
      const base=z < -60 || x>=80 ? 325 : 320;
      g.hex(IRON).post(.39,330-base,.46,x,base,z,NY);
      g.hex(OXIDE).box(.74,.29,.89,x,base+.193,z);
      g.hex(BLACK).box(.84,.41,.81,x,329.48,z);
      if (x===71.2) g.hex(OXIDE).tube([V3(x,326.54,z),V3(68.12,329.49,z)],.187,4);
      if (z===-56.83) g.hex(IRON).tube([V3(x,326.15,z),V3(x,329.57,-54.24)],.22,4);
    }
    g.hex(IRON).box(.298,.493,25.45,x,329.55,-66.94);
  }
  for(let i=0;i<9;i++) g.hex(IRON).box(21.69,.38,.213,78.9,329.63,-78.86+i*3.06);
  g.hex(JADE).box(.23,.49,23.97,68.022,329.68,-66.08);
  g.hex(IRON).box(20.07,.51,.24,78.02,329.66,-54.032);
  for(const h of [328.88,329.18]) g.hex(h<329?BRASS:OXIDE).cyl(.119,.116,21.53,7,68.18,h,-54.03,'x');
  for(const x of [69.12,72.82,76.32,79.93,83.87,87.38]) g.hex(BLACK).box(.15,.86,.35,x,329.19,-54.034);
}

function balcony(g:Geo,r:Rng,x:number,ground:number,w:number,phone:boolean) {
  g.at(x,ground,0);
  g.hex(0x8c887b).box(w,.231,1.53,0,.104,.739,NZ);
  g.hex(IRON).box(w,.325,.076,0,.292,1.52,NZ);
  const count=Math.ceil(w/.36);
  for(let k=0;k<=count;k++) {
    const u=(k/count-.5)*(w-.1);
    g.hex(k%4 ? IRON : JADE).box(.048,.856,.056,u,.845,1.491,NZ);
    if(k%4===0)g.hex(IRON).tube([V3(u,-.8,.05),V3(u,.018,1.25)],.066,4);
  }
  for(const h of [.64,1.29]) g.hex(IRON).box(w,.068,.072,0,h,1.51);
  const first=r.chance(.46);
  g.hex(IRON).box(w-.021,.066,.06,0,2.61,1.492);
  for(const a of BOTH)g.hex(IRON).post(.076,2.59,.077,a*(w-.106)/2,.136,1.481);
  if(first) {
    const paint=r.pick(PAINT);
    g.hex(paint).at(0,2.93,.966,0,.34).box(w+.2,.08,2.12);
    for(let j=-4;j<=4;j++)g.hex(PAPER).box(.13,.094,2.13,j*w*.114);
    g.pop().hex(paint).box(w+.19,.212,.111,0,2.48,1.969,NZ);
  }
  for(let j=0;j<4;j++) {
    const u=(j-1.51)*1.1;
    if(j===0 || r.chance(.39)) {
      g.hex(TRAY).box(.98,.263,.489,u,1.21,1.32);
      g.hex(r.pick([0x488147,0x86a34e,0x4c8339])).sphere(.42,u,1.48,1.3,6,4,.84,1.29,1);
    } else if(!phone) garment(g,u,2.58,1.509,.787,r.range(.78,1.31),r.pick(PAINT),r.chance(.42));
    else g.hex(r.pick(PAINT)).box(.816,.872,.04,u,2.118,1.514,NZ);
  }
  g.pop();
}

function stall(g:Geo,r:Rng,x:number,tone:number,repair:boolean,phone:boolean) {
  g.at(x,0,0);
  // The warm bloom sits behind both the shutters and the instrument rack.
  g.hex(BLACK).box(5.67,4.013,.3,0,1.97,.142,NZ);
  for(const d of BOTH) {
    g.hex(WOOD).post(.211,4.03,1.55,d*2.77,.015,.943,NY);
    g.hex(OXIDE).post(.169,4.19,.172,d*2.772,.017,1.741,NY);
    g.hex(PAPER).box(.299,.42,.248,d*2.77,2.528,1.766);
    g.hex(IRON).tube([V3(d*2.72,2.54,1.58),V3(d*2.72,3.651,2.706)],.069,5);
  }
  for (let i=0;i<8;i++) {
    const a=(i-3.5)*.644;
    if (r.chance(.74))g.color(1.94,r.range(.71,1.34),.314).surf(S.emissive);
    else g.hex(r.pick([0x75765a,0x52918a,0x384344]));
    g.rectZ(a-.287,.589,a+.287,3.117,.32).surf(S.concrete);
    g.hex(WOOD).box(.067,3.22,.169,a+.315,1.883,.37,NZ);
  }
  for (const h of [.64,1.956,2.884])g.hex(WOOD).box(5.29,.103,.24,0,h,.461,NZ);
  g.hex(tone).box(5.42,.978,.71,0,.52,1.327,NZ);
  g.hex(TRAY).box(5.52,.167,.84,0,1.09,1.298);
  for (let j=-3;j<=3;j++) {
    const u=j*.666;
    g.hex(BRASS).post(.065,.814,.076,u,.139,1.697,NZ);
    if(repair && j%2===0) {
      g.hex(WOOD).post(.078,1.93,.084,u,1.15,.895);
      g.at(u,2.316,.998,r.range(-.21,.21),0,r.range(-.2,.2)).add(kite(.548,r.pick(PAINT),phone)).pop();
    } else {
      const h=r.range(.234,.631);
      g.hex(BRASS).cyl(.236,.234,.064,8,u,1.173,1.37);
      g.hex(r.pick(PAINT)).cyl(.174,.173,h,9,u,1.233,1.37);
      g.hex(PAPER).cyl(.219,.229,.074,9,u,1.227+h,1.37);
    }
  }
  g.hex(tone).at(0,3.821,1.61,0,.2).box(5.836,.103,2.958);
  for(let i=-6;i<=6;i++)g.hex(i%2===0?PAPER:tone).box(.173,.114,2.96,i*.452);
  g.pop().hex(tone).box(5.875,.236,.137,0,3.43,3.03);
  for (const d of BOTH) {
    g.hex(IRON).post(.022,.351,.02,d*2.144,3.164,2.552);
    g.hex(0xab2416).sphere(.286,d*2.144,3.01,2.552,9,6,1.31);
    g.color(2.98,1.21,.21).surf(S.emissive).cyl(.291,.291,.197,9,d*2.144,2.915,2.552).surf(S.concrete);
    g.hex(BRASS).cyl(.127,.122,.107,8,d*2.144,2.61,2.552);
  }
  g.pop();
}

function lane(g: Geo, r: Rng, phone: boolean) {
  // The floor is on the far side of the old railing. The mast feet at
  // the edge of the player deck remain inside the silhouette of the rail.
  g.hex(IRON).box(17.8,.32,1.87,0,-.139,.935);
  for(let i=0;i<3;i++) {
    const u=(i-1)*5.815;
    stall(g,r,u,[OXIDE,JADE,BLUE][i],i===1,phone);
    balcony(g,r,u,6.27,5.711,phone);
    if(i!==1)balcony(g,r,u,12.5,5.711,phone);
  }
  for (const a of BOTH) {
    const u=a*8.886;
    g.hex(IRON).box(.19,19.4,.24,u,5.1,.192);
    g.hex(a>0?JADE:OXIDE).cyl(.139,.141,19.5,8,u,-4.5,.416);
    for(let j=0;j<7;j++)g.hex(BRASS).box(.33,.166,.659,u,-4+j*3,.295);
    ivy(g,u,.449,1.61,1.43,1.74,phone);
  }
  // The last workshop has pulled down its folding grille for the day.
  g.hex(IRON).box(5.23,2.02,.185,5.81,2.182,1.729,NZ);
  for(let j=0;j<14;j++) g.hex(j%3===0?STEEL:0x54615e)
    .box(5.224,.111,.097,5.81,1.24+j*.142,1.828,NZ);
  g.hex(BLACK).box(.51,.126,.116,5.81,1.442,1.905);
  for(let j=0;j<3;j++) g.hex([0xd7c391,0xa04323,0xdec9a6][j])
    .at(4.78+j*.59,2.134,1.893+j*.003,0,0,(j-1)*.17)
    .box(.514,.71,.023,0,0,0,NZ).pop();
}

function planks(g:Geo, r:Rng, width:number, phone:boolean) {
  // Scuffed rain boards over the channel beside the rail. The dry centre
  // stays free for the line and its photo mark. Flush with the foot skin.
  for(let j=0;j<4;j++) for(let i=0;i<5;i++) {
    const dx = width/5, x = (i-2)*dx, z = .237+j*.204;
    g.hex(r.pick([0x80583e,0x796450,0x715640,0x685341]))
      .box(dx-.028,.018,.187,x,.014,z,NY);
    if(!phone) for(const d of BOTH)g.hex(IRON).box(.041,.02,.049,x+(dx*.5-.066)*d,.017,z,NY);
  }
  for(const h of [.089,1.008])g.hex(BLACK).box(width,.022,.057,0,.017,h,NY);
}

function flags(g: Geo, r: Rng, phone: boolean) {
  for (const [z,dz] of [[-67.91,-3.41],[-74.12,2.48]]) {
    g.hex(OXIDE).post(.115,6.17,.127,68.077,330,z,NY);
    g.hex(BRASS).box(.22,.37,.22,68.077,335.95,z);
    g.hex(IRON).tube([V3(68.077,332.07,z),V3(68.077,330.04,z+1.429)],.049,5);
    const line=(t:number)=>V3(68.077+t*21.39,335.92-t*(1-t)*4.69,z+dz*t);
    g.hex(BLACK).tube(Array.from({length:19},(_,i)=>line(i/18)),.026,4);
    for (let j=1;j<21;j++) {
      const p=line(j/21);
      if(j%5===0) {
        g.hex(BLACK).box(.027,.27,.028,p.x,p.y-.124,p.z);
        g.color(3.42,1.568,.524).surf(S.emissive).sphere(.115,p.x,p.y-.306,p.z,7,4,1.13).surf(S.concrete);
        continue;
      }
      g.at(p.x,p.y,p.z,Math.atan2(-dz,21.39),r.range(-.19,.24),-.174*(1-j/11));
      g.hex(r.pick(PAINT)).surf(S.cloth).grid(2,phone?2:5,(u,v,out)=>out.set((u-.5)*.79*v,(v-1)*.73,
        .138*(1-v)*Math.sin(j+v*3.14)+.058*Math.cos(u*7)),.78,.73,true).surf(S.concrete);
      g.pop();
    }
  }
}

export function kiteVillage(g:Geo,phone:boolean) {
  const r=rng(7479);
  shelf(g);
  g.at(78.03,330,-77.94);
  planks(g,r,19.67,phone); g.pop();
  g.at(87.92,330,-65.61,-Math.PI/2);
  planks(g,r,22.28,phone); g.pop();
  g.at(90,330,-67,-Math.PI/2);
  lane(g,r,phone); g.pop();
  g.at(77.72,330,-80);
  lane(g,r,phone); g.pop();
  flags(g,r,phone);
  for (const x of [81.284,84.35,86.843]) {
    g.hex(IRON).box(.056,.281,.46,x,330.77,-54.02);
    g.hex(TRAY).box(1.726,.43,.451,x,330.97,-53.749);
    g.hex(BRASS).box(1.881,.087,.521,x,331.181,-53.749);
    ivy(g,x,331.236,-53.48,1.91,2.34,phone);
  }
}
