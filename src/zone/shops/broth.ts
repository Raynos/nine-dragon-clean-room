import { BufferAttribute, BufferGeometry } from 'three/webgpu';

// Inner wall of the spun ceramic bowl in open/food.ts. Below the
// shoulder it slopes .008 m over .05 m. Above it the slope is 2.
const RIM = .066, BASE = .026, SHOULDER = .05;
const SECTORS = 28;
const cos = Array.from({ length: SECTORS }, (_,i) => Math.cos(i*2*Math.PI/SECTORS));
const sin = Array.from({ length: SECTORS }, (_,i) => Math.sin(i*2*Math.PI/SECTORS));

/** Distance from the centre to the wall where the water plane meets it. */
function edge(height: number, slope: number): number {
  const outer = (height + RIM)/(2+slope);
  return outer<SHOULDER ? (height-BASE)/(.16+slope) : outer;
}

/** Volume per radian of a wedge, from the bottom to the free surface.
 * At radius r the depth is A − B r. Integrate (A − B r) r out to the
 * intersection, splitting at the change in wall slope. */
function wedge(height: number, slope: number, r: number): number {
  const a=Math.min(SHOULDER,r);
  const inner=a*a*((height-BASE)/2-(.16+slope)*a/3);
  if (a===r) return inner;
  return inner+(r*r-a*a)*(height+RIM)/2-(r*r*r-a*a*a)*(2+slope)/3;
}

function volume(height: number, tilt: number): number {
  let sum=0;
  for (const c of cos) {
    const slope=c*tilt;
    sum += wedge(height,slope,edge(height,slope));
  }
  return sum/SECTORS;
}

/** The liquid stays horizontal as the hands tip the bowl. Its volume
 * only changes at the lips, so each drink requires a little more tilt. */
export class Broth extends BufferGeometry {
  private readonly p = new BufferAttribute(new Float32Array(3*(SECTORS+1)),3);
  private readonly n = new BufferAttribute(new Float32Array(3*(SECTORS+1)),3);
  private at = -1;
  private left = 0;
  private limit = 0;
  private last = -1;
  private angle = 0;

  constructor() {
    super();
    const fan:number[]=[];
    for(let i=0;i<SECTORS;i++) fan.push(0,i+1,(i+1)%SECTORS+1);
    this.setAttribute('position',this.p).setAttribute('normal',this.n).setIndex(fan);
    this.tip(0,0);
  }

  tip(raise: number, drunk: number): number {
    if (raise===this.last && drunk===this.at) return this.angle;
    if (drunk!==this.at) {
      this.at=drunk;
      // Around 30 ml per mouthful, with liquid still covering the
      // bottom of the tilted cup on his last swallow.
      const level=.049-.003*drunk;
      this.left=wedge(level,0,edge(level,0));
      let lo=0,hi=.58;
      for(let j=0;j<12;j++) {
        const k=(lo+hi)/2;
        if (volume(RIM*(1-k),k)>this.left) lo=k; else hi=k;
      }
      this.limit=lo;
    }
    this.last=raise;
    const tilt=this.limit*raise;
    let low=BASE, high=RIM*(1-tilt);
    for(let j=0;j<12;j++) {
      const h=(low+high)/2;
      if (volume(h,tilt)>this.left) high=h; else low=h;
    }
    this.angle=Math.atan(tilt);
    const cy=Math.cos(this.angle), cz=Math.sin(this.angle);
    this.p.setXYZ(0,0,low,0);
    this.n.setXYZ(0,0,cy,cz);
    for(let i=0;i<SECTORS;i++) {
      const r=edge(low,cos[i]*tilt), z=r*cos[i];
      this.p.setXYZ(i+1,r*sin[i],low-tilt*z,z);
      this.n.setXYZ(i+1,0,cy,cz);
    }
    this.p.needsUpdate=this.n.needsUpdate=true;
    return this.angle;
  }
}
