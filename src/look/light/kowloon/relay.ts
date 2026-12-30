// Radio stations in the inhabited hills. Sites are row and bearing
// samples in the height survey. The city and towers are fictional.
type Paint = readonly [r: number,g: number,b: number,lamp: number];
const STEEL: Paint = [15,20,24,0], CHALK: Paint = [84,77,68,0], SHADE: Paint = [27,30,34,0];
const WARNING: Paint = [227,9,2,244], WINDOW: Paint = [244,163,72,87], RED: Paint = [88,20,10,0];

const sites = [
  [54,1071,49], [52,1084,32], [19,316,58], [32,739,64], [33,816,39], [35,937,33], [36,1469,43],
] as const;

export function relays(xyz: Float32Array, around: number, phone: boolean) {
  const points: number[] = [], paint: number[] = [], strips = new Map<number,number[]>();
  const hop = phone ? 2 : 1;
  let indices = 0;
  for (const [r,a,h] of sites) {
    const row = Math.floor(r/hop);
    const faces = strips.get(row) ?? [];
    strips.set(row,faces);
    function mast(shift: number, height: number, main: boolean) {
      const anchor = 3*(row*around + Math.floor(a/hop)+shift);
      const x = xyz[anchor]!, y = xyz[anchor+1]!, z = xyz[anchor+2]!;
      const d = Math.hypot(x,z), u = x/d, v = z/d;
      // Section along the contour, then height and distance toward town.
      function quad(c: Paint, x0: number, y0: number, x1: number, y1: number,
        x2: number, y2: number, x3: number, y3: number, front = 0, back = front) {
        const i = (xyz.length+points.length)/3;
        points.push(x-v*x0-u*front,y+y0,z+u*x0-v*front, x-v*x1-u*front,y+y1,z+u*x1-v*front,
          x-v*x2-u*back,y+y2,z+u*x2-v*back, x-v*x3-u*back,y+y3,z+u*x3-v*back);
        paint.push(...c,...c,...c,...c);
        faces.push(i,i+1,i+2,i+2,i+1,i+3);
        indices += 6;
      }
      function panel(c: Paint, l: number, r: number, low: number, high: number, inwards = 0) {
        quad(c,l,low,r,low,l,high,r,high,inwards);
      }
      const span = main ? 4.2 : 2.25;
      const top = height*.75;
      if (main) {
        // Concrete plinth, access shed and roof in the gap under the mast.
        panel(SHADE,-13,10,-15,6,4);
        panel(STEEL,-9,-4,-3,4,4.3);
        panel(WINDOW,4,7,3,4.4,4.4);
        quad(CHALK,-13,6,10,6,-13,6,10,6,4,-8);
        panel(CHALK,-14,11,5.8,6.6,4.5);
      }
      const foot = main ? 5 : -5;
      for (const side of [-1,1]) {
        const from = side*span, to = side*.63;
        quad(STEEL,from-1,foot,from+1,foot,to-.64,top,to+.64,top);
      }
      if (main) {
        for (let j = 0; j < 5; j++) {
          const low = foot+(top-foot)*j/5, high = foot+(top-foot)*(j+1)/5;
          const l = (j%2 ? 1 : -1)*(span-(span-.63)*j/5);
          const t = -l*(1-(span-.63)/(5*Math.abs(l)));
          quad(SHADE,l-.62,low,l+.62,low,t-.62,high,t+.62,high);
        }
        for (const rise of [.44,.61,.74]) {
          const at = height*rise;
          panel(STEEL,-4.3,4.3,at-1.3,at);
          panel(CHALK,2.4,4.7,at,at+height*.061);
        }
      }
      panel(STEEL,-.85,.85,top-.5,height);
      if (main) {
        panel(RED,-1.1,1.1,top,top+height*.10);
        panel(CHALK,-1,1,top+height*.10,top+height*.17);
      }
      panel(WARNING,-1.52,1.52,height-1.2,height+1.7);
    }
    mast(0,h,true);
    if (h > 35) mast(1,h*.69,false);
    if (!phone && h > 45) mast(-2,h*.51,false);
  }
  return { points, paint, strips, indices };
}
