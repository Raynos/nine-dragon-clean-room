// Stock Dragon Gate fish hatch, with an inset wet deck rather than a blank countertop.
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { DARK, INOX, WORN_INOX, between, least, plain, worn, type RGB } from '../../look/things/make';
import type { Made } from '../../zone/rooms/open/room';
const ink = plain([.024,.027,.022], { wet: .6 });
const pales: readonly RGB[] = [[.44,.53,.55],[.50,.52,.46],[.53,.35,.20]];
const backs: readonly RGB[] = [[.12,.20,.24],[.22,.28,.26],[.31,.15,.10]];

function tri(s: Shape, a: V3, b: V3, c: V3, p: Paint): void {
  const e = [b[0]-a[0], b[1]-a[1], b[2]-a[2]], f = [c[0]-a[0], c[1]-a[1], c[2]-a[2]];
  const x = e[1]! * f[2]! - e[2]! * f[1]!, y = e[2]! * f[0]! - e[0]! * f[2]!, z = e[0]! * f[1]! - e[1]! * f[0]!;
  const l = Math.hypot(x,y,z);
  if (l < 1e-9) throw new Error('degenerate fish refit triangle');
  const n: V3 = [x/l,y/l,z/l];
  s.tri(s.point(a,n,0,0,p), s.point(b,n,1,0,p), s.point(c,n,0,1,p));
}

function fish(s: Shape, l: number, type: number, bright: number): void {
  const width = [0.071,.095,.061][type]! * (l/.34);
  const dark = backs[type]!, light = pales[type]!;
  const shade = (mix: number): Paint => plain([
    bright*(dark[0]+(light[0]-dark[0])*mix),
    bright*(dark[1]+(light[1]-dark[1])*mix),
    bright*(dark[2]+(light[2]-dark[2])*mix),
  ], { wet: .86, metal: .16 });
  // Cross-sections run from snout (+Z) to the tail wrist.
  const N=6;
  const ring = [[.5,.24,.24],[.36,.72,.59],[.14,1,1],[-.20,.74,.72],[-.41,.25,.31]].map(([z,rad,thick]) =>
    Array.from({length:N},(_,j): V3 => {
      const a=j*2*Math.PI/N;
      return [Math.cos(a)*rad!*width/2, .027 + Math.sin(a)*thick!*width*.42, z!*l];
    }));
  for(let i=0;i<ring.length-1;i++) for(let j=0;j<N;j++) {
    const k=(j+1)%N, p=shade([.32,.08,.31,.8,.92,.79][j]!);
    s.quad(ring[i]![k]!,ring[i]![j]!,ring[i+1]![j]!,ring[i+1]![k]!,p);
  }
  for(let j=0;j<N;j++){
    const k=(j+1)%N;
    tri(s,[0,.026,l*.516],ring[0]![j]!,ring[0]![k]!,shade(.48));
    tri(s,[0,.026,-l*.46],ring[4]![k]!,ring[4]![j]!,shade(.22));
  }
  const base: V3 = [0,.029,-l*.41], a: V3 = [-width*.55,.038,-l*.64], b: V3 = [0,.030,-l*.55], d: V3 = [width*.55,.022,-l*.65];
  for(const [u,v] of [[a,b],[b,d]] as const){tri(s,base,u,v,shade(.27));tri(s,base,v,u,shade(.42));}
  // Dark fin, eye glints. The slightly flattened cross-section is a fish lying on ice.
  const fin: V3 = [0,.054,-l*.05], fin2: V3 = [0,.045,-l*.28], tip: V3 = [-width*.30,.071,-l*.15];
  tri(s,fin,tip,fin2,shade(.12));tri(s,fin,fin2,tip,shade(.21));
  s.box([-width*.21,.044,l*.337],[-width*.10,.047,l*.36],ink,{skip:'y'});
  s.box([width*.10,.044,l*.337],[width*.21,.047,l*.36],ink,{skip:'y'});
}


const grout = plain([.16,.224,.204], { wet: .23 });
const tiles = [[.19,.34,.31],[.24,.40,.36],[.29,.44,.40],[.34,.48,.42],[.26,.37,.34]] as const;
const ice = [[.57,.70,.73],[.44,.58,.65],[.67,.74,.75]] as const;
const board = plain([.53,.40,.22], { wet: .12 });
export function dressFishCounter(made: Made): Made {
  if (made.line.id !== 'black-eyes beside 1' || made.line.kind !== 'fish') return made;
  return { ...made, pieces: made.pieces.map((slot) => {
    if (slot.it.name !== 'serving counter') return slot;
    return { ...slot, it: { ...slot.it, draw(s, r, [wide]) {
      const w = wide/2, compact = least(s) > 0;
      s.box([-w,0,-.257],[w,.13,.213],DARK);
      s.box([-w,.13,-.255],[w,.858,.210],grout);
      // Keep the big teal/black bands in phone geometry. Close-detail tiles are independent.
      for(let col=0;col<(compact?7:14);col++) for(let row=0;row<(compact?2:4);row++){
        const cols=compact?7:14,rows=compact?2:4, x0=-w+.018+(wide-.036)*col/cols,x1=x0+(wide-.036)/cols;
        const y0=.142+.705*row/rows,y1=y0+.705/rows;
        s.box([x0+.004,y0+.004,.207],[x1-.004,y1-.004,.219],plain(tiles[(row*2+col*3+(r()<.24?1:0))%tiles.length]!,{wet:.54}),{skip:'z'});
      }
      s.box([-w,.85,-.275],[w,.898,.275],WORN_INOX);
      s.box([-w,.894,-.245],[w,.93,.242],INOX);
      for(const [a,b] of [[-.588,-.018],[.018,.55]] as const){
        const z0=-.211,z1=.158;
        s.box([a,.928,z0],[b,.949,z1],plain(ice[a<0?0:1],{wet:.86}));
        const lip=compact?.031:.016;
        for(const z of [z0-lip,z1]) worn(s,[a-lip,.928,z],[b+lip,.974,z+lip],WORN_INOX,INOX,compact?0:.003);
        for(const x of [a-lip,b]) s.box([x,.928,z0],[x+lip,.974,z1],WORN_INOX);
        const n=compact?3:5;
        for(let i=0;i<n;i++){
          const x=a+(b-a)*(i+.5)/n;
          const yaw=(i%2 ? -1:1)*between(r,6,16);
          s.at([x,.947,-.017+(i%2?.013:-.013)],yaw,()=>fish(s,between(r,.22,.266),a<0?i%2:2,between(r,.86,1.08)));
        }
        if(!compact) for(let j=0;j<11;j++){
          const x=between(r,a+.025,b-.025),z=j%2?between(r,.109,.140):between(r,-.194,-.174),d=between(r,.009,.018);
          s.box([x-d,.95,z-d],[x+d,.964,z+d],plain(ice[j%3]!,{wet:.93}),{bevel:.003});
        }
      }
      s.box([.588,.93,-.198],[Math.min(w-.034,.853),.960,.152],board,{bevel:compact?0:.008});
      s.box([.6,.96,-.16],[Math.min(w-.044,.806),.982,.046],plain([.38,.48,.51],{wet:.4}));
      if(!compact) for(let n=0;n<6;n++){
        const z=-.142+.028*n;
        s.box([.616,.982,z],[Math.min(w-.055,.789),.984,z+.007],DARK,{skip:'z'});
      }
    } } };
  }) };
}
