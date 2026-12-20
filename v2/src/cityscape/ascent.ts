// Fixed enamel signs and lamps on the walk from the Covered Road up to
// the platform. The lights read the actual step boxes, including which
// side is the outer riser. Their mounts never extend the collision edge.
import { Geo, S, V3, xform, NY, NZ } from '../look/geo';
import type { Look } from '../look';
import type { KitChunk } from '../look/kit';
import type { PlaceInput, PlacePart } from '../look/place';

const PI = Math.PI, BOTH = [-1, 1], BOTTOM = NY | NZ;
const GREEN = 0x20554e, EMPTY = 0x1c2426, OXIDE = 0xa23020;
const BRASS = 0xbc8d4f, CREAM = 0xefe5c2, IRON = 0x333937, STEEL = 0x768080;

type Flight = readonly [id:string, axis:'x'|'z', low:number, high:number, centre:number, width:number];
export const ASCENTS: Record<'square'|'station', Flight[]> = {
  // The interval runs from bottom to top even on the stair under the square.
  square: [
    ['s14','x',-66,-46,-18,4], ['s1','x',-20,-10,-40,4],
    ['s10','x',-33,-48,-8,4], ['s27','z',-42,-39,3,4],
    ['s21','x',-92,-105,-51,4], ['s23','x',-105,-92,-44,4],
  ],
  station: [
    ['T1','z',19,30,13,10], ['T3','z',32,20,53,6],
    ['t20','x',22,34,27.5,3], ['t9','z',1,14,20,4], ['t6','z',14,24,62,4],
  ],
};

export function stairLights(g: Geo, parts: readonly PlacePart[], flight: Flight, phone: boolean): number {
  const [id, axis, low, high, centre, width] = flight, d = Math.sign(high-low), across = axis==='x'?'z':'x';
  const steps = parts.filter(p=> p.soft && !p.ghost && !p.drum && !p.rot && p.shade==='floor' &&
    (p[axis]-low)*d>0 && (p[axis]-high)*d<0 && Math.abs(p[across]-centre)<.001 &&
    Math.abs(p[across==='x'?'hx':'hz']*2-width)<.001 && Math.abs(p.hy-.225)<.001)
    .sort((a,b)=>a.y-b.y);
  const yaw = axis==='x' ? -PI/2*d : d===1 ? PI : 0;
  const inset = Math.min(.814,width*.137);
  for(const [i,p] of steps.entries()) {
    const lit = i===0 || i===steps.length-1 || i%4===2;
    const top = p.y+p.hy, edge = p[axis] - d*(axis==='x'?p.hx:p.hz);
    g.at(axis==='x'?edge:p.x,top,axis==='z'?edge:p.z,yaw);
    // Down the outer two margins, a worn brass nosing with an inset
    // lamp. Keep the central line of the steps and the painted starts.
    for(const a of BOTH) {
      const x = a*(width/2-inset*.5-.11);
      g.surf(S.bareMetal).hex(i%2 ? STEEL : BRASS).box(inset,.071,.072,x,-.03,-.023,BOTTOM);
      if(lit) {
        g.hex(EMPTY).box(inset+.117,.121,.039,x,-.108,-.004,BOTTOM);
        g.surf(S.emissive).color(2.872,1.459,.332).box(inset*.876,.061,.024,x,-.096,.017,BOTTOM);
        g.box(inset*.862,.025,.041,x,-.002,-.035,BOTTOM);
      } else if(!phone) {
        for(const k of BOTH)g.hex(EMPTY).rectZ(x+k*inset*.391-.012,-.042,x+k*inset*.391+.012,-.018,.015);
      }
    }
    if(id==='T1') {
      // The broad public flight has a centre strip too, on the same
      // rise. No extra bannister through the middle of the walk.
      for(const a of BOTH) {
        g.surf(S.bareMetal).hex(BRASS).box(.308,.059,.061,.143*a,-.046,-.018,BOTTOM);
        if(lit) g.surf(S.emissive).color(1.416,.683,.161).box(.268,.036,.019,.143*a,-.046,.011,BOTTOM);
      }
    }
    g.pop();
  }
  return steps.length;
}

// Local +Z faces the walker. A diagonal upstroke indicates a climb.
function arrow(g: Geo, x: number, y: number, z: number, angle: number, span: number) {
  g.at(x,y,z,0,0,angle);
  g.surf(S.emissive).color(2.613,1.268,.294).box(span*.814,span*.147,.033,-.068*span,0,0,BOTTOM);
  for(const a of BOTH)g.at(.366*span,0,0,0,0,a*.772)
    .box(.46*span,.144*span,.039,-.138*span,0,0,BOTTOM).pop();
  g.pop();
}

function board(g: Geo, look: Look, chunk: KitChunk, id: string, x: number, y: number, z: number,
  yaw: number, w: number, h: number, turn: number, left: boolean) {
  g.at(x,y,z,yaw);
  g.hex(EMPTY).surf(S.paintedMetal).box(w+.223,h+.238,.212,0,0,-.098);
  g.hex(GREEN).box(w,h,.069,0,0,.035);
  for (const d of BOTH) {
    g.hex(BRASS).surf(S.bareMetal).box(w+.169,.054,.149,0,d*(h*.5+.024),.017);
    g.box(.067,h+.112,.116,d*(w*.5+.023),0,.016);
  }
  const dir=left?-1:1, dx=-dir*h*.5;
  const size=Math.min((w-h-.223)/look.atlas.rect(id).aspect,h-.091);
  look.sign(chunk,id,xform(x+dx*Math.cos(yaw)+.106*Math.sin(yaw),y,z-dx*Math.sin(yaw)+.106*Math.cos(yaw),yaw),
    size,{depth:.043,gain:.269,lamp:false});
  arrow(g,dir*(w*.5-h*.52),0,.104,turn,h*.843);
  g.pop();
}

function foot(g: Geo, look: Look) {
  // Seen through the door from the Covered Road. Show the turn and the
  // train pictogram on the return wall, clear of the stair.
  g.at(-68,250,-16.02,PI);
  g.hex(GREEN).surf(S.paintedMetal).box(3.711,.866,.056,0,.431,.027,NZ);
  for(let j=-6;j<=6;j++) g.hex(IRON).box(.028,.827,.041,j*.269,.424,.051,BOTTOM);
  g.hex(IRON).box(3.554,1.511,.108,0,2.026,.066,NZ);
  g.hex(GREEN).box(3.467,1.419,.042,0,2.026,.122,NZ);
  for (const d of BOTH) {
    g.hex(BRASS).surf(S.bareMetal).box(3.467,.049,.062,0,2.026+d*.682,.132,BOTTOM);
    g.box(.053,1.397,.053,d*1.723,2.026,.136,NZ);
    g.hex(OXIDE).post(.102,3.616,.148,d*1.856,0,.073,NZ);
  }
  // Head lamps, two cab windows and the pantograph.
  g.at(.746,2.005,.151);
  g.hex(CREAM).surf(S.paintedMetal).box(1.128,.741,.026);
  g.hex(IRON).box(1.012,.326,.027,0,.096,.014,NZ);
  g.hex(CREAM).box(.055,.372,.021,0,.121,.037,NZ);
  for(const d of BOTH) {
    g.hex(BRASS).surf(S.bareMetal).at(.149*d,.461,0,0,0,d*.487).box(.333,.05,.047).pop();
    g.at(.356*d,-.437,0,0,0,d*.468).box(.063,.259,.044).pop();
    g.surf(S.emissive).color(3.452,1.661,.377).cyl(.072,.072,.034,7,.381*d,-.215,.012,'z');
  }
  g.pop();
  arrow(g,-.736,2.008,.172,PI*.827,1.424);
  g.hex(IRON).surf(S.bareMetal).box(3.813,.132,.426,0,2.912,.196,NZ);
  g.surf(S.emissive).color(2.455,1.415,.594).box(3.028,.046,.073,0,2.829,.331,BOTTOM);
  g.pop();
  look.lamp({x:-68,y:252.47,z:-16.556,r:1,g:.678,b:.309,power:8,radius:5.622});
}

// Behind the hook indicator sits a bronze wheel on a forked yoke. The
// open centre leaves the targeting diamond free to change colour.
function gallery(g: Geo, at: readonly [number,number,number], phone: boolean) {
  g.at(...at);
  g.hex(EMPTY).surf(S.paintedMetal).box(.936,.432,.236,0,-.995,-.13);
  g.hex(OXIDE).box(1.022,.129,.261,0,-1.161,-.116);
  for (const d of BOTH) {
    g.hex(BRASS).surf(S.bareMetal).tube([V3(d*.372,-1.041,-.096),
      V3(d*.315,-.411,.006),V3(d*.238,-.278,.011)],.064,5);
    g.hex(EMPTY).cyl(.099,.099,.196,7,d*.344,-.864,-.078,'z');
    g.hex(CREAM).cyl(.047,.047,.065,6,d*.344,-.864,.104,'z');
  }
  const n = phone ? 14 : 20;
  for (const [r,d,z] of [[.389,.093,-.04],[.362,.047,.054]]) {
    if(z<0)g.hex(0x6b4931).surf(S.bareMetal);
    else g.surf(S.emissive).color(.386,3.81,2.103);
    g.tube(Array.from({length:n+1},(_,i)=>V3(Math.sin(2*PI*i/n)*r,Math.cos(2*PI*i/n)*r,z)),d,5);
  }
  g.surf(S.emissive).color(.447,2.927,1.507);
  for(const d of BOTH)g.box(.198,.043,.084,d*.144,-1.082,.016,BOTTOM);
  g.pop();
}

function rim(g: Geo, look: Look, chunk: KitChunk) {
  // The landing ends on an open edge. Keep both feet on the line of
  // the guard rail. The sign is visible long before the down stair.
  const x=-50.081, y=253.063, z=-9.783;
  for (const dx of [-1.811,1.811]) {
    const u=x+dx;
    g.hex(GREEN).surf(S.paintedMetal).post(.164,3.873,.178,u,249.831,z);
    for(const v of [250.064,251.174,252.672,253.591])
      g.hex(BRASS).surf(S.bareMetal).box(.227,.127,.233,u,v,z);
    g.hex(IRON).box(.312,.281,.352,u,249.897,z);
  }
  g.hex(OXIDE).surf(S.paintedMetal).box(4.106,.121,.566,x,253.745,z-.081);
  g.hex(IRON).tube([V3(x-1.811,253.817,z),V3(x-1.811,254.138,z),
    V3(x-1.576,254.241,z),V3(x+1.576,254.241,z),V3(x+1.811,254.138,z),V3(x+1.811,253.817,z)],.058,6);
  board(g,look,chunk,'the-rim',x,y,z-.14,PI,3.321,1.053,-PI*.761,true);
  look.lamp({x,y:y+.122,z:z-.634,r:1,g:.518,b:.243,power:11,radius:5.31});
}

function station(g: Geo, look: Look, chunk: KitChunk) {
  // A cantilever on the upper end of the Train Street shops, before
  // the ramp. The open half frames the clock on the concourse.
  g.at(17.981,250,18.532);
  g.hex(IRON).surf(S.bareMetal).box(.212,2.638,.427,.019,4.531,0);
  g.hex(GREEN).surf(S.paintedMetal).box(6.539,.259,.33,-3.1195,5.037,0);
  g.hex(BRASS).surf(S.bareMetal).box(6.587,.056,.368,-3.1215,4.906,0);
  for(const d of BOTH) {
    g.hex(IRON).tube([V3(.012,5.713,.151*d),V3(-6.016,5.119,.151*d)],.064,4);
    g.hex(IRON).box(.121,.361,.173,-3.703+d*1.966,4.756,0);
  }
  g.pop();
  board(g,look,chunk,'station',14.279,254.174,18.398,PI,4.911,1.263,PI/2,false);
  look.lamp({x:14.572,y:254.476,z:17.857,r:1,g:.673,b:.379,power:12,radius:6});
  // The west stair faces west. The entrance over the broad flight is
  // paired with a projecting blade seen while looking along the hall.
  const boards = [
    ['trains',22.242,258.376,27.491,-PI/2,2.644,.909,PI/2,false],
    ['trains',52.475,258.711,33.782,0,4.312,.927,PI/2,true],
    ['trains',49.205,258.385,35.694,-PI/2,3.313,.954,PI*.806,true],
    ['car-shed',17.816,253.187,12.737,-PI/2,2.637,.867,-PI*.763,true],
  ] as const;
  for(const [id,x,y,z,yaw,w,h,angle,left] of boards) {
    board(g,look,chunk,id,x,y,z,yaw,w,h,angle,left);
    // The projecting blade is also read on the way back from Tower Yard.
    // Both directions of travel turn up the same stair at its north end.
    if (id === 'trains' && z === 35.694)
      board(g,look,chunk,id,x+.227,y,z,PI/2,w,h,PI-angle,!left);
    g.at(x,y,z,yaw);
    g.hex(IRON).surf(S.bareMetal).box(w+.395,.146,.251,0,h*.5+.189,-.134);
    for(const d of BOTH)g.hex(BRASS).box(.09,.19,.168,d*w*.393,h*.5+.074,-.116);
    g.color(2.536,1.511,.634).surf(S.emissive).box(w*.748,.037,.082,0,-h*.5-.127,-.056);
    g.pop();
    look.lamp({x,y:y-.707,z,r:1,g:.781,b:.425,power:9,radius:5.162});
  }
  // Cantilever brackets over the real openings. No posts in the
  // landings, even where the wall immediately turns down the stair.
  for(const [x,y,z,tip] of [[22.367,258.998,26.062,28.614],[49.341,259.05,34.072,37.106],
    [17.947,253.814,14.046,11.542]]) {
    g.hex(IRON).surf(S.paintedMetal).box(.361,1.477,.163,x,y-.563,z);
    g.hex(BRASS).surf(S.bareMetal).tube([V3(x,y-1.189,z),V3(x,y-.011,z+(tip-z)*.69)],.061,4);
    for(const d of BOTH) g.hex(STEEL).box(.478,.073,.178,x,y-.511+d*.472,z);
  }
  g.hex(GREEN).box(.273,1.937,.417,50.023,258.421,33.691);
  g.hex(BRASS).tube([V3(50.031,257.582,33.676),V3(51.32,259.324,33.676)],.081,4);
  g.hex(OXIDE).surf(S.paintedMetal).post(.14,3.889,.142,17.953,249.937,12.192);
  g.hex(BRASS).box(.197,.175,.219,17.953,250.991,12.192);
}

export function ascent(g: Geo, look: Look, chunk: KitChunk, district: 'square'|'station', input: PlaceInput) {
  const phone = look.tier.name==='phone';
  for(const flight of ASCENTS[district])stairLights(g,input.parts,flight,phone);
  if(district==='square') {
    foot(g,look);
    for(const m of input.marks ?? []) if(m.kind==='gallery-eye') gallery(g,m.at,phone);
    rim(g,look,chunk);
  } else station(g,look,chunk);
}
