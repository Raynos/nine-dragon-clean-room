import { BufferGeometry, Float32BufferAttribute } from 'three/webgpu';

const AROUND = 32, LONG = 18;
const TAU = 2*Math.PI;

/** Local -z faces the mouth. Three successive cuts through a single
 * piece of bread. Keep the outer profile unchanged between bites. */
export class Pastry extends BufferGeometry {
  private readonly starts: number[] = [];
  private readonly edge: number[] = [];
  readonly grip: number;
  readonly pinched: boolean;
  readonly foot: number;
  readonly height: number;

  constructor(id: string) {
    super();
    const bun=id==='steamed-buns', stick=id==='fried-dough';
    const start=stick ? -.081 : -.037, length=stick ? .131 : .074;
    this.pinched = !stick && !bun;
    this.grip = stick ? .029 : .021;
    this.height = bun ? .034 : stick ? .024 : .031;
    const p:number[]=[], colors:number[]=[], triangles:number[]=[];
    let foot=Infinity;
    const point = (x:number,y:number,z:number,r:number,g:number,b:number,k:number): number => {
      foot=Math.min(foot,this.height+y);
      colors.push(r*k,g*k,b*k);
      return p.push(x,this.height+y,z)/3-1;
    };
    const rim:number[]=[];
    for (let j=0;j<=LONG;j++) {
      const u=j/LONG, v=2*u-1;
      const width=Math.sqrt(Math.max(.002,1-v*v));
      const z=start+length*u;
      rim.push(p.length/3);
      for(let i=0;i<AROUND;i++) {
        const a=i*TAU/AROUND, c=Math.cos(a), s=Math.sin(a);
        const k=1+.038*Math.sin(7*a+4.1*j)+.046*Math.cos(9*j-2*a);
        // A pair of fused, blistered lobes on the long fried stick.
        if (stick) {
          const x=.021*c, y=.016*s*(1-.38*Math.exp(-19*c*c));
          point(x*(.7+.3*k),y*k,z,.69,.292,.064,k*(.83+.12*Math.sin(3*a+v)));
        } else if (bun) {
          // Fold the steamed skin in towards the pinch at the crown.
          const x=.037*c*width;
          const tuck=Math.max(0,s*s-v*v)*Math.max(0,s)*Math.cos(11*Math.atan2(v,x/.037));
          const y=.024*s*width+.0026*tuck;
          point(x,y,z,.85,.776,.60,.96+.10*tuck+.18*(k-1));
        } else {
          // Custard sits below the fluted outer lip. The base is narrower.
          const x=.037*c*width;
          const r=Math.hypot(x/.037,v);
          const pastry=s<0 || r>.804;
          const flute=Math.cos(21*Math.atan2(v,x/.037));
          const y=s<0 ? -.012*Math.min(1,-2.7*s*width)
            : r>.804 ? (.014+.0011*flute)*Math.min(1,4*s*width) : .009;
          if (pastry) point(x,y,z,.77,.32,.068,k*(.91+.13*flute));
          else point(x,y,z,.99,.64,.065,1+.18*(k-1));
        }
      }
    }
    // Closing faces at the original ends and behind each bite. Keep
    // their vertices separate so the cut cannot round the unbroken skin.
    const close = (j:number,back=false): void => {
      const cut=j!==0 && j!==LONG, at=start+length*j/LONG;
      const center=point(0,0,at+(cut ? .006 : 0),.93,bun ? .77:.61,bun ? .53:.20,1);
      for(let i=0;i<AROUND;i++){
        const n=3*(rim[j]+i);
        const k=1+.09*Math.sin(7*i+j);
        point(p[n],p[n+1]-this.height,p[n+2],.86,bun ? .77:.48,bun ? .59:.11,k);
        const a=center+i+1, b=center+(i+1)%AROUND+1;
        triangles.push(center,back?a:b,back?b:a);
      }
    };
    for(let j=0;j<LONG;j++) {
      if(j%(LONG/3)===0){
        this.starts.push(triangles.length);
        this.edge.push(start+length*j/LONG);
        close(j);
      }
      for(let i=0;i<AROUND;i++) {
        const a=rim[j]+i,b=rim[j]+(i+1)%AROUND;
        triangles.push(a,b,a+AROUND,b,b+AROUND,a+AROUND);
      }
    }
    close(LONG,true);
    this.starts.push(triangles.length);
    this.foot=foot;
    this.setAttribute('position',new Float32BufferAttribute(p,3));
    this.setAttribute('color',new Float32BufferAttribute(colors,3));
    this.setIndex(triangles);
    this.computeVertexNormals();
  }

  /** The hand brings the next unbroken edge forward on the next lift. */
  radius(next: number): number { return -this.edge[Math.min(next,2)]; }

  eat(count: number): void {
    const n=this.starts[count];
    this.setDrawRange(n,this.starts[3]-n);
  }
}
