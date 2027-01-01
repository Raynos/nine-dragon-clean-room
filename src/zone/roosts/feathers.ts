// A rock pigeon's two dark bars live on the coverts. The long, separate
// primaries fold behind them. Shapes and colour are shared between poses.
import {Vector3} from 'three/webgpu';

export type Colour = readonly [number,number,number];
type P = [number,number,number];
type Joint = 'body' | 'head' | 'eye' | 'feet' | 'tail' | 'left' | 'right';
const {cos,sin,PI} = Math;
const dark: Colour = [.021,.022,.031], slate: Colour = [.10,.13,.16], ash: Colour = [.32,.35,.39];
const blush: Colour = [.33,.092,.086], white: Colour = [.82,.78,.68];
const pale: Colour = [.48,.49,.47], bill: Colour = [.037,.032,.048];

function tint(c:Colour,k:number): Colour { return [c[0]*k,c[1]*k,c[2]*k]; }

export class Cut {
  readonly pos: number[] = [];
  readonly norm: number[] = [];
  readonly open: number[] = [];
  readonly ink: number[] = [];
  readonly index: number[] = [];
  readonly surface: number[] = [];
  private down = 0;
  readonly parts: {joint:Joint;start:number;end:number}[] = [];
  private part(joint:Joint, shape:()=>void):void {
    const start=this.pos.length;
    shape();
    this.parts.push({joint,start,end:this.pos.length});
  }
  private vertex(p:P,n:P,c:Colour,flight:P=p): number {
    const i = this.pos.length/3;
    this.surface.push((p[0]*.79+p[2]) * 11, (p[1]+.31*p[2])*15, this.down,0);
    this.pos.push(...p); this.norm.push(...n); this.ink.push(...c);
    this.open.push(...flight);
    return i;
  }
  private cell(i:number,j:number,k:number,l:number,flip=false):void {
    if(flip) this.index.push(i,l,k,k,j,i); else this.index.push(i,j,k,k,l,i);
  }
  /** Horizontal contours of the rump, crop, throat and crown. The
   * collar bends with the skull and has no seam across the breast. */
  private mantle(base:Colour, head:Colour, chalk:boolean):void {
    const rings = [
      [.048,.006,.018,-.013],[.053,.028,.039,-.034],[.066,.040,.067,-.067],
      [.081,.049,.081,-.099],[.10,.054,.099,-.109],[.118,.053,.105,-.094],
      [.132,.049,.106,-.062],[.143,.044,.105,-.021],[.153,.039,.102,.003],
      [.166,.033,.099,.026],[.179,.029,.100,.041],[.189,.029,.110,.047],
      [.199,.030,.114,.052],[.208,.027,.111,.055],[.216,.020,.102,.060],
      [.221,.012,.092,.067],[.223,.0001,.0801,.0799],
    ];
    const count=15;
    for(let r=0;r<rings.length;r++) {
      const [y,w,fore,back]=rings[r]!, [y0,w0,f0,b0]=rings[Math.max(0,r-1)]!, [y1,w1,f1,b1]=rings[Math.min(rings.length-1,r+1)]!;
      const mid=(fore+back)*.5, d=(fore-back)*.5;
      for(let i=0;i<=count;i++) {
        const a=2*PI*i/count, x=cos(a), z=sin(a);
        const along = (f1-f0)*(1+z)*.5+(b1-b0)*(1-z)*.5;
        const n=new Vector3(x, -(x*x*(w1-w0)+z*along*w/d)/(y1-y0),z*w/d).normalize();
        const feather = .92 + .06*sin(a*5+r*3)+.06*cos(9*a+5*r);
        const collar = Math.min(1,Math.max(0,(y-.113+.007*sin(a*4))/.026), Math.max(0,(.19-y)/.027));
        const ink=chalk ? base : r<6?base:r>=10?head:r<8?[.073,.060,.098] as const:[.04,.084,.093] as const;
        const p:P=[x*w,y,mid+z*d];
        const k=this.vertex(p,[n.x,n.y,n.z],tint(ink,feather));
        this.surface.splice(this.surface.length-4,4, i/count*7,4.6-y*22,1,chalk ? 0 : collar);
        if(i&&r) this.cell(k-count-2,k-1,k,k-count-1);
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
        if(y) {
          const j=k===w-1?i-w+1:i+1;
          if(y<h) this.index.push(i-w,i,j);
          if(y>1) this.index.push(j,j-w,i-w);
        }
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

  // The tube follows the sloping tarsus. Rolled edges keep a small
  // highlight when the stamped number is too far away to resolve.
  private band(x:number):void {
    const sides=16, brass:Colour=[.91,.49,.076];
    for(const [r,t,radius] of [
      [0,0,.0052],[1,.06,.0067],[2,.11,.00635],[3,.89,.00635],[4,.94,.0067],[5,1,.0052],
    ] as const) {
      for(let i=0;i<=sides;i++) {
        const a=i*2*PI/sides, u=cos(a), v=sin(a);
        const rim=r===0?-1:r===5?1:0;
        const n = new Vector3(u,.5145*v-.8575*rim,.8575*v+.5145*rim).normalize();
        const k=this.vertex([x+radius*u,.026-.009*t+radius*.5145*v,-.0082+.0054*t+radius*.8575*v],
          [n.x,n.y,n.z],brass);
        this.surface.splice(this.surface.length-4,4,1-i/sides,t,-1,0);
        if(i&&r) this.cell(k-sides-2,k-sides-1,k,k-1);
      }
    }
  }
  private wing(e:number,base: Colour,bar:Colour,mottled:boolean):void {
    const edge = [0,.14,.21,.32,.36,.48,.52,.64,.69,.86,1];
    const across = [0,.16,.42,.65,.88,1];
    for(let i=0;i<edge.length;i++) {
      const u=edge[i]!;
      for(let j=0;j<across.length;j++) {
        const v=across[j]!, arch=sin(PI*u);
        const rim = sin(v*PI);
        const fold:P=[e*(.033-.001*u+.013*arch + (.009+.009*arch)*rim),
          .115 + .025*arch + .006*u - v*(.024+.044*arch),
          .068-.143*u-v*.058+.014*rim];
        const out:P=[e*(.020+u*.153), .133+.02*arch+.008*sin(PI*v), .067+.018*arch-v*(.139+.025*arch)];
        const stripe = (i===5||i===7) && j>=1;
        const spot = mottled && (i+j*2)%3===0;
        const c = tint(stripe||spot?bar:base, .77+.3*sin(PI*v)-.08*cos(11*i));
        const k=this.vertex(fold,[-e*(.55+.51*rim),-1+1.70*v,-.42+.92*u],c,out);
        if(i&&j) this.cell(k-across.length-1,k-1,k,k-across.length,e<0);
      }
    }
    // Each primary has a pale vane and darker outer web. Tips separate in
    // the upstroke as the wrist turns, and stack past the rump at rest.
    for(let i=0;i<10;i++) {
      const u=i/9, wing=.323-.136*u*u, tip=.058-.19*u;
      for(let j=0;j<=3;j++) for(let side=0;side<3;side++) {
        const s=side-1, v=[0,.57,.91,1][j]!, width=.016*(1-.77*v**5);
        const fold:P=[e*(.044-.021*v+.0009*u), .120-v*.040-.028*u+.003*s, -.054-.036*u-v*(.140-.055*u)];
        const out:P=[e*(.142+.017*u+(wing-.142-.017*u)*v-s*width*(.1+.8*u)),.138-.019*v+.006*u-.002*s*s,
          .057-.13*u+(tip-.057+.13*u)*v-s*width*(1-.45*u)];
        const shade = j>=2 ? dark : side===2 ? bar : tint(base,side===1?.78:.45);
        const n=this.vertex(fold,[e*.72,.49,-.29],shade,out);
        if(j&&side) this.cell(n-4,n-1,n,n-3,e<0);
      }
    }
  }

  /** The upper bill hooks over the shorter lower mandible. A raised
   * chalky cere sits astride the ridge on either side of the nostrils. */
  private beak():void {
    type Ring=readonly [number,number,number,number];
    const arc=(path:readonly Ring[],sides:number,ink:Colour,soft=false)=>{
      for(let j=0;j<path.length;j++){
        const [z,y,w,h]=path[j]!;
        const prev=path[Math.max(0,j-1)]!, next=path[Math.min(path.length-1,j+1)]!;
        for(let i=0;i<sides;i++) {
          const a=2*PI*i/sides, x=cos(a), up=sin(a);
          const slope=((next[2]-prev[2])*x*x+(next[1]-prev[1]+(next[3]-prev[3])*up)*up*w/h)/(next[0]-prev[0]);
          const normal=new Vector3(x,up*w/h,-slope).normalize();
          const shade=soft?(.92+.12*up):(.64+.46*up+.16*x*x);
          const k=this.vertex([x*w*.001,(y+h*up)*.001,z*.001],[normal.x,normal.y,normal.z],tint(ink,shade));
          if(j) {
            const m=i===sides-1?k-sides+1:k+1;
            this.cell(k-sides,m-sides,m,k);
          }
        }
      }
    };
    arc([[102,188,9.2,5.4],[113,187.3,7.4,5.4],[123,185.6,5.75,4.5],
      [131,183.6,3.65,3.86],[135,180.8,2.32,2.63],[137.3,177.6,.3,.4]],8,[.062,.058,.071]);
    arc([[101,181.6,8.22,3.9],[113,179.68,6.5,3.3],[124,179.66,4.9,2.2],
      [133,178.6,.82,.49]],6,[.048,.042,.047]);
    this.down=.26;
    arc([[104,191,7.1,4.98],[113,191.3,7.3,5.53],[119,190.3,5.7,3.62],
      [124,188.4,3.17,.52]],10,[.54,.53,.48],true);
    this.down=0;
    for(const e of [-1,1]) {
      const k=this.vertex([e*.00739,.1913,.112],[e,0,.18],bill);
      this.vertex([e*.00727,.1929,.114],[e,0,.18],bill);
      this.vertex([e*.00626,.1914,.118],[e,0,.18],bill);
      this.vertex([e*.00653,.1908,.117],[e,0,.18],bill);
      this.cell(k,k+1,k+2,k+3,e<0);
    }
  }

  /** Polar strips from the cheek to the pupil. Closing the lids stretches
   * the skin around the eye and narrows the iris to a hairline. */
  private orbit(side:number, sides:number):void {
    const path: readonly [number,number,number,Colour][] = [
      // radius, distance from midline and lid travel, in millimetres
      [8.3,26.8,0,[.053,.058,.064]],
      [6.0,28.93,0,[.082,.08,.082]],
      [5.12,29.61,.21,[.26,.22,.176]],
      [4.38,29.92,1,[.022,.011,.008]],
      [3.78,30.21,1,[.46,.046,.006]],
      [2.28,30.86,1,[.69,.181,.014]],
      [1.92,31,1,[.002,.001,.003]],
    ];
    const centre:P=[side*.03133,.1957,.088];
    const vertex=(y:number,z:number,x:number,travel:number,c:Colour,shine:number)=>{
      const target=travel*(.52-.07*z-y*.986);
      const p:P=[side*(x-.226*z)*.001,.1957+y*.001,.088+z*.001];
      const closed:P=[side*((x+(31.3-x)*travel)-.226*z)*.001,p[1]+.001*target,p[2]];
      const norm=new Vector3(side,y*.11,.226+z*.11).normalize();
      const i=this.vertex(p,[norm.x,norm.y,norm.z],c,closed);
      this.surface[i*4+3]=-shine;
      return i;
    };
    for(let r=0;r<path.length;r++) {
      const [radius,x,travel,c]=path[r]!;
      for(let j=0;j<sides;j++){
        const a=2*PI*j/sides, o=cos(a), u=sin(a);
        const scale=r<3 ? 1+.046*sin(7*a) : 1;
        const light=r===4||r===5 ? .87-.17*u+.32*cos(5*a+.47*r) : .91+.08*cos(6*a-r);
        const k=vertex(radius*u*scale,radius*o*1.05*scale,x,travel,tint(c,light),r<4?0:1);
        if(r>0) {
          const j1=j===sides-1?k+1-sides:k+1;
          this.cell(k-sides,j1-sides,j1,k,side>0);
        }
      }
    }
    const end=this.vertex(centre,[side,.04,.226],[.003,.003,.005],[side*.03133,.19622,.088]);
    this.surface[end*4+3]=-1;
    for(let k=0;k<sides;k++) {
      const first=end-sides+k, next=k===sides-1?end-sides:first+1;
      if(side<0) this.index.push(first,next,end);
      else this.index.push(next,first,end);
    }
    // The pale slit of sky seen in the dome of the cornea.
    const rim:readonly [number,number,number][]=[
      [1.4,-.03,31.35],[2.22,.17,31.24],[2.02,1.24,31.23],[1.45,1.83,31.25],[1.15,.59,31.42],
    ];
    const first=this.pos.length/3;
    for(const [y,z,x] of rim) vertex(y,z,x,1,[.49,.52,.61],1);
    for(let i=1;i<4;i++) this.index.push(first,first+i,first+i+1);
  }

  constructor(variant: number, ring: boolean) {
    const red=variant===3, chalk=variant===6, charcoal=variant===5;
    const bar=red?[.21,.069,.031] as const:chalk?[.55,.57,.59] as const:dark;
    const base=ring?pale:red?[.50,.26,.135] as const:chalk?white:charcoal?slate:ash;
    this.part('body',()=>{
      this.down=1;
      this.mantle(chalk?white:red?[.17,.094,.085]:charcoal?[.04,.049,.061]:[.105,.118,.14],
        ring?[.107,.122,.138]:[.058,.072,.089],chalk);
      for (const e of [-1,1]) this.ellipsoid([e*.018,.059,0],[.014,.022,.016],slate,8,4);
    });
    this.part('head',()=>{
      this.down=0;
      this.beak();
    });
    this.part('eye',()=>{
      this.orbit(-1,ring ? 15 : 12);
      this.orbit(1,ring ? 15 : 12);
    });
    this.part('feet',()=>{
      for(const e of [-1,1]) {
        const x=e*.016;
        this.quill([x,.077,0],[x,.029,-.01],.008,.003,blush);
        this.quill([x,.029,-.01],[x,.004,.005],.0035,.003,blush);
        if (ring) {
          // The hock and the pads fill the gaps between curved digits
          // even in a close view of the number.
          this.ellipsoid([x,.029,-.010],[.0041,.0046,.0043],blush,6,3);
          this.quill([x,.004,.002],[x,.004,.008],.003,.004,blush,5);
        }
        if(e>0&&ring) this.band(x);
        for(const t of [-1,0,1]) {
          const reach = .034-.010*Math.abs(t);
          if (ring) {
            const knuckle:P=[x+t*.007,.004,reach*.68];
            const pad:P=[x+t*.012,-.003,reach];
            this.quill([x,.004,.005],[knuckle[0],.004,knuckle[2]+.0018],.0026,.0021,blush,4);
            this.quill(knuckle,pad,.0021,.0017,tint(blush,.86),4);
            this.quill(pad,[x+t*.014,-.006,reach+.004],.0018,.0012,bill,4);
            this.quill([x+t*.014,-.006,reach+.004],[x+t*.014,-.012,reach+.004],.0012,.0003,bill,4);
          } else {
            this.quill([x,.004,.005],[x+t*.012,-.004,reach],.0024,.0014,blush,4);
            this.quill([x+t*.012,-.004,reach],[x+t*.014,-.012,reach+.004],.0015,.0004,bill,3);
          }
        }
        this.quill([x,.005,.005],[x,-.006,-.024],.0025,.0008,blush,4);
      }
    });
    this.down=.53;
    this.part('tail',()=>{
      for(let i=0;i<11;i++) {
        const side = (i-5)*.2;
        for(let j=0;j<4;j++) for(let edge=0;edge<2;edge++) {
          const t=[0,.58,.68,1][j]!, s=side+(edge-.5)*.25;
          const pos:P=[s*(.022+.013*t),.095-.020*t-.004*s*s,-.061-t*(.132-.019*s*s)];
          const flight:P=[s*(.023+.080*t),.094-.037*t-.008*s*s,pos[2]];
          const k=this.vertex(pos,[0,1,0],j>=2?bar:tint(base,(.41+.11*edge)),flight);
          if(j&&edge) this.cell(k-3,k-2,k,k-1);
        }
      }
    });
    this.down=.80;
    for(const e of [-1,1]) this.part(e<0?'left':'right',()=>this.wing(e,base,bar,variant===4 || variant===8));
  }
}
