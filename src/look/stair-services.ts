// The radio repairer runs coax up the stair to a communal bank of meters.
// Stay behind the inner handrail, with free headroom under the stair.
import { Geo, NX, NY, NZ, PX, PY, S, V3, xform } from './geo';
import type { Look } from './index';
import type { KitChunk } from './kit';
import { COVERED_ROAD, STREET } from './street-plan';

const iron=0x393d3a, copper=0xaa7951, bone=0xe2ce9a, jade=0x417066, blue=0x25518b;
const front=NX|NY|NZ|PX|PY;

function meter(g:Geo, x:number, high:number, paint:number, slim:boolean) {
  g.at(x,high,STREET.right,Math.PI);
  g.hex(iron).surf(S.bareMetal).box(.528,.728,.075,0,0,.0375,NZ);
  g.hex(paint).surf(S.paintedMetal).box(.498,.694,.036,0,0,.087,NZ);
  for (const side of [-1,1]) {
    g.hex(copper).surf(S.bareMetal).box(.047,.092,.038,.232,side*.222,.105,NZ);
    g.hex(iron).box(.029,.065,.026,-.207,side*.221,.112,NZ);
  }
  g.hex(0x252321).surf(S.rubber).box(.291,.077,.017,0,-.182,.111,NZ);
  g.hex(0x242225).cyl(.162,.149,.026,12,0,.091,.103,'z');
  g.hex(bone).surf(S.tile).cyl(.136,.132,.007,12,0,.091,.129,'z');
  for(let i=-3;i<=3;i++) {
    g.at(0,.091,.137,0,0,i*.39).hex(i===-3?0xa52215:iron).surf(S.paintedMetal)
      .box(.011,i%3?.021:.036,.002,0,.103,0,front).pop();
  }
  g.at(0,.091,.141,0,0,paint===jade?-.79:.33).hex(iron).box(.012,.114,.008,0,.038,0,NZ).pop();
  g.hex(copper).surf(S.gold).cyl(.018,.018,.006,7,0,.091,.145,'z');
  for(let i=0;i<5;i++)g.hex(i===4?0xab392b:bone).surf(S.paper).box(.036,.046,.004,-.101+.051*i,-.182,.122,front);
  if(!slim) {
    g.hex(0xaa9884).surf(S.bareMetal).box(.242,.044,.012,0,-.282,.106,NZ);
    for(let i=0;i<12;i++)g.hex(iron).box(i%3?.005:.012,.021,.002,-.097+.017*i,-.282,.113,front);
  }
  g.pop();
}

export function stairServices(g:Geo, look:Look, chunk:KitChunk, Y:number) {
  const s=COVERED_ROAD.stairs[0], wall=STREET.right, slim=look.tier.name==='phone';
  const angle=Math.atan2(s.y1,s.x1-s.x0), span=Math.hypot(s.x1-s.x0,s.y1);
  // An enamel curb skirt, repaired in short sections. The red line follows
  // the slope, then turns under the meter shelf.
  g.at(s.x0,0,wall,0,0,angle);
  g.hex(iron).surf(S.bareMetal).box(span,.515,.042,span/2,.187,-.021);
  for(let i=0;i<10;i++) {
    const x=span/10*(i+.5);
    g.hex([0x516e63,0x39594f,0x44645a,0x49675a][i%4]).surf(S.paintedMetal)
      .box(span/10-.011,.419,.018,x,.206,-.048);
    g.hex(i===6?copper:bone).box(span/10-.01,.045,.007,x,.351,-.061);
    g.hex(0x973f2b).box(span/10-.006,.032,.013,x,.435,-.063);
    if(!slim)g.hex(copper).surf(S.gold).cyl(.018,.018,.008,6,x-.265,.389,-.067,'z');
  }
  g.pop();
  // Three distinct circuits feed the shop and the flats from a ceramic
  // junction under the last landing. Flexible wire bows between clips.
  for(const [i,x] of [-98.37,-97.76,-97.15].entries()) {
    const y=.91+i*.33;
    meter(g,x,y,[jade,0x7b3a2c,0x375262][i],slim);
    for(const d of [-.101,.101]) {
      const z=wall-(d>0?.091:.04), lead=(i-1)*.075;
      g.hex(d>0?copper:iron).surf(S.bareMetal).tube([
        V3(x+d,y-.328,z),V3(x+d,.42-i*.103,z),V3(x+d+.078,.36-i*.103,z),V3(-96.28,.36-i*.103,z),
      ],.022,5);
      g.hex(0x2e2920).surf(S.rubber).tube([
        V3(x+d,y+.338,z),V3(x+d,y+.505,z),V3(x+d+.074,y+.57,z),
        V3(-96.62+lead,y+.538,z),V3(-96.55+lead,y+.67,z),V3(-96.55+lead,2.515,z),
      ],.019,5);
    }
    g.hex(0xb7a886).surf(S.bareMetal).box(.294,.063,.077,x,y-.399,wall-.055);
  }
  g.hex(iron).surf(S.paintedMetal).box(.33,.498,.101,-96.536,2.455,wall-.051);
  for(let i=-1;i<=1;i++) {
    g.hex(bone).surf(S.tile).cyl(.039,.036,.106,7,-96.54,2.47+i*.113,wall-.159,'z');
  }
  // Twin leads clipped above the stair rail.
  const at=(x:number,h:number,d=.065)=>V3(x,h,wall-d);
  for(const [i,colour] of [0x272422,0x6e452e].entries()) {
    const h=2.851+i*.104;
    g.hex(colour).surf(S.rubber).tube([at(-102.14,h),at(-101.06,h-.06),at(-100.42,h),
      at(-99.75,h+.034),at(-99.49,h+.119),at(-98.27,3.765+i*.087),at(-96.55,3.795+i*.087)],.023,6);
    g.hex(0x847560).surf(S.bareMetal).tube([at(-96.55,3.795+i*.087),at(-96.54+i*.068,3.69),
      at(-96.54+i*.068,2.68)],.023,6);
  }
  g.hex(iron).surf(S.paintedMetal).box(.264,.384,.116,-102.046,2.917,wall-.06);
  for(const x of [-101.29,-100.42,-99.74,-98.15,-97.01]) {
    const y=x<-99?2.912:3.811;
    g.hex(copper).surf(S.bareMetal).box(.061,.307,.032,x,y,wall-.093);
    g.box(.061,.055,.099,x,y+.126,wall-.061).box(.061,.055,.099,x,y-.126,wall-.061);
  }
  // A small painted laundry direction from the shop below the third flight.
  const x=-100.589,y=2.294;
  g.at(x,y,wall,Math.PI);
  g.hex(iron).surf(S.bareMetal).box(1.325,.558,.048,0,0,.024,NZ);
  g.hex(bone).surf(S.paintedMetal).box(1.27,.495,.021,0,0,.054,NZ);
  g.hex(blue).box(1.22,.457,.013,0,0,.072,NZ);
  g.at(-.359,.016,.083,0,0,-angle).hex(0xf8e8c3).box(.342,.062,.012);
  for(const t of [-1,1])g.at(-.113,.061*t,0,0,0,t*.774).box(.176,.062,.012).pop();
  g.pop().pop();
  look.sign(chunk,'laundry',xform(x-.194,Y+y,wall-.095,Math.PI),.389,{depth:.018,lamp:false,gain:.76});
}
