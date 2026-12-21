// Goods gathered under the gallery in the herbalists' court. The two
// counters, stalls, tree and columns are already in the physical plan.
import { Geo, S, V3 } from '../look/geo';
import { BOTH, JADE, LINEN, TIMBER } from './hoist';

const BRASS = 0xbf934e, STEEL = 0x52615e, BROWN = 0x6b3524, INK = 0x282120;
const RED = 0xb33120, SAFFRON = 0xe0aa47, MOSS = 0x718237, PINE = 0x355a35;
const PI = Math.PI;

function shop(g: Geo, z: number, dried: boolean, phone: boolean) {
  // Local +Z points at the customer. The stair behind the second
  // group needs an unobstructed edge at x=-19.16.
  g.at(-19.765, -10, z, PI/2);
  g.hex(INK).box(4.153,.821,.077,0,.499,.391);
  for (let i=-3; i<=3; i++) for(let j=0; j<3; j++) {
    const x=i*.564, y=.241+j*.259;
    g.hex((i+j)%3 ? dried ? BROWN : JADE : TIMBER).box(.537,.233,.061,x,y,.438);
    g.hex(BRASS).box(.129,.052,.064,x,y-.021,.475);
    g.hex(LINEN).rectZ(x-.219,y-.031,x-.168,y+.047,.472);
    if(!phone) g.hex(INK).rectZ(x-.204,y-.012,x-.185,y+.031,.476);
  }
  g.hex(BROWN).box(4.418,.116,.14,0,.919,.441);
  g.hex(BRASS).box(4.456,.027,.044,0,.943,.508);
  // Bunches of dried leaves above the open trays of ginger, mint and
  // peel. Bright tips and dark undersides distinguish fresh stock.
  for (let j=-2; j<=2; j++) {
    const x = .74858*j, leaf = (j+(dried?1:0))%2 === 0;
    g.hex(TIMBER).cyl(.266,.333,.176,10,x,.984,-.113);
    g.hex(BRASS).cyl(.339,.339,.029,10,x,1.116,-.113);
    if(leaf) {
      g.hex(PINE).leaves(.224,x,1.359,-.147,phone?12:22,.331,.89,j+7);
      g.hex(MOSS).leaves(.136,x,1.446,-.113,phone?9:17,.248,.94,j+1);
    } else {
      for(let i=-1;i<=1;i++) {
        g.hex(i===0?SAFFRON:0xc27b47).sphere(.068,x+i*.137,1.342,-.134,6,4,1.21,.93,1.817);
        if(!phone)g.hex(LINEN).sphere(.043,x+i*.122+.036,1.391,-.146,5,4,1.4,1.18);
      }
    }
    const base = 2.162+.087*Math.cos(j*2.17);
    g.hex(INK).cyl(.013,.013,2.886-base,4,x,base,.07);
    g.hex(BRASS).cyl(.058,.047,.074,6,x,base,.07);
    for (const d of BOTH) {
      g.hex(dried ? d===1?SAFFRON:0xb57329 : d===1?PINE:MOSS)
        .leaves(.084,x+d*.061,base-.098,.063,phone?10:19,.246,1.47,11*j+d);
      g.hex(TIMBER).tube([V3(x,base,.07),V3(x+.112*d,base-.264,.063)],.019,4);
    }
  }
  for(const side of BOTH) {
    g.hex(RED).post(.096,2.83,.101,side*2.051,.013,.345);
    for(const y of [.917,2.013,2.778]) g.hex(BRASS).box(.132,.09,.147,side*2.051,y,.352);
  }
  g.hex(BROWN).box(4.306,.153,.58,0,2.816,.217);
  g.hex(INK).box(2.575,.677,.111,0,2.481,.418);
  g.surf(S.emissive).color(3.742,1.887,.644).box(3.967,.064,.079,0,2.728,.012).surf(S.concrete);
  g.pop();
}

function wishes(g: Geo, x: number, z: number, phone: boolean) {
  const end = V3(-8.736,-5.803,103.66);
  const along = (u: number) => V3(x,-6.478,z).lerp(end,u).add(V3(0,-.487*Math.sin(u*PI),0));
  g.hex(BROWN).tube(Array.from({length:16},(_,i)=>along(i/15)),.019,4);
  const yaw = Math.atan2(z-end.z,end.x-x);
  for (let i=1;i<16;i++) {
    const p = along(i/16), tilt = Math.cos(i*7.211)*.172;
    g.at(p.x,p.y,p.z,yaw+tilt*2.71,tilt,.063);
    g.hex(BRASS).box(.042,.104,.04,0,-.024);
    g.hex(i%4===0?LINEN:i%3===0?SAFFRON:RED).box(.165,.286,.018,0,-.198);
    g.hex(i%4===0?RED:SAFFRON).box(.063,.068,.023,0,-.142);
    if(!phone)for(const t of [-1,1]) g.hex(INK).box(.015,.087,.021,t*.026,-.252);
    g.pop();
  }
}

export function herbalists(g: Geo, phone: boolean) {
  shop(g,92.791,false,phone);
  shop(g,105.879,true,phone);
  wishes(g,-19.64,96.19,phone);
  wishes(g,3.145,99.431,phone);
  g.at(-8.736,-10,103.66);
  // Curb, polished bands and low flowering herbs on the shaded side.
  g.hex(BROWN).cyl(.814,.802,.119,16,0,.006);
  for(const y of [.132,.418]) g.hex(BRASS).cyl(.783,.788,.047,16,0,y);
  for(let j=0;j<12;j++) {
    g.at(0,0,0,j*PI/6);
    g.hex(j%2 ? PINE : MOSS).leaves(.168,0,.843,.578,phone?9:17,.246,.788,j*13);
    g.hex(j%3 ? SAFFRON : RED).sphere(.056,.02,1.012,.587,5,3,.827,1.262);
    g.pop();
  }
  g.pop();
}
