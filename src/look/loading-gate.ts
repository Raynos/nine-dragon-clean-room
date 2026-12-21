// The freight landing where the Covered Road begins. Steel pockets
// take the folding rails of the old goods cage. The flanking guards
// leave a view into the inhabited shaft on the other side of the street.
import { Geo, S, V3, NZ, xform } from './geo';
import type { KitChunk, Look } from './index';
import { STREET, type StreetBox } from './street-plan';

const INK=0x202020, GUN=0x3e4441, TIN=0x877d68, IRON=0x554334;
const COPPER=0xaf6432, JADE=0x27615c, CREAM=0xe0ca95, RED=0x903321, GOLD=0xd49738;
const BRASS=0xa47b39, LEAD=0x332c28;
const SIDES=[-1,1];
const OPENING=2.353;

function lattice(g:Geo,half:number,phone:boolean) {
  const n=6, pitch=half/n;
  for(const s of SIDES){
    const shift=s*(half*.5+.052);
    g.at(shift,0,0);
    g.hex(JADE).surf(S.paintedMetal).box(half,.704,.11,0,.428,-.048);
    g.hex(INK).box(half,.113,.147,0,.823,-.039);
    for (let i=0;i<=n;i++){
      const x=s*(-half*.5+pitch*i);
      g.hex(i?GUN:RED).surf(S.paintedMetal).box(i?.038:.106,3.293,.099,x,1.732,-.031);
      g.hex(TIN).surf(S.bareMetal).box(.066,.193,.143,x,3.419,-.057);
      if(i===n)break;
      for(let j=0;j<3;j++){
        const lo=.91+j*.783,hi=lo+.776;
        for(const side of SIDES){
          const z=side===1?.022:-.107;
          g.hex(j===1?IRON:JADE).surf(S.paintedMetal)
            .tube([V3(x,side===1?lo:hi,z),V3(x+pitch*s,side===1?hi:lo,z)],.034,4,true);
        }
        if(!phone||j===1)
          g.hex(COPPER).surf(S.bareMetal).cyl(.037,.033,.041,6,x+.5*pitch*s,lo+.391,.036,'z');
      }
    }
    for(const h of [.102,3.371]){
      g.hex(JADE).surf(S.paintedMetal).box(half+.069,.137,.168,0,h,-.023);
      g.hex(INK).box(half,.029,.033,0,h+.032,.057,NZ);
    }
    for(let i=0;i<5;i++)g.hex(IRON).box(.283,.421,.026,(i-2)*.4,.423,.031,NZ);
    g.hex(IRON).surf(S.bareMetal).tube([V3(s*(.123-half*.5),1.13,.034),V3(s*(.123-half*.5),1.134,.143),
      V3(s*(.123-half*.5),1.413,.143),V3(s*(.123-half*.5),1.412,.034)],.022,6);
    g.pop();
  }
  g.hex(INK).surf(S.paintedMetal).box(.593,.113,.071,0,1.081,.113);
  g.hex(TIN).surf(S.bareMetal).cyl(.021,.021,.591,6,-.295,1.077,.148,'x');
  g.hex(BRASS).tube([V3(.024,1.006,.148),V3(.023,1.108,.16),V3(.043,1.142,.161),
    V3(.082,1.142,.161),V3(.101,1.109,.152),V3(.102,1.019,.148)],.012,6);
  g.hex(GOLD).surf(S.gold).box(.123,.123,.091,.062,.997,.156);
  g.hex(INK).cyl(.015,.013,.019,7,.067,.986,.198,'z');
  g.hex(GUN).surf(S.bareMetal).box(1.772,.679,.069,0,2.257,.089);
}

function flanks(g:Geo,w:number) {
  const h=3.461, a=OPENING+.224,b=w*.5-.158,width=b-a;
  for(const s of SIDES){
    g.at(s*(a+b)/2,0,0);
    g.hex(JADE).surf(S.paintedMetal).box(width,1.083,.194,0,.546,-.091);
    g.hex(GUN).surf(S.bareMetal).box(width,.111,.243,0,1.132,-.062);
    g.hex(INK).box(width,.133,.207,0,3.324,-.078);
    for(let i=-4;i<=4;i++){
      const x=i*(width/9);
      g.hex(i%2?IRON:JADE).surf(S.paintedMetal).box(.045,h-.173,.084,x,1.696,-.037);
      g.hex(COPPER).box(.067,.139,.102,x,.581,-.007,NZ);
    }
    for(const k of [1.742,2.263,2.843])g.hex(GUN).surf(S.bareMetal).box(width,.045,.071,0,k,-.076);
    g.hex(RED).surf(S.paintedMetal).box(width,.139,.054,0,.397,.043,NZ);
    g.pop();
    for(const x of [a-.078,b+.043]){
      g.hex(INK).surf(S.bareMetal).box(.248,5.57,.273,s*x,2.781,-.094);
      g.hex(JADE).surf(S.paintedMetal).box(.196,5.56,.227,s*x,2.776,-.013);
      for(const y of [.302,1.138,3.328,5.276])
        g.hex(IRON).surf(S.bareMetal).box(.289,.169,.327,s*x,y,-.027);
    }
  }
}

export function cage(g:Geo,box:StreetBox,phone:boolean) {
  g.at(box.x+box.hx,box.y-box.hy,box.z,Math.PI/2);
  const w=box.hz*2;
  lattice(g,OPENING,phone);
  flanks(g,w);
  // The winding gear hangs below the entrance slab.
  g.hex(INK).surf(S.bareMetal).box(w,.181,.403,0,3.578,-.063);
  g.hex(IRON).box(w,.243,.397,0,5.415,-.077);
  g.hex(GOLD).surf(S.paintedMetal).box(4.747,.204,.215,0,3.741,-.011);
  for(let i=-8;i<=8;i++)g.at(.267*i,3.751,.097,0,0,-.446).hex(INK).box(.129,.25,.021).pop();
  for(let i=-14;i<=14;i++)g.hex(GUN).box(.043,1.557,.158,i*.298,4.517,-.119);
  g.hex(IRON).surf(S.bareMetal).cyl(.178,.177,w-.428,10,.214-w*.5,4.367,-.183,'x');
  for(const h of [-.444,.444])g.hex(INK).surf(S.rubber).box(2.885,.069,.057,0,4.374+h,.111);
  for(const s of SIDES){
    const x=1.437*s;
    g.hex(GUN).cyl(.489,.49,.236,phone?12:22,x,4.376,-.159,'z');
    g.hex(RED).surf(S.paintedMetal).cyl(.392,.394,.274,phone?11:20,x,4.376,-.129,'z');
    g.hex(INK).surf(S.bareMetal).cyl(.244,.237,.303,12,x,4.376,-.126,'z');
    g.hex(BRASS).cyl(.138,.141,.117,7,x,4.376,.132,'z');
    g.hex(GUN).surf(S.bareMetal).box(.513,.29,.412,s*2.491,3.701,-.024);
    g.hex(LEAD).box(1.039,.127,.264,s*3.429,3.316,.126);
    g.color(2.33,1.416,.527).surf(S.emissive).box(.918,.065,.117,s*3.429,3.256,.182);
  }
  g.pop();
  // A stop box and its conduit fill the short return west of the radio shop.
  g.at(STREET.start+1.094,0,STREET.right,Math.PI);
  g.hex(IRON).surf(S.bareMetal).tube([V3(-.183,1.764,.062),V3(-.183,3.039,.062),
    V3(-.011,3.175,.062),V3(.891,3.175,.062)],.041,6);
  g.hex(INK).box(.994,1.832,.068,0,1.369,.027);
  g.hex(JADE).surf(S.paintedMetal).box(.881,1.71,.112,0,1.382,.072);
  g.hex(GUN).box(.663,.737,.068,0,1.626,.126);
  g.hex(CREAM).surf(S.lacquer).box(.586,.416,.039,0,1.767,.158,NZ);
  for (const k of [-1,0,1]){
    g.hex(INK).surf(S.bareMetal).cyl(.067,.066,.04,8,.147*k,1.418,.157,'z');
    g.hex(k?GUN:RED).surf(S.lacquer).cyl(.054,.056,.059,9,.147*k,1.418,.172,'z');
  }
  for(let i=0;i<6;i++){
    g.hex(INK).box(.564,.023,.025,0,.738+.058*i,.135,NZ);
    g.hex(i===0?RED:GUN).box(i%2?.309:.458,.021,.014,-.021,1.641+.048*i,.18,NZ);
  }
  g.pop();
}

export function deliveryGate(g:Geo,look:Look,chunk:KitChunk,base:number,box:StreetBox){
  cage(g,box,look.tier.name==='phone');
  look.sign(chunk,'no-way',xform(box.x+box.hx+.134,base+2.257,box.z,Math.PI/2),.584);
  for(const side of SIDES)look.lamp({x:box.x+.476,y:base+3.046,z:box.z+side*3.429,r:1,g:.681,b:.293,power:5.738,radius:4.978});
  look.lamps.occlude(box.x-box.hx,base,box.z-box.hz,box.x+box.hx,base+.826,box.z+box.hz);
}
