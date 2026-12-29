// Roof gardens travel in the existing Things batches. The base is still
// the original solid. Only replace its picture, and relinquish the entire
// picture with the base when a district builds its own garden over it.
import { WEATHER } from '../look/light/storm';
import { Shape, type Paint, type V3 } from '../look/parts/shape';
import { dice } from '../look/stand/street';
import { BRASS, PALE, PLANK, WOOD, dye, p, plain, type Dice, type RGB } from '../look/things/make';
import type { Part } from '../zone/city/painted';
import { Cloth } from './cloth';
import type { Form, Level } from './forms';
import { Nursery } from './nursery';

const CLAY = p('tile-brown', [1.87,.86,.61], { wet:.72, grime:.6 });
const JADE = p('tile-mosaic', [.447,1.071,1.03], { wet:.72, grime:.53 });
const GLAZE = p('tile-white', [.975,.88,.63], { wet:.83, grime:.36 });
const SOIL = p('rock-dark', [1.9,1.08,.72], { wet:.76, grime:.711 });
const MOSS = p('plaster-mossy', [.314,.531,.187], { wet:.82, grime:.9 });
const MAT = p('wood-planks', [1.77,1.68,1.121], { wet:.5, grime:.43 });
const SLATE = p('concrete-dark', [.662,.857,.912], { wet:.92, grime:.9 });
const BARK = p('wood-dark', [1.147,1.13,.908], { wet:.7, grime:.8 });
const CORD = plain([.73,.122,.032], { wet:.64 });
const LEAD = plain([.075,.152,.146], { metal:.63, wet:.92 });

// The original address survives removal of another district's boxes. Of
// the 55 small squares only these sixteen have a through post of their own.
// Do not turn a neighbouring stake in an overlapping tray into a new tree.
const STAKES = new Set([
  116068, 116069, 116076, 116078, 116079, 116080, 116082, 116085,
  116096, 116109, 116138, 116149, 116174, 116178, 116191, 116203,
]);

// On two terraces the squares run into one another. Four courses 5 mm
// apart keep the soil, sills and footboards from fighting in the sunlight.
// The largest change to the walking plane remains below a finger's width.
const COURSE = new Map([
  ...[116080,116081,116083,116096,116102,116105,116109,116202,116204,116224,116225,116228,116230,116232,116235]
    .map(no => [no, 1] as const),
  [116103, 2], [116227, 2], [116104, 3],
]);

type Kind = 'trough' | 'box' | 'tree' | 'row' | 'lawn';
interface Bed {
  kind: Kind; long: number; wide: number; height: number; step: number;
  post?: readonly [number, number]; seed: number; direction: number;
}

export function survey(part: Pick<Part, 'no'|'l'|'w'|'h'|'yaw'>): Bed {
  const { no, l, w, h, yaw } = part;
  const kind: Kind = l < 2 ? 'trough' : w > 10 ? 'lawn' : l > 10 ? 'row'
    : STAKES.has(no) ? 'tree' : 'box';
  const post: Bed['post'] = kind === 'tree' ? [0,0]
    : kind === 'row' && l >= 18 ? [l*.4-2, -.5] : undefined;
  return { kind, long:l, wide:w, height:h, step:COURSE.get(no) ?? 0,
    post, seed:no, direction:WEATHER.dry.from+yaw };
}

/** Old terracotta, then a pale replacement, then the exposed top of the
 * broken tile. The sides of the same vessel are visible from a grapple. */
function course(frame: Shape, length: number, z: number, top: number, size: number,
  tiles: Paint, r: Dice): void {
  const half = length/2, y = top-.082;
  frame.box([-half,y-.027,z-size+.006],[half,top-.025,z-.004],SLATE);
  const n = Math.ceil(length / (length > 7 ? 1.27 : .54));
  const repair = Math.floor(n*r());
  for (let i=0; i<n; i++) {
    const a = length*i/n-half+.004, b = length*(i+1)/n-half-.004;
    const chip = i === repair, finish = chip ? GLAZE : dye(tiles,.8+.39*r());
    frame.box([a,y,z-size],[b-(chip ? .041:0),top,z],finish,{skip:'y'});
    if (chip) {
      frame.box([b-.042,y,z-size],[b,top-.014,z-.011],CLAY);
      frame.box([a+.055,top,z-size+.019],[a+.081,top+.005,z-.012],LEAD);
    }
  }
}

function basin(frame: Shape, b: Bed, top: number, r: Dice): void {
  const x = b.long/2, z = b.wide/2, bottom = top-b.height;
  const tile = b.kind === 'trough' ? CLAY : JADE;
  const rim = b.kind === 'trough' ? .106 : b.long>8 ? .211 : .158;
  frame.box([-x,bottom,-z],[x,top-.017,z],tile,{top:SOIL});
  for (const sign of [-1,1]) {
    frame.at([0,0,0],sign>0 ? 0 : 180,()=>course(frame,b.long,z,top,rim,tile,r));
    frame.at([0,0,0],90*sign,()=>course(frame,b.wide-rim*2,x,top,rim,tile,r));
    // A bedded foot, a rain stain at the toe and the bottom courses.
    frame.at([0,0,0],sign>0 ? 0 : 180,()=>{
      frame.box([-x,bottom+.017,z-.016],[x,bottom+.061,z+.009],MOSS,{skip:'z'});
      frame.box([-x+.09,bottom-.034,z-.17],[x-.09,bottom+.008,z-.092],SLATE,{skip:'Y'});
    });
  }
}

function plank(frame: Shape, x: number, z: number, width: number, length: number,
  top: number, paint: Paint): void {
  const u = width/2, v = length/2;
  frame.box([x-u,top-.023,z-v],[x+u,top,z+v],paint,{skip:'y'});
  if (width > .62) for (const sign of [-1,1]) {
    const q = x+sign*(u-.088);
    frame.box([q-.013,top-.003,z-.012],[q+.013,top+.004,z+.012],BRASS);
  }
}

// A shoe's width between the soil and a working row. Keep the city inside
// the planting at large scales with service lanes wide enough for a pair.
function walk(frame: Shape, b: Bed, top: number, r: Dice): void {
  const x = b.long/2, z = b.wide/2;
  if (b.kind === 'trough') {
    plank(frame,0,0,.356,b.wide-.25,top+.002,PLANK);
    return;
  }
  const depth = b.kind === 'lawn' ? 2.15 : b.kind === 'row' ? 1.48 : .85;
  const middle = b.kind === 'row' ? 1 : b.kind === 'tree' ? .966 : 0;
  const n = Math.ceil((b.long-.44)/(b.long>8 ? 1.03 : .502));
  const step = (b.long-.44)/n;
  for (let i=0;i<n;i++) {
    const off = .22-x+step*(i+.5);
    plank(frame,off,middle,step-.013,depth,top+.002,r()<.19?PALE:PLANK);
  }
  if (b.long<8) return;
  // An open turn to the houses. Seams finish short of the boards above.
  for (const side of [-1,1]) {
    const lo = side<0 ? .22-z : middle+depth/2+.011, hi = side<0 ? middle-depth/2-.011 : z-.22;
    plank(frame,-.735,(lo+hi)/2,1.4,hi-lo,top+.001,PALE);
  }
}

// Walk back down the lip. The spout and spill share one actual hole in
// the grate. From the side the root and the bent return meet the same tile.
function drain(s: Shape, nursery: Nursery, b: Bed, top: number): void {
  const x = b.long*.286, lip = b.wide/2;
  const y = top-.151, depth = b.height+.18;
  s.box([x-.187,y-.071,lip-.008],[x+.182,y+.076,lip+.022],LEAD);
  s.box([x-.145,y-.044,lip+.02],[x+.14,y+.04,lip+.03],SOIL);
  for (let i=-3; i<=3; i++) {
    const u = x+i*.042;
    s.box([u-.009,y-.054,lip+.026],[u+.009,y+.053,lip+.044],BRASS);
  }
  s.tube([[x,y-.062,lip-.01],[x,y-.062,lip+.084],[x,top-depth,lip+.084],
    [x,top-depth-.057,lip+.133]],.042,LEAD,6);
  s.tube([[x,top-depth+.031,lip+.084],[x,top-depth-.002,lip+.084]],.048,BRASS,7);
  const start = b.long<2 ? -.227 : -.231*b.long;
  s.tube(nursery.hanging(start,top,lip,b.height+.26),.011,BARK,4);
}

function joint(s: Shape, nursery: Nursery, bed: Bed, top: number): void {
  if (!bed.post) return;
  const [x,z] = bed.post;
  const at = (u: number, y: number, v: number): V3 => [x+u,top+y,z+v];
  // The post is already a 36 cm square in the picture and the physics.
  // The collar clears its corners even when the post runs across the grain.
  for (const side of [-1,1]) {
    const u = side*.303;
    s.box(at(u-.051,-.019,-.365),at(u+.051,.107,.365),MAT);
    s.box(at(-.249,-.019,u-.051),at(.249,.115,u+.051),MAT);
    s.tube([at(-.356,.076,u),at(.356,.076,u)],.023,BRASS,6,true);
    s.box(at(u-.048,-.003,-.167),at(u+.049,.119,-.092),CORD);
  }
  for (const side of [-1,1]) {
    const root = at(.168*side,.108,.307);
    const line = nursery.trial(root,.689,bed.direction,side<0);
    s.tube(line,.013,BARK,5);
    if (side<0) {
      s.tube([at(-.205,.094,.301),at(-.205,.9,.301)],.017,BRASS,6,true);
      for (const y of [.286,.614]) s.box(at(-.232,y,.281),at(-.146,y+.039,.329),CORD);
    }
  }
  // Two hoops and the faded nursery label sit on the wood, not on a
  // second, invented trunk. Stay below the top of the shortest post.
  for (const y of [.165,.918]) {
    s.at([x,top+y,z],-((bed.direction-WEATHER.dry.from)*180/Math.PI),()=>{
      s.box([-.195,-.021,-.195],[.195,.021,.195],y>.8?LEAD:BRASS);
      if (y>.8) {
        s.box([-.127,-.171,.185],[.114,.015,.204],GLAZE);
        for (const u of [-.079,-.032,.015]) s.box([u,-.122,.201],[u+.021,-.032,.214],CORD);
      }
    });
  }
}

function plants(s: Shape, nursery: Nursery, b: Bed, top: number): void {
  const trough = b.kind === 'trough', rows = b.kind === 'row'||b.kind === 'lawn';
  const count = rows ? Math.floor(b.long*.82) : trough ? 5 : 6;
  const step = (rows? b.long-.72 : trough ? b.wide-.28 : b.long-.45)/count;
  // Keep the same patches, colour and missing pot through the middle distance.
  const flower = (i: number) => i%4 === 1;
  const r = dice(b.seed+108);
  const side = (sign: number) => {
    const centre = b.wide/2;
    for (let i=0; i<count; i++) {
      const place = (i+.5-count/2)*step + (.5-r())*.121;
      const x = trough ? sign*.341 : place;
      const z = trough ? place : sign*(centre-(rows ? .735 : .617))+.23*(r()-.5);
      const size = (trough ? .187 : rows ? .449 : .385)*(.82+.31*r());
      if (rows && x > -1.86 && x < .41) continue;
      const index = i+(sign>0 ? count : 0);
      if (i===1 && sign<0 && !trough) {
        // One broken crock and its shard against the same patch of dark soil.
        s.tube([[x,top-.015,z],[x,top+.092,z]],.146,CLAY,7,true);
        s.tube([[x,top+.089,z],[x,top+.101,z]],.117,SOIL,7,true);
        s.at([x+.18,top-.012,z+.09],-32,()=>s.box([0,0,0],[.068,.038,.084],CLAY));
        continue;
      }
      nursery.bunch([x,top-.015,z],size,index,flower(index),b.direction);
      if (rows) {
        const deep = sign>0 ? centre-1.117 : centre-1.5;
        nursery.bunch([x+.13,top-.015,sign*deep],.287,index+97,false,b.direction);
        if (sign<0 && i%2) {
          s.box([x-.022,top-.017,z-.25],[x+.023,top+.31,z-.219],WOOD);
          s.box([x-.106,top+.191,z-.26],[x+.11,top+.281,z-.206],i%4===1?JADE:GLAZE);
        }
      }
    }
  };
  side(-1);
  side(1);
  if (rows) {
    const long = b.long/2-.26, v = -b.wide/2+1.986;
    // Thin rails between the rows keep the earth in. Leave the entire
    // cross path free for a runner coming out of a side door.
    for (const [a,d] of [[-long,-1.504],[.035,long]]) {
      s.box([a,top-.02,v-.018],[d,top+.044,v+.025],PLANK);
      s.box([a,top-.02,v-1.48],[d,top+.049,v-1.438],PLANK);
      for (let j=a+.2; j<d; j+=1.568)
        s.box([j-.016,top-.021,v-1.478],[j+.016,top+.031,v-.018],WOOD);
    }
  }
}

function grow(b: Bed): Form {
  const r = dice(b.seed*53+179);
  const frame = new Shape(), nursery = new Nursery(b.seed);
  const top = b.height/2;
  basin(frame,b,top,r);
  walk(frame,b,top,r);
  plants(frame,nursery,b,top);
  joint(frame,nursery,b,top);
  drain(frame,nursery,b,top);
  return { cloth:nursery.leaves, frame };
}


// All distant beds fit in the room left in the existing cloth batch. At that
// scale the identity is the outer well, the pale boards, and three distinct
// planted silhouettes. Folds meet at real vertices, including the underside.
type Profile = 'trough' | 'box' | 'row';
function distant(profile: Profile, middle: boolean, bed: Bed): Form {
  const cloth = new Cloth(), narrow = profile==='trough', row = profile==='row';
  const [l,h,w] = narrow ? [1.1,.4,4] : row ? [19,.3,7] : [4.6,.25,4.4];
  const top = h/2, x = l/2, z = w/2;
  const point = (at: V3, hue: RGB, shade=1) => {
    cloth.lit = { is:'goods', plain:true, hue };
    return cloth.point({ at:[at[0]*bed.long/l,at[1]*bed.height/h,at[2]*bed.wide/w],
      u:at[0],v:at[2],shade,wet:.29 });
  };
  const quad = (a:number,b:number,c:number,d:number) => {
    cloth.tri(a,b,c); cloth.tri(c,d,a);
  };
  const square = (u:number,y:number,v:number,tint:RGB) =>
    [point([-u,y,v],tint),point([u,y,v],tint),point([u,y,-v],tint),point([-u,y,-v],tint)];
  const sides = (lower:number[],upper:number[]) => {
    for (let i=0;i<4;i++) { const j=(i+1)%4; quad(lower[i],lower[j],upper[j],upper[i]); }
  };
  const foot = square(x,-top,z,[.069,.09,.057]);
  quad(foot[3],foot[2],foot[1],foot[0]);
  const rim = square(x,top,z,narrow?[.365,.153,.069]:[.129,.244,.212]);
  sides(foot,rim);
  const inset = narrow ? .103 : .175;
  const lip = square(x-inset,top-.015,z-inset,[.187,.213,.114]);
  sides(rim,lip);
  const soil = square(x-inset,top-.015,z-inset,[.091,.077,.037]);
  quad(soil[0],soil[1],soil[2],soil[3]);
  const lane = (a:number,b:number,c:number,d:number) => {
    const board:RGB = [.26,.15,.079];
    quad(point([a,top,d],board),point([b,top,d],board),point([b,top,c],board),point([a,top,c],board));
  };
  if (narrow) lane(-.18,.18,-z+.14,z-.14);
  else lane(-x+.216,x-.216,row ? .28:-.412,row?1.72 : .412);
  if (row) {
    lane(-1.43,-.035,-z+.21,.266);
    lane(-1.43,-.035,1.734,z-.21);
  }
  const count = row ? (middle?12:5) : middle?5:3;
  for (const side of [-1,1]) for (let i=0; i<count; i++) {
    const d = ((i+.5)/count-.5)*(narrow?w-.215:l-.45);
    if (row && d > -1.56 && d < .3) continue;
    const cx = narrow ? side*.338 : d;
    const cz = narrow ? d : side*(z-(row ? .94 : .595));
    const dx = narrow ? .113 : row ? .77 : .35;
    const dz = narrow ? .32 : row ? .65 : .312;
    const high = (narrow ? .131:row ? .354 : .263)*(.8+.18*((i+side+1)%3));
    const hue:RGB = i%3===0?[.12,.367,.159]:[.232,.412,.095];
    const a = point([cx-dx,top-.013,cz-.18*dz],hue,.51);
    const b = point([cx+dx,top-.013,cz-.48*dz],hue,.46);
    const c = point([cx+.14*dx,top-.012,cz+dz],hue,.73);
    const bud = point([cx-.16*dx,top+high,cz],hue);
    cloth.tri(a,bud,b); cloth.tri(b,bud,c); cloth.tri(c,bud,a);
    if (middle) {
      const d0 = point([cx,top+.019,cz],hue,.6);
      const d1 = point([cx+dx*.95,top+high*.93,cz+dz*.61],hue);
      const d2 = point([cx+dx*.8,top+high*.46,cz-dz*.89],i===1?[.92,.612,.102]:hue);
      cloth.tri(d0,d1,d2);
    }
  }
  return {cloth};
}

export function raisedBed(part: Pick<Part,'no'|'l'|'w'|'h'|'yaw'>) {
  const bed = survey(part);
  const large = bed.long>10, stock = bed.kind==='trough';
  const profile: Profile = large ? 'row' : stock ? 'trough' : 'box';
  const address = 'beds '+profile;
  return {
    address, closeAddress:stock ? address : 'bed '+part.no,
    near:large ? 32 : stock ? 13 : 16, middle:large ? 72 : 45,
    h:bed.height, l:[bed.long], w:[bed.wide], many:[stock ? 4 : 1,1] as const,
    offset:(bed.step-1)*.005,
    form: (_l: number, _w: number, seed: number, level: Level) => {
      if (!level) return grow(stock ? {...bed, seed:seed+7, direction:WEATHER.dry.from} : bed);
      // The renderer normalises the chosen dimensions before instancing.
      // Every member of a profile must agree regardless of first arrival.
      return distant(profile,level===1,bed);
    },
  };
}
