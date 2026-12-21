// Two inhabited storeys of clearance above the roof walks. The old
// windows face west on a steel pier, backed by the lift shaft's doors.
import { Geo, S, V3, NZ } from './geo';
import { PIGEON_ARCADE, STREET } from './street-plan';
import type { Look } from './index';

const IRON=0x3c423f, GREEN=0x205954, STEEL=0x787c72, DARK=0x1e2528;
const COPPER=0xad7341, OXIDE=0x9e3e27, BOTH=[-1,1];

export function streetArcade(g:Geo, look:Look, Y:number, phone:boolean) {
  const { start, piers, depth, span, left, right, width, height, floors } = PIGEON_ARCADE;
  const top=STREET.top+height*floors, rise=top-STREET.top;
  for (const [i,z] of piers.entries()) {
    const length=(i===0?left:right)*width;
    g.at(start+depth/2,STREET.top,z);
    g.hex(GREEN).surf(S.paintedMetal).post(depth,rise,span);
    for(const d of BOTH) {
      g.hex(IRON).post(depth+.033,rise,.103,0,0,d*(span/2-.038));
      g.hex(STEEL).post(.068,rise,.167,depth/2-.024,0,d*(span/2-.066));
      for(let j=0;j<3;j++) {
        const y=.779+j*2.511;
        g.hex(COPPER).box(depth+.044,.076,.135,0,y,d*(span/2-.033));
      }
    }
    // East side where the courier passes close to the shaft.
    g.at(depth/2,0,0,Math.PI/2);
    for(const y of [.704,4.331]) {
      g.hex(DARK).surf(S.rubber).box(1.917,2.227,.034,0,y+1.114,.012,NZ);
      for(const d of BOTH) {
        g.hex(0x555d57).surf(S.corrugated).box(.888,2.08,.036,d*.456,y+1.116,.04,NZ);
        g.hex(COPPER).surf(S.bareMetal).box(.171,.061,.051,d*.246,y+1.149,.06,NZ);
        for(const k of BOTH)g.hex(IRON).box(.489,.063,.037,d*.453,y+1.706+k*.085,.079,NZ);
      }
      g.hex(STEEL).box(2.171,.091,.163,0,y+.008,.052,NZ);
      g.color(1.8,.85,.295).surf(S.emissive).box(.91,.058,.108,0,y+2.263,.057,NZ);
    }
    g.pop().pop();
    // Two transfer girders with short diagonal stiffeners behind the
    // flanges. The column beside the south walk stops short of its rail.
    const x=start+length*.5;
    g.hex(0x64615a).surf(S.concrete).box(length,.277,3.546,x,top-.064,z);
    if (i===1) {
      g.hex(IRON).surf(S.paintedMetal).post(.512,24.5,2.934,start+length-.307,STREET.top,z);
      for(let h=14.043;h<38;h+=3.5) {
        g.hex(COPPER).box(.622,.154,3.136,start+length-.307,h,z);
        g.hex(STEEL).box(.686,.061,3.165,start+length-.307,h-.092,z);
      }
    }
    for(const d of BOTH) {
      const u=z+d*1.086;
      g.hex(GREEN).surf(S.paintedMetal).box(length,.282,.362,x,top-.286,u);
      g.hex(IRON).box(length,.207,.376,x,top-1.369,u);
      g.hex(COPPER).box(length,.041,.389,x,top-1.473,u);
      const n=i===0?8:4, step=length/n;
      for(let j=0;j<n;j++) {
        const x0=start+j*step, x1=x0+step;
        g.hex(OXIDE).tube([V3(x0,top-(j%2?.335:1.316),u),V3(x1,top-(j%2?1.316:.335),u)],.126,4);
        if(!phone && j) {
          g.hex(IRON).box(.18,.873,.188,x0,top-.857,u);
          g.hex(COPPER).box(.257,.149,.418,x0,top-1.357,u);
        }
      }
      g.hex(STEEL).surf(S.bareMetal).cyl(.082,.082,length,7,start,top-.44,z+d*.711,'x',false);
    }
    for(let j=0;j<length/width;j++) {
      const q=start+width*(j+.5);
      g.hex(IRON).box(.19,.243,2.132,q,top-.411,z);
      g.hex(GREEN).box(.334,.176,1.35,q,top-.587,z);
      g.color(2.174,1.527,.789).surf(S.emissive).box(.197,.061,1.036,q,top-.698,z);
    }
    look.lamp({x,y:Y+top-1.581,z,r:1,g:.756,b:.439,power:15,radius:7.23});
  }
}
