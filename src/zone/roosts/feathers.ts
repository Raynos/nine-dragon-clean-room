// A rock pigeon's two dark bars live on the coverts. The long, separate
// primaries fold behind them. Shapes and colour are shared between poses.
import {Vector3} from 'three/webgpu';

export type Colour = readonly [number,number,number];
type P = [number,number,number];
type Joint = 'body' | 'neck' | 'head' | 'feet' | 'tail' | 'left' | 'right';
const {cos,sin,PI} = Math;
const dark: Colour = [.021,.022,.031], slate: Colour = [.10,.13,.16], ash: Colour = [.32,.35,.39];
const blush: Colour = [.44,.069,.058], white: Colour = [.82,.78,.68], gold: Colour = [.92,.33,.025];
const green: Colour = [.025,.20,.122], purple: Colour = [.16,.064,.21];
const pale: Colour = [.48,.49,.47], bill: Colour = [.037,.032,.048];

function tint(c:Colour,k:number): Colour { return [c[0]*k,c[1]*k,c[2]*k]; }

export class Cut {
  readonly pos: number[] = [];
  readonly norm: number[] = [];
  readonly open: number[] = [];
  readonly ink: number[] = [];
  readonly index: number[] = [];
  readonly parts: {joint:Joint;start:number;end:number}[] = [];
  private part(joint:Joint, shape:()=>void):void {
    const start=this.pos.length;
    shape();
    this.parts.push({joint,start,end:this.pos.length});
  }
  private vertex(p:P,n:P,c:Colour,flight:P=p): number {
    const i = this.pos.length/3;
    this.pos.push(...p); this.norm.push(...n); this.ink.push(...c);
    this.open.push(...flight);
    return i;
  }
  private cell(i:number,j:number,k:number,l:number,flip=false):void {
    if(flip) this.index.push(i,l,k,k,j,i); else this.index.push(i,j,k,k,l,i);
  }
  /** z from tail to bill. Rings follow the breast, never a sphere stretched on one axis. */
  private breast(c: Colour): void {
    const rings = [
      [-.12,.093,.009,.008],[-.094,.099,.032,.018],[-.058,.106,.047,.036],
      [-.022,.107,.056,.052],[.014,.111,.061,.059],[.049,.121,.057,.059],
      [.076,.125,.042,.044],[.091,.127,.022,.024],[.095,.133,.002,.005],
    ];
    const steps = 12;
    for (let r=0;r<rings.length;r++) {
      const [z,y,w,h]=rings[r]!, [z0,y0,w0,h0]=rings[Math.max(0,r-1)]!, [z1,y1,w1,h1]=rings[Math.min(rings.length-1,r+1)]!;
      for(let i=0;i<steps;i++) {
        const a=2*PI*i/steps, x=cos(a), b=sin(a);
        const n=new Vector3(x,b,-(x*x*(w1-w0)+b*((y1-y0)+b*(h1-h0)))/(z1-z0)).normalize();
        const j=this.vertex([w*x,y+h*b,z],[n.x,n.y,n.z],tint(c,.88+.14*b+.045*sin(7*i+3*r)));
        if(r) { const k=i===steps-1?j-steps+1:j+1; this.cell(j-steps,k-steps,k,j); }
      }
    }
  }
  private ellipsoid(p:P,r:P,colour:Colour|((u:number,v:number)=>Colour),w=9,h=5):void {
    for(let y=0;y<=h;y++) {
      const v=(y/h-.5)*PI;
      for(let k=0;k<w;k++) {
        const a=k*PI*2/w;
        const x=cos(v)*cos(a), b=sin(v), z=cos(v)*sin(a);
        const n=new Vector3(x/r[0],b/r[1],z/r[2]).normalize();
        const i=this.vertex([p[0]+r[0]*x,p[1]+r[1]*b,p[2]+r[2]*z],[n.x,n.y,n.z],typeof colour==='function'?colour(a,b):colour);
        if(y) { const j=k===w-1?i-w+1:i+1; this.cell(i-w,i,j,j-w); }
      }
    }
  }
  private quill(a:P,b:P,start:number,end:number,colour:Colour,sides=5): void {
    const axis = new Vector3().subVectors(new Vector3(...b),new Vector3(...a)).normalize();
    const u = new Vector3(Math.abs(axis.x)>.8?0:1,Math.abs(axis.x)>.8?1:0,0).cross(axis).normalize();
    const v = new Vector3().crossVectors(axis,u), n = new Vector3();
    for(let i=0;i<sides;i++) {
      const q=2*PI*i/sides;
      n.copy(u).multiplyScalar(cos(q)).addScaledVector(v,sin(q));
      const pair = (p:P,r:number)=>this.vertex([p[0]+n.x*r,p[1]+n.y*r,p[2]+n.z*r],[n.x,n.y,n.z],colour);
      const l=pair(a,start); pair(b,end);
      const m = i===0?l+2*sides-2:l-2;
      this.cell(m,l,l+1,m+1);
    }
  }

  private wing(e:number,base: Colour,bar:Colour,mottled:boolean):void {
    const edge = [0,.14,.21,.32,.36,.48,.52,.64,.69,.86,1];
    const across = [0,.16,.54,.82,1];
    for(let i=0;i<edge.length;i++) {
      const u=edge[i]!;
      for(let j=0;j<across.length;j++) {
        const v=across[j]!, arch=sin(PI*u);
        const fold:P=[e*(.05-.014*u+.019*arch+.004*sin(v*PI)), .122+.017*arch+.017*u-v*(.039+.029*arch), .067-.13*u-v*.070];
        const out:P=[e*(.020+u*.153), .133+.02*arch+.008*sin(PI*v), .067+.018*arch-v*(.139+.025*arch)];
        const stripe = (i===3||i===5) && j>=1;
        const spot = mottled && (i+j*2)%3===0;
        const c = tint(stripe||spot?bar:base, .77+.3*sin(PI*v)-.08*cos(11*i));
        const k=this.vertex(fold,[e*(.46+.49*sin(v*PI)),.82-1.33*v,.24-.74*u],c,out);
        if(i&&j) this.cell(k-across.length-1,k-1,k,k-across.length,e<0);
      }
    }
    // Each primary has a pale vane and darker outer web. Tips separate in
    // the upstroke as the wrist turns, and stack past the rump at rest.
    for(let i=0;i<10;i++) {
      const u=i/9, wing=.323-.136*u*u, tip=.058-.19*u;
      for(let j=0;j<=3;j++) for(let side=0;side<3;side++) {
        const s=side-1, v=[0,.57,.91,1][j]!, width=.016*(1-.77*v**5);
        const fold:P=[e*(.041-.018*v+.003*u), .138-v*.039-.042*u+.003*s, -.054-.025*u-v*(.120-.070*u)];
        const out:P=[e*(.142+.017*u+(wing-.142-.017*u)*v-s*width*(.1+.8*u)),.138-.019*v+.006*u-.002*s*s,
          .057-.13*u+(tip-.057+.13*u)*v-s*width*(1-.45*u)];
        const shade = j>=2 ? dark : side===2 ? bar : tint(base,side===1?.78:.45);
        const n=this.vertex(fold,[e*.73,.33,-.3],shade,out);
        if(j&&side) this.cell(n-4,n-1,n,n-3,e<0);
      }
    }
  }

  constructor(variant: number, ring: boolean) {
    const red=variant===3, chalk=variant===6, charcoal=variant===5;
    const bar=red?[.21,.069,.031] as const:chalk?[.55,.57,.59] as const:dark;
    const base=ring?pale:red?[.50,.26,.135] as const:chalk?white:charcoal?slate:ash;
    this.part('body',()=>this.breast(chalk?white:red?[.28,.14,.10]:charcoal?[.045,.053,.066]:[.16,.18,.20]));
    this.part('neck',()=>{
      this.ellipsoid([0,.153,.053],[.041,.051,.036],(a,v)=> chalk ? white : tint(cos(3*a+v*2)>.06?green:purple,.76+.15*sin(v*13+a)),12,7);
    });
    this.part('head',()=>{
      const head=chalk?white:ring?[.20,.23,.27] as const:slate;
      this.ellipsoid([0,.201,.067],[.032,.035,.036],(a,v)=>tint(head,.88+.21*v+.05*sin(a*2)),12,8);
      // White cere over the dark bill, orange iris and corneal catchlight.
      this.quill([0,.198,.09],[0,.187,.128],.011,.002,bill,7);
      this.ellipsoid([0,.200,.103],[.009,.006,.011],pale,7,4);
      for(const e of [-1,1]) {
        this.ellipsoid([e*.029,.206,.077],[.004,.0064,.0065],gold,7,4);
        this.ellipsoid([e*.032,.206,.077],[.002,.0039,.0039],dark,6,4);
        this.ellipsoid([e*.034,.2077,.078],[.0008,.0009,.0008],white,4,2);
      }
    });
    this.part('feet',()=>{
      for(const e of [-1,1]) {
        const x=e*.016;
        this.quill([x,.077,0],[x,.029,-.01],.008,.003,blush);
        this.quill([x,.029,-.01],[x,.004,.005],.0035,.003,blush);
        if(e>0&&ring) {
          this.quill([x,.026,-.0082],[x,.017,-.0028],.006,.006,gold,8);
          this.quill([x,.022,-.0058],[x,.021,-.0052],.0061,.0061,dark,8);
        }
        for(const t of [-1,0,1]) {
          const reach = .034-.010*Math.abs(t);
          this.quill([x,.004,.005],[x+t*.012,-.004,reach],.0024,.0014,blush,4);
          this.quill([x+t*.012,-.004,reach],[x+t*.014,-.012,reach+.004],.0015,.0004,bill,3);
        }
        this.quill([x,.005,.005],[x,-.006,-.024],.0025,.0008,blush,4);
      }
    });
    this.part('tail',()=>{
      for(let i=0;i<11;i++) {
        const side = (i-5)*.2;
        for(let j=0;j<4;j++) for(let edge=0;edge<2;edge++) {
          const t=[0,.58,.68,1][j]!, s=side+(edge-.5)*.25;
          const pos:P=[s*(.022+.013*t),.095-.020*t-.004*s*s,-.061-t*(.132-.019*s*s)];
          const flight:P=[s*(.023+.080*t),.094-.037*t-.008*s*s,pos[2]];
          const k=this.vertex(pos,[0,1,0],j>=2?bar:tint(base,(.29+.1*edge)),flight);
          if(j&&edge) this.cell(k-3,k-2,k,k-1);
        }
      }
    });
    for(const e of [-1,1]) this.part(e<0?'left':'right',()=>this.wing(e,base,bar,variant===4 || variant===8));
  }
}
