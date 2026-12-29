import type { Paint, Shape, V3 } from '../../../look/parts/shape';
import { BRASS, WOOD, painted, plain } from '../../../look/things/make';

export const red = painted([.76,.073,.022], { wet:.64, grime:.23 });
export const enamel = painted([.036,.224,.242], { wet:.65 });
export const ink = plain([.017,.03,.047], { wet:.25 });
export const sheet = plain([.94,.736,.466], { wet:.19 });
export const pale = plain([.909,.844,.622], { wet:.26 });
export const metal = plain([.695,.401,.161], { wet:.63, metal:.74 });
export const edge = plain([.981,.683,.277], { metal:.59, wet:.71 });

/** A separate flange and the dressed back are visible on the climb and the return. */
export function panel(s: Shape, w: number, h: number) {
  s.box([-w,-h,-.055],[w,h,.008],WOOD);
  s.box([-w-.017,h-.025,-.063],[w+.017,h+.012,.069],enamel);
  s.box([-w,-h,.008],[w,h-.025,.019],ink);
  for (const e of [-1,1]) {
    const x = e*(w-.031);
    s.box([x-.015,-h,-.084],[x+.015,h-.023,-.05],metal);
    s.box([x-.019,-h,.019],[x+.019,h-.025,.036],BRASS);
    for(const y of [-h+.036,h-.06]) s.tube([[x,y,.034],[x,y,.043]],.011,pale,6,true);
  }
}

/** Sawn-out crescents match the pair of cuts on the fare. */
export function ticket(s: Shape, x: number, y: number, z: number, side: -1|1, colour: Paint) {
  s.box([x-.109,y-.059,z],[x+.109,y+.059,z+.007],colour);
  const left = x + side*.102;
  for (const off of [-.03,.03]) s.tube([[left,y+off,z+.007],[left,y+off,z+.01]],.012,ink,8,true);
  s.box([x-.066,y+.006,z+.007],[x+.067,y+.024,z+.01],red);
  for (let i=0;i<6;i++) {
    const q=x-.062+.022*i;
    s.box([q,y-.033,z+.007],[q+.009,y-.015,z+.01],ink);
  }
}

export function rim(s: Shape, x: number, y: number, z: number, radius: number, r: number, colour: Paint, n=16) {
  const points = Array.from({length:n+1},(_,i): V3 => {
    const a=i*Math.PI*2/n;
    return [x+Math.sin(a)*radius,y,z+Math.cos(a)*radius];
  });
  s.tube(points,r,colour,5);
}
