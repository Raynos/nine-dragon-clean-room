// The perimeter builder has already cut these runs down to the wall
// between two doorways. Each tenant gets a shallow bay above the tile
// course. The depth below head height stays inside the concrete kerb.
import { Geo, S, NX, NY, NZ, PX, V3, xform } from '../look/geo';
import type { Look } from '../look';
import type { KitChunk } from '../look/kit';
import { rng, type Rng } from '../look/rng';
import { RAIL } from '../ground/atlas';
import { concourse } from './concourse';
import { depots } from './depots';
import { fitting, laundrette, manifold, pantry, paperGoods, type Fitting } from './wall-fittings';

const STEEL = 0x5c6464, IRON = 0x383933, DARK = 0x181e20, WOOD = 0x734627, PAPER = 0xe8cca3;
const CREAM = 0xd2c195, OXIDE = 0x903d28, JADE = 0x276654, BRASS = 0xb48639;
const TOP = NY | NZ, END = NX | PX | NZ, BOTH = [-1, 1];
const ink = [0x824235, 0x1d635b, 0x375368, 0x653723, 0x2c3b34];
const glazes = [0x365864, 0x537570, 0x362927, 0x27383a, 0x535859];

export function glass(g: Geo, r: Rng, width: number, h: number, phone: boolean, warm: boolean, flush=false) {
  const count = Math.max(2, Math.round(width / .727)), w = width / count;
  // At the rear of high flats no route comes close enough to see the
  // joints behind the glazing bars. Keep the pane edges and projecting sill.
  g.hex(DARK).surf(S.rubber);
  if(flush)g.rectZ(-width*.5-.043,-.065,width*.5+.043,h+.065,.062);
  else g.box(width+.087, h+.13, .06, 0, h/2, .032, NZ);
  const paint = warm ? WOOD : STEEL, light = r.chance(warm?.72:.62);
  for(let i=0;i<count;i++) {
    const x = (i+.5)*w - width/2, k = r.range(.73, 1.12);
    if(light && r.chance(.76)) {
      g.surf(S.emissive);
      if(warm) g.color(1.32*k, .697*k, .221*k);
      else g.color(.319*k, .571*k, .652*k);
    } else g.surf(S.paintedMetal).hex(r.pick(glazes));
    g.rectZ(x-w/2+.015,.046,x+w/2-.015,h-.021,.067);
    if(r.chance(.54)) {
      const len=r.range(.18,.55)*h;
      g.hex(r.pick([0x704e37,0x56727b,0x7f4332,0x715e4d])).surf(S.cloth).rectZ(x-w/2,h-len,x+w/2,h,.072);
      g.hex(IRON).surf(S.timber).rectZ(x-w/2,h-len,x+w/2,h-len+.035,.076);
    }
    if(!phone && r.chance(.45)) {
      // Silhouettes of the bowls and flasks behind the bottom pane.
      const v=r.range(.19,.37);
      g.hex(r.pick(ink)).surf(S.paintedMetal).box(.159,v,.027,x,v/2+.043,.092,NZ);
      g.hex(BRASS).box(.116,.061,.027,x,v+.052,.092,NZ);
    }
    g.hex(paint).surf(warm?S.timber:S.paintedMetal);
    if(flush)g.rectZ(x-w/2-.024,-.038,x-w/2+.024,h+.038,.133);
    else g.box(.048,h+.077,.068,x-w/2,h/2,.099,NZ);
  }
  if(flush)g.rectZ(width/2-.029,-.038,width/2+.029,h+.038,.137);
  else g.hex(paint).box(.057,h+.077,.077,width/2,h/2,.099,NZ);
  for (const y of [0, h*.714, h]) {
    if(flush)g.rectZ(-width/2-.067,y-.0375,width/2+.067,y+.0375,.149);
    else g.box(width+.135,.075,.08,0,y,.109,END);
  }
  g.hex(warm?BRASS:IRON).surf(S.bareMetal).box(width+.189,.067,.148,0,-.068,.086,NZ);
  if(!phone) {
    for(const a of [-.29,.29]) g.box(.067,.113,.095,a*width,-.152,.084,NZ);
    for(let j=0;j<count;j++) g.hex(IRON).rectZ(-width/2+j*w+.08,.059,-width/2+j*w+.099,h-.057,.147);
  }
}

function sleeve(g:Geo,r:Rng,w:number,high:number,paint:number) {
  // Folding loading shutter with a lock bar, two lifting handles and a
  // packing slip on the strap. Paint the ribs across alternate leaves.
  g.hex(DARK).surf(S.rubber).box(w+.037,high,.083,0,high*.5,.051,NZ);
  g.hex(paint).surf(S.corrugated).box(w-.13,high-.11,.045,0,high*.5,.106,NZ);
  for(let y=.264;y<high;y+=.299)g.hex(r.chance(.25)?IRON:paint).surf(S.paintedMetal)
    .box(w-.121,.027,.044,0,y,.127,END);
  for(const side of [-1,1]) {
    g.hex(STEEL).box(.128,high+.044,.142,side*(w*.5-.047),high*.5,.076,NZ);
    g.hex(BRASS).surf(S.bareMetal).box(.178,.04,.058,side*.568,.841,.13,NZ);
  }
  g.hex(IRON).box(w+.28,.36,.36,0,high+.164,.169,NZ);
  g.hex(BRASS).box(w+.333,.059,.385,0,high+.304,.179,NZ);
  g.hex(IRON).box(.141,.556,.078,0,.356,.13,NZ);
  g.hex(BRASS).box(.106,.126,.067,0,.457,.149,NZ);
  g.hex(CREAM).surf(S.paper).at(.799,1.617,.162,0,0,-.062)
    .rectZ(-.143,-.216,.143,.217,0);
  for(let k=0;k<6;k++) g.hex(k===0?OXIDE:IRON).rectZ(-.112,.159-k*.047,k===0?.01:.094,.169-k*.047,.004);
  g.pop();
}

function hood(g:Geo,w:number,y:number,paint:number) {
  g.hex(IRON).surf(S.bareMetal).box(w+.23,.08,.815,0,y,.386,NZ);
  g.hex(paint).surf(S.corrugated).at(0,y+.16,.44,0,.26)
    .box(w+.314,.077,.937).pop();
  g.hex(paint).surf(S.paintedMetal).box(w+.36,.177,.083,0,y-.039,.899,NZ);
  g.hex(CREAM).box(w+.34,.039,.028,0,y-.084,.941,NZ);
  for(const d of [-1,1]) g.hex(IRON).tube([V3(d*w*.412,y-.497,.02),V3(d*w*.412,y,.73)],.044,4);
}

function bus(g: Geo,r:Rng,w: number,h:number,phone:boolean) {
  for(let j=0;j<2;j++) {
    const y=h-.474-j*.194, z=.169+j*.023;
    g.hex(j===0?STEEL:r.pick([OXIDE,BRASS,JADE])).surf(S.paintedMetal)
      .cyl(.079,.079,w-.26,phone?5:8,.13-w/2,y,z,'x');
    for(const s of [-1,1]) g.hex(IRON).surf(S.bareMetal)
      .cyl(.122,.123,.127,6,s*(w*.5-.18)-.063,y,z,'x');
  }
  const n=Math.max(1,Math.round(w/2.4));
  for(let j=0;j<n;j++) {
    const x=(j+.5)*w/n-w*.5;
    g.hex(IRON).box(.091,.49,.298,x,h-.511,.149,NZ);
    g.hex(BRASS).box(.137,.071,.087,x,h-.353,.307,NZ);
  }
}

function sign(look:Look,chunk:KitChunk,id:string,x:number,y:number,z:number,yaw:number,width:number,maxHeight:number) {
  const h = Math.min(maxHeight, width / look.atlas.rect(id).aspect);
  look.sign(chunk,id,xform(x,y,z,yaw),h,{depth:.052,lamp:false,gain:.22});
}

// The west and east ends have a bench beneath these windows. Between
// them the gallery overlooks the kitchen, with one gap for the real stair.
export function noodleGallery(g:Geo,look:Look,chunk:KitChunk) {
  const phone=look.tier.name==='phone', r=rng(11704);
  for (const [a,b,count] of [[-42,-18.75,5],[-15.25,-10,1]]) {
    const w=(b-a)/count;
    for (let i=0;i<count;i++) {
      const x=a+(i+.5)*w;
      g.at(x,255,-47.68);
      g.hex(0x365950).surf(S.tile).box(w-.034,.995,.036,0,.614,.023,NZ);
      g.hex(WOOD).surf(S.timber).box(w-.046,.623,.066,0,1.434,.043,NZ);
      g.hex(BRASS).surf(S.bareMetal).box(w-.032,.04,.094,0,1.837,.063,END);
      for (const y of [.192,1.147,1.764]) g.hex(WOOD).surf(S.timber).box(w-.013,.071,.123,0,y,.067,NZ);
      for(let n=0;n<6;n++)g.box(.045,.57,.031,(n-2.5)*w/6,1.45,.088,NZ);
      g.at(0,2.029,-.227); glass(g,r,w-.521,1.41,phone,true); g.pop();
      for(const d of [-1,1])g.hex(OXIDE).surf(S.timber).box(.143,3.53,.189,d*(w/2-.087),1.789,.06,NZ);
      g.hex(BRASS).box(w-.044,.087,.391,0,1.922,-.052,NZ);
      if(i%2===0) {
        const a=V3(-w*.362,3.42,-.196),b=V3(-w*.362,3.139,.29);
        g.hex(IRON).surf(S.bareMetal).tube([a,b],.023,5);
        g.hex(BRASS).cyl(.146,.06,.13,9,b.x,b.y-.081,b.z);
        g.color(3.3,1.77,.39).surf(S.emissive).sphere(.085,b.x,b.y-.112,b.z,7,4);
        look.lamp({x:x+b.x,y:257.88,z:-47.32,r:1,g:.65,b:.29,power:6,radius:3.42});
      }
      g.pop();
    }
  }
  // Keep every latch and plate out of the 3.24 m kitchen entrance.
  for (const [id,x] of [['wonton',-38.9],['congee',-31],['hot-soup',-25.4],['rice',-12.75]] as const)
    sign(look,chunk,id,x,256.447,-47.55,0,1.79,.507);
  for(const x of [-18.81,-15.2]) g.hex(OXIDE).surf(S.timber).post(.148,3.784,.286,x,255,-47.69);
  g.hex(BRASS).box(3.964,.073,.404,-17,258.879,-47.824);
}

// The evening news faces down the road. Keep its whole face clear of
// the shop wall at z = -24 and leave sight up the left side of the gate.
export const ROAD_SCREEN = [-52.026, 5.449, -26.804, -Math.PI / 2, 3.231] as const;

// Approaching from the square, the same set is a vented steel cabinet
// hanging by two straps from the lower transom of the red gate.
export function broadcastCabinet(g: Geo, phone: boolean) {
  const [x,y,z,yaw]=ROAD_SCREEN;
  g.at(x+.13, 250+y, z, -yaw);
  g.hex(IRON).surf(S.paintedMetal).box(3.574, 2.45, .167, 0, 0, .081);
  g.hex(0x476764).box(3.443, 2.317, .074, 0, 0, .177);
  for (const d of [-1, 1]) {
    g.hex(BRASS).surf(S.bareMetal).box(3.586, .061, .236, 0, d * 1.181, .128);
    g.hex(STEEL).box(.322, .194, .81, d * 1.335, 1.811, .491);
    g.hex(IRON).box(.211, 3.417, .168, d * 1.335, .22, .184);
    g.hex(BRASS).box(.278, .193, .23, d * 1.335, 1.45, .184);
    g.hex(STEEL).tube([V3(d * 1.335, .961, .21),V3(d * 1.335, 1.812, .827)], .058, 5);
    g.hex(DARK).box(.85, 1.137, .058, d * .746, .145, .225);
    for (let j = 0; j < 8; j++)
      g.hex(0x758473).at(d * .746, .639 - j * .139, .27, 0, .32)
        .box(.833, .048, .106, 0, 0, 0, END).pop();
    for (const v of [-1.225, .866, 1.22])
      g.hex(BRASS).cyl(.046, .046, .073, 6, d * 1.334, v, .25, 'z');
  }
  g.hex(CREAM).surf(S.paper).rectZ(.529, -.921, 1.078, -.615, .222);
  for (let j = 0; j < 5; j++) g.hex(j ? DARK : OXIDE)
    .rectZ(.562, -.679 - j * .049, j ? 1.029 : .772, -.658 - j * .049, .229);
  // A flexible lead hooks around the post into the duct over the TV shop.
  g.hex(DARK).surf(S.rubber).tube([V3(-1.54, .88, .182), V3(-1.982, .933, .171),
    V3(-2.77, .435, .184), V3(-3.48, .224, .263), V3(-3.941, .245, .36),
    V3(-4.646, .061, .187), V3(-6.002, -.143, .169), V3(-8.76, .081, .066)], .053, phone ? 4 : 6);
  g.pop();
}

function television(g:Geo,r:Rng,w:number,phone:boolean) {
  const cols = 5, dx = w / cols;
  g.hex(DARK).surf(S.rubber).box(w, 2.11, .065, 0, 1.044, .037, NZ);
  for (let j = 0; j < 3; j++) {
    g.hex(WOOD).surf(S.timber).box(w + .062, .083, .173, 0, .04 + j * 1.018, .087, NZ);
    for (const d of [-1, 1]) g.hex(BRASS).surf(S.bareMetal)
      .box(.044, .12, .039, d * (w * .47), .04 + j * 1.018, .164, NZ);
  }
  for (let i = 0; i < cols * 2; i++) {
    const x = (i % cols + .5) * dx - w * .5, y = i < cols ? .087 : 1.107;
    const h = r.range(.546, .683), left = -dx * .412, right = dx * .182;
    g.at(x, y, 0);
    g.hex(r.pick([STEEL, WOOD, CREAM, JADE, 0x873129])).surf(S.paintedMetal)
      .box(dx - .064, h, .071, 0, h * .5, .104, NZ);
    g.hex(DARK).surf(S.rubber).rectZ(left - .018, .061, right + .018, h - .049, .143);
    if (i === 6 || i === 2) {
      const palette = [0xdadccb, 0xe5bb47, 0x65b8b9, 0x72a95a, 0xb76799, 0xc3604d, 0x35375f];
      const step = (right - left) / palette.length;
      for (const [k, ink] of palette.entries()) g.hex(ink).surf(S.emissive)
        .rectZ(left + k * step, .166, left + (k + 1) * step, h - .078, .148);
    } else {
      g.hex(r.pick([0x435754, 0x5d635f, 0x342c2d])).surf(S.tile).rectZ(left, .09, right, h - .077, .148);
      g.hex(0x758680).rectZ(left + .031, h - .116, right - .102, h - .096, .153);
    }
    g.hex(DARK).surf(S.rubber).cyl(.057, .057, .041, 7, dx * .293, h - .119, .139, 'z');
    if (!phone) for (let k = 0; k < 6; k++) g.rectZ(dx * .249, .099 + k * .037, dx * .377, .112 + k * .037, .147);
    if (i % 3 === 1) for (const d of [-1, 1]) g.hex(STEEL).surf(S.bareMetal)
      .tube([V3(-.01, h, .114), V3(.252 * d, .924, .108)], .011, 4);
    g.pop();
  }
}

type Trade = Fitting | 'wash' | 'tea' | 'station' | 'lockers' | 'freight' | 'rest' | 'freight-door' | 'radio' | 'pantry' | 'family' | 'paper' | 'route';
type Lease = readonly [x:number,y:number,z:number,trade:Trade,board?:string];
// A centre lies on the surveyed wall and is independent of its paint.
// Keep the mechanic's upstairs shutter, the open room behind the station
// clock and the armoured news displays off this list.
export const WORKROOMS: readonly Lease[] = [
  [-52,0,-17,'radio','radio-repair'],
  [-46,5,-48,'tea','tea'], [-6,5,-48,'tea','cafe'], [-50,5,-45,'tea'],
  [-40,-8,-17,'lockers'], [-14,-8,-22.5,'freight'], [-27,-8,-30,'freight-door','goods-yard'],
  [-92,0,-43.5,'freight'], [-74,0,-47.5,'lockers'],
  [-89,0,-38,'lockers'], [-77,0,-38,'freight-door'],
  [-109,7,-47.5,'wash','laundry'], [-107,7,-53,'lockers'], [-107,7,-42,'tea'],
  [-105,7,-47.5,'rest'], [-92,14,-40,'station','laundry'],
  [18,0,5,'station','train-street'], [18,0,16.5,'station'], [28,5,34,'station','tickets'],
  [22,5,31.5,'station','tickets'], [20,5,26,'lockers'], [38,11,25.5,'station'],
  [36,11,29,'station','trains'], [34,11,24,'lockers'],
  [24,11,16.8,'route'], [32,11,22,'lockers'], [20,0,14,'station','train-street'],
  [62,5,69,'freight-door','freight'], [80,5,74,'lockers'], [76,5,60,'station'], [71,5,78,'freight-door','carter'],
  [64,16,15,'station'], [82,16,18,'rest','inn'], [74,16,10,'tea','teahouse'],
  [22,-7,7,'lockers'], [40,-7,-1.5,'freight-door','hardware'], [32.5,-7,-8,'freight'],
  [31,-7,10,'station','trains'],
  [98,5,44,'lockers'], [114,5,39,'station','electric'], [106,5,30,'freight'], [106,5,48,'freight-door'],
  // West Market. Keep the cloth racks and the food stalls on the street
  // side of their walls. Refrigerated storage backs up to the fish stairs.
  [-60,-12,61,'freight-door','freight'], [-42,-12,58,'ice'], [-51,-12,70,'winch','hardware'],
  [-86,-4,-11,'lockers'], [-86,-4,0,'winch'], [-77,-4,4,'freight-door','hardware'],
  [-108,-4,-5,'ice','seafood'], [-90,-4,0,'lockers'], [-90,-4,-11,'pump'],
  [-99,-4,-14,'pump'], [-99,-4,4,'ice'],
  // Eighteen Steps. The wheel shop looks across the funicular brake.
  [-20,-10,78,'rest'], [-1,-10,78,'tea','cakes'], [-18,-10,62,'rest'],
  [-24,-2,68,'tea'], [-6,-2,80.5,'lockers'], [-15,-2,86,'rest','inn'],
  [-6,-10,83,'paper'], [6,-10,104,'paper'], [-18,-10,88,'pantry'],
  [14,-14.5,83,'station'], [32,-14.5,87,'winch','electric'], [23,-14.5,96,'freight-door'],
  [-60,-5,101.75,'pump'], [-44,-5,94,'lockers'], [-52,-5,90,'pump'], [-52,-5,106,'freight'],
  [86,-20,70,'pump','transformer'], [77,-20,62,'winch'], [77,-20,78,'freight-door'],
  // Upper ward. Cloth screens and sidelight over the alley bunks.
  [0,-30,-31,'rest'], [18,-30,-36,'bunks','tolet'], [6,-30,-44,'rest'],
  [-14,-30,-41,'pantry'], [-14,-30,-31,'pantry'], [-26.5,-30,-28,'rest'],
  [-7,-30,-38,'rest','hot-soup'], [-7,-30,-34,'pantry'],
  [56,-20,-30,'rest','laundry'], [72,-20,-30,'pump'], [65.5,-20,-20,'lockers'],
  [86,-20,2,'bunks','tolet'], [78,-20,-6,'rest'], [78,-20,10,'bunks'],
  // Vein. Keep the three pressure valves and the stair into the family
  // crawlway unobstructed. All of these fittings are behind the machines.
  [-72,-44,43,'pump'], [-54,-44,47,'heat'], [-59.5,-44,34,'lockers'], [-63,-44,52,'pump','oil'],
  [-50,-37,-36,'bunks'], [-50,-37,-26,'rest'], [-47,-37,-23,'lockers'],
  [-37,-37,-23,'tea'], [-42,-37,-39,'family'],
  [78,-60,52.5,'pump'], [70,-60,44,'winch'], [75,-60,61,'pump'],
  [10,-60,79,'heat'], [28,-60,79,'heat'], [19,-60,88,'freight-door','gas'],
  [32,-60,42,'heat','dragon-vein'], [3,-60,64,'winch'], [35,-60,64,'pump'],
];
const key=(x:number,y:number,z:number)=>Math.round(x*4)+'/'+Math.round(y*4)+'/'+Math.round(z*4);
const sites=new Map(WORKROOMS.map(room=>[key(room[0],room[1],room[2]),room]));
export const tenancy=(x:number,y:number,z:number)=>sites.get(key(x,y-250,z));

function locker(g:Geo,r:Rng,w:number,phone:boolean) {
  const k=Math.max(3,Math.round(w/.734)), dx=w/k;
  g.hex(DARK).surf(S.rubber).box(w,1.986,.068,0,.99,.043,NZ);
  const paint=r.pick(ink);
  for(let j=0;j<k;j++) {
    const x=(j+.5)*dx-w*.5;
    g.hex(r.chance(.67)?paint:r.pick(ink)).surf(S.paintedMetal)
      .box(dx-.027,1.929,.071,x,.99,.103,NZ);
    g.hex(BRASS).surf(S.bareMetal).box(.086,.166,.049,x+dx*.29,.636,.153,NZ);
    if(j%2===0)g.hex(CREAM).surf(S.paper).rectZ(x-.112,1.283,x+.111,1.387,.145);
    for(let n=0;n<(phone?2:4);n++)
      g.hex(DARK).surf(S.bareMetal).rectZ(x-.17,1.532+n*.098,x+.17,1.572+n*.098,.153);
    if(!phone) for (const h of [.217,1.347])g.hex(STEEL).box(.052,.131,.054,x-dx*.47,h,.144,NZ);
  }
  g.hex(IRON).surf(S.bareMetal).box(w+.065,.091,.165,0,1.991,.082,NZ);
}

// A brass grille over the lower exchange slot. Draw each desk within the
// depth of the wall finish, leaving space for people queuing on the stairs.
function teller(g: Geo, w: number, phone: boolean, n: number) {
  const panel = (w-1.414)*.5;
  g.hex(IRON).surf(S.paintedMetal).box(w,2.486,.063,0,1.644,.034,NZ);
  for(const d of BOTH) {
    g.hex(WOOD).surf(S.timber).box(w*.487,.543,.062,d*w*.244,.729,.074,NZ);
    g.hex(BRASS).surf(S.bareMetal).box(w*.481,.037,.049,d*w*.244,.922,.119,NZ);
    g.hex(STEEL).box(.093,1.814,.088,d*(w*.5-.077),1.996,.108,NZ);
    g.hex(OXIDE).box(.093,1.769,.096,d*.678,1.996,.119,NZ);
    const x = d*(.682+panel*.5);
    g.hex(d===1 ? JADE : DARK).surf(S.paintedMetal).box(panel-.129,1.658,.042,x,1.984,.083,NZ);
    // Two routes across the paper map and a rack of time cards.
    if(d===1){
      g.hex(PAPER).surf(S.paper).box(panel*.714,1.149,.029,x,2.027,.114,NZ);
      for(const k of BOTH) {
        const a = k*.198;
        g.at(x+a,2.013,.132,0,0,a);
        g.hex(k===1?OXIDE:JADE).box(.036,.887,.012,0,0,0,NZ);
        g.box(panel*.307,.031,.01,-k*panel*.151,k*.412,.002,NZ);
        for(let j=-2;j<=2;j++)g.hex(IRON).box(.083,.047,.019,k*.019,.131*j,.012,NZ);
        g.pop();
      }
    } else {
      for(let i=0;i<6;i++) {
        const y = 1.333+i*.215;
        g.hex(i===2 ? OXIDE : STEEL).surf(S.bareMetal).box(panel*.743,.12,.059,x,y,.109,NZ);
        g.hex(BRASS).box(panel*.745,.019,.079,x,y+.049,.113,NZ);
        if(!phone) for(let j=-1;j<=1;j++)g.hex((j+i)%2?CREAM:PAPER)
          .rectZ(x+(j-.369)*panel*.197,y+.063,x+(j+.387)*panel*.197,y+.139,.113);
      }
    }
  }
  // Roll stock on a feed spindle under the glass.
  g.color(1.106,.653,.273).surf(S.emissive).box(1.261,1.413,.027,0,2.128,.077,NZ);
  g.hex(DARK).surf(S.rubber).box(1.246,.347,.046,0,1.287,.081,NZ);
  for(let k=-3;k<=3;k++){
    const y=1.461+(k+3)*.022;
    g.hex(k%2?WOOD:DARK).surf(S.timber).box(.146,y-1.371,.027,k*.149,(y+1.371)*.5,.101,NZ);
  }
  for(let i=-4;i<=4;i++) g.hex(BRASS).surf(S.bareMetal).box(.038,1.347,.038,i*.138,2.119,.139,NZ);
  for (const y of [1.467,2.321,2.717]) g.hex(IRON).box(1.337,.064,.064,0,y,.146,NZ);
  g.hex(BRASS).cyl(.157,.157,.054,phone?8:12,.104,1.932,.126,'z');
  for(let j=-2;j<=2;j++)g.hex(DARK).box(.136,.019,.019,.104,1.932+j*.04,.175,NZ);
  for (const y of [1.03,1.106,2.862])g.hex(WOOD).surf(S.timber).box(w+.127,.064,.174,0,y,.093,NZ);
  g.hex(BRASS).box(1.034,.063,.089,0,1.136,.143,NZ);
  g.hex(DARK).box(w+.142,.117,.447,0,3.001,.191,NZ);
  g.color(n%2 ? 1.973 : 2.311,1.363,.573).surf(S.emissive)
    .box(w*.676,.071,.133,0,2.917,.298,NZ);
}

export interface Wall {
  x:number; y:number; z:number; width:number; yaw:number; h:number;
}

// Western platform. The route is read in running order from the terminal.
// The lit double ring says which platform the reader is standing on.
function routeBoard(g:Geo,look:Look,chunk:KitChunk,wall:Wall,r:Rng) {
  const {x,y,z,yaw,width}=wall, w=width-.523, n=RAIL.stops.length, pitch=w/n;
  const labels:Record<string,string>={station:'station',square:'square',market:'west-market',steps:'steps-stop'};
  const phone=look.tier.name==='phone';
  g.hex(IRON).surf(S.paintedMetal).box(w+.22,2.11,.069,0,2.188,.047,NZ);
  g.hex(0x163c39).box(w,1.914,.036,0,2.192,.089,NZ);
  for(const v of [1.183,3.196])g.hex(BRASS).box(w+.213,.046,.127,0,v,.081,END);
  g.hex(CREAM).rectZ(-(n-1)*pitch/2,2.568,(n-1)*pitch/2,2.679,.118);
  for(const [i,[district]] of RAIL.stops.entries()) {
    const u=(i-(n-1)*.5)*pitch, here=district==='station';
    g.at(u,0,0);
    g.hex(here?0xcca14b:CREAM).surf(S.paintedMetal).cyl(here?.283:.195,here?.283:.195,.019,16,0,2.627,.123,'z');
    g.hex(DARK).cyl(here?.216:.121,here?.216:.121,.016,16,0,2.627,.146,'z');
    if(here)g.color(2.1,1.072,.247).surf(S.emissive).cyl(.128,.128,.021,12,0,2.627,.161,'z');
    const tag=labels[district], h=Math.min(.797,(pitch-.421)/look.atlas.rect(tag).aspect);
    g.hex(here?BRASS:STEEL).surf(S.paintedMetal).box(h*look.atlas.rect(tag).aspect+.079,h+.087,.035,0,1.785,.122,NZ);
    sign(look,chunk,tag,x+u*Math.cos(yaw)+.152*Math.sin(yaw),y+1.785,z-u*Math.sin(yaw)+.152*Math.cos(yaw),yaw,pitch-.421,h);
    g.hex(IRON).box(pitch-.026,.211,.438,0,3.402,.186,NZ);
    g.color(1.928,1.651,.991).surf(S.emissive).box(pitch-.279,.057,.093,0,3.282,.317,NZ);
    glass(g.at(0,3.743,0),r,pitch-.335,.879,phone,i%3===0);g.pop();
    g.pop();
  }
  for(const d of BOTH)g.hex(JADE).surf(S.paintedMetal).post(.132,3.681,.149,d*(w/2+.174),1.02,.089,NZ);
  look.lamp({x:x+.806*Math.sin(yaw),y:y+3.081,z:z+.806*Math.cos(yaw),r:1,g:.821,b:.583,power:13,radius:5.181});
}

export function workroom(g:Geo,look:Look,chunk:KitChunk,wall:Wall,lease:Lease,seed:number) {
  const {x,y,z,width:w,yaw,h}=wall, phone=look.tier.name==='phone',r=rng(seed);
  const [,,,trade,board]=lease;
  if(trade==='route')return routeBoard(g,look,chunk,wall,r);
  if (trade==='wash') {
    laundrette(g,w-.392,r,phone);
    if(board) {
      const width=Math.min(1.814,.836*look.atlas.rect(board).aspect);
      g.hex(IRON).surf(S.bareMetal).box(width+.101,.908,.073,0,3.24,.032,NZ);
      sign(look,chunk,board,x+.094*Math.sin(yaw),y+3.24,z+.094*Math.cos(yaw),yaw,width,.836);
    }
    return;
  }
  if (trade==='paper') {
    const n=Math.round(w/4.89),dx=w/n;
    for (let i=0;i<n;i++) {
      g.at((i+.5)*dx-w*.5,0,0);
      if(i%3===0) paperGoods(g,dx-.416,r,phone);
      else if(i%3===1) {
        g.at(0,1.112,0);glass(g,r,dx-.628,1.812,phone,true);g.pop();
        hood(g,dx-.592,3.16,OXIDE);
      } else {
        g.at(0,.339,0);sleeve(g,r,dx-.621,2.641,r.pick(ink));g.pop();
      }
      g.pop();
    }
    return;
  }
  if (trade==='pantry'||trade==='family') {
    // The borrowed-heat tap and its awning occupy the central bay.
    const n=trade==='family'?3:Math.round(w/6), dx=w/n;
    for (let i=0;i<n;i++) {
      if (trade==='family' && i===1) continue;
      g.at((i+.5)*dx-w*.5,0,0);
      if (i===0 && n>1) {
        g.at(0,1.179,0);glass(g,r,dx-.791,1.526,phone,true);g.pop();
        hood(g,dx-.567,3.182,JADE);
      } else pantry(g,r,dx-.638,phone);
      g.pop();
    }
    return;
  }
  const special=trade==='ice'||trade==='heat'||trade==='pump'||trade==='winch'||trade==='bunks';
  const closed=trade==='freight-door', industrial=special||closed||trade==='freight'||trade==='lockers';
  const n=Math.max(1,Math.round(w/(special?5.96:industrial?5.24:4.83))),span=w/n;
  const tint=r.pick(ink), high=h>5.3;
  const boardAt=Math.floor(n/2);
  for(let i=0;i<n;i++) {
    const u=(i+.5)*span-w*.5;
    g.at(u,0,0);
    if(trade==='station' && board==='tickets') {
      teller(g,span-.553,phone,i);
    } else if (trade==='radio' && i===boardAt) {
      g.at(0,1.077,0); television(g,r,span-.57,phone); g.pop();
    } else if (trade==='radio' && i===n-1) {
      g.at(0,.331,0); sleeve(g,r,span-.59,2.857,JADE);g.pop();
      g.pop();
      continue;
    } else if (special && (trade==='bunks' || i===boardAt || i%3===1)) {
      fitting(g,span-.518,r,trade,phone);
    } else if ((closed && i===boardAt) || (trade==='freight' && i===0)
        || (special && i%2===0 && r.chance(.57))) {
      g.at(0,.331,0); sleeve(g,r,span-.59,2.936,tint);g.pop();
    } else if(trade==='lockers' || (industrial&&i%3===1)) {
      g.at(0,1.077,0);locker(g,r,span-.57,phone);g.pop();
    } else {
      g.at(0,1.227,0);
      glass(g,r,span-.731,Math.min(1.74,h-2.52),phone,trade==='tea'||trade==='rest');
      g.pop();
    }
    if(high) {
      if(special && trade!=='bunks' && h>5.75) {
        manifold(g,span,trade,i%3===1 && (!board || i!==boardAt),phone);
      } else if(i!==boardAt || !board) {
        g.at(0,3.944,0);
        glass(g,r,span-.883,1.05,true,!industrial&&i%2===0);g.pop();
      }
      if(!industrial || (i===0 && !special)) hood(g,span-.409,3.648,i%2===0?tint:JADE);
      else if(special) {
        g.hex(IRON).surf(S.bareMetal).box(span-.061,.182,.63,0,3.739,.301,NZ);
        g.color(1.33,1.37,1.14).surf(S.emissive).box(1.427,.081,.094,0,3.608,.521,TOP);
      }
      else {
        g.hex(IRON).surf(S.bareMetal).box(span-.248,.128,.38,0,3.42,.177,NZ);
        g.color(1.77,1.66,1.164).surf(S.emissive).box(1.575,.076,.102,0,3.323,.288,TOP);
      }
    }
    if(i>0)g.hex(tint).surf(industrial?S.paintedMetal:S.timber)
      .box(.186,h-1.33,.111,-span*.5,(h+.692)*.5,.077,NZ);
    g.pop();
  }
  if(trade==='radio') {
    g.at(-1.967,0,0);bus(g,r,w-3.932,h,phone);g.pop();
  } else if((high || !board) && !(special && h>5.75))bus(g,r,w,h,phone);
  if(board) {
    const u=(boardAt+.5)*span-w*.5, v=high?4.53:h-.688;
    const h0=Math.min(high?1.054:.656,(span-.846)/look.atlas.rect(board).aspect);
    const d=special && h>5.75 && trade!=='bunks' ? .616 : .178;
    g.hex(IRON).surf(S.paintedMetal).box(h0*look.atlas.rect(board).aspect+.116,h0+.119,.122,u,v,d-.092,NZ);
    sign(look,chunk,board,x+u*Math.cos(yaw)+Math.sin(yaw)*d,y+v,z-u*Math.sin(yaw)+Math.cos(yaw)*d,yaw,span-.846,h0);
  }
}

// The west stair and the roof stair cross at a gap in the shared
// partition. Survey both sides, ending each bank at the actual opening.
// End points are on the centreline of the floor edge in local heights.
type Bank = readonly [floor:string, side:string, x:number, y:number, z:number,
  count:number, width:number, rise:number, h:number, outer?:boolean];
export const WASH_BANKS: readonly Bank[] = [
  ['s21','north',-105,7,-53,7,13/7,-7,3.92],
  ['s21','south',-92,0,-49,7,13/7,7,3.92],
  ['s23','north',-105,7,-46,7,13/7,7,3.92],
  ['s23','south',-92,14,-42,7,13/7,-7,3.92],
];
export const BANKS: readonly Bank[] = [
  ['T1','east',18,0,19,4,2,40/11,6],
  ['t9','west',18,-21/13,11,5,2,-70/13,3.92],
  ['t9','east',22,-35/13,9,3,5/3,35/13,3.92],
  ['t20','north',22,5,26,6,2,6,3.92],
  ['t20','north',34,11,26,6,2,-6,3.92,true],
  ['t20','south',27,7.5,29,3,5/3,-2.5,3.92],
  ['r6','north',18,14,29,4,2,-4.5,4.92],
  ['r6','north',26,9.5,29,4,2,4.5,4.92,true],
  ['r6','north',30,7.25,29,2,2,-2.25,4.92],
  ['r6','south',34,5,33,8,2,9,4.92],
  ['r6','south',18,14,33,4,2,-4.5,4.92,true],
];

export function stairBank(g:Geo, bank:Bank, phone:boolean) {
  const [floor,side,x,y,z,count,w,rise,h,outer]=bank;
  const s=count*w, n=rise/s, backing=floor==='t20'&&side==='south';
  const r=rng(Math.round((x*13+z*7+y)*93));
  const colour=floor==='T1'||floor==='s21'?JADE:floor==='r6'||floor==='s23'?0x325664:OXIDE;
  // Metal panels are a little over 20 cm thick and sit outside the line.
  const yaw=side==='east'?-Math.PI/2:side==='west'?Math.PI/2:(side==='north')!==!!outer?0:Math.PI;
  g.at(x,y+250,z,yaw);
  g.at(0,0,outer?.208:.025);
  // Low continuous hand rail. Behind it the green tile bed follows the
  // grade, leaving space between the top of each tread and the glazing.
  const pitch=Math.atan(n), length=Math.hypot(s,rise);
  function rail(height:number, thickness:number, depth:number, offset:number) {
    // The higher edge of an inclined strip projects past a square end.
    // Shorten each strip by that projection at the actual pitch.
    const cut=length-.073-thickness*Math.abs(n);
    g.at(s*.5,rise*.5+height,offset,0,0,pitch).box(cut,thickness,depth,0,0,0,NZ).pop();
  }
  g.hex(colour).surf(S.tile); rail(.644,.617,.046,.037);
  g.hex(IRON).surf(S.paintedMetal); rail(1.023,.087,.094,.063);
  g.hex(BRASS).surf(S.bareMetal); rail(.985,.061,.062,.125);
  for(let i=0;i<count;i++) {
    const cx=(i+.5)*w, eave=h+Math.abs(n)*w*.5;
    g.at(cx,cx*n,0);
    // Matt paint behind the glass cuts the harsh reflection of the
    // opposite windows in the rusty sheet. Leave the sill exposed.
    const high=eave-.33;
    g.hex(i%3?colour:0x675b4b).surf(S.plaster)
      .box(w-.126,high-.84,.027,0,(high+.84)*.5,-.007,NZ);
    if(!backing) {
      g.hex(IRON).surf(S.paintedMetal).box(w-.043,.212,.19,0,eave-.112,.086,NZ);
      g.hex(BRASS).box(w-.018,.041,.207,0,eave-.258,.089,END);
      g.hex(colour).box(.109,eave-.826,.114,-w*.5+.079,(eave+.697)/2,.061,NZ);
    }
    const sill=backing?1.263:1.527;
    g.at(0,sill,0);
    glass(g,r,w-.353,backing?.634:1.217,phone||!!outer,i%3!==0);
    g.pop();
    if(backing) {
      g.hex(DARK).surf(S.rubber).box(w-.315,.764,.047,0,2.79,.029,NZ);
      for (let i=0;i<5;i++) g.hex(0x4f4d42).surf(S.timber)
        .box(w-.326,.069,.062,0,2.505+i*.148,.073,END);
    } else {
      if (h>4.5) {
        g.at(0,3.252,0);
        glass(g,r,w-.353,h>5?1.496:.793,true,i%3===0);
        g.pop();
      }
      if ((i+(outer?1:0))%2===0) {
        g.hex(DARK).surf(S.paintedMetal).box(w-.179,.158,.308,0,3.076,.137,NZ);
        g.surf(S.emissive).color(1.83,1.251,.781).box(.817,.048,.073,0,2.976,.218,TOP);
      }
    }
    g.pop();
  }
  g.pop().pop();
}

// The lower half of the stair looks at the backs of the Car Shed lockers.
// Follow the grade up to the existing bank, keeping the passage full width.
export function shedVents(g:Geo) {
  // West edge at x=22, backed out .083 m and another .105 m to the outer skin.
  g.at(22-.083-.105-.006,243,4,-Math.PI/2);
  const slope=7/13, pitch=Math.atan(slope), span=4.889;
  const floor=(u:number)=>(u+3)*slope;
  for(const height of [.817,1.013]) {
    g.hex(height>1?BRASS:OXIDE).surf(S.paintedMetal)
      .at(2.5,floor(2.5)+height,.037,0,0,pitch)
      .box(span/Math.cos(pitch),.107,.069,0,0,0,NZ).pop();
  }
  for(let i=0;i<5;i++) {
    const x=.535+i*.982, y=floor(x+.472)+1.135, h=5.837-y;
    g.hex(i%2?JADE:STEEL).surf(S.paintedMetal).box(.96,h,.042,x,y+h/2,.017,NZ);
    g.hex(DARK).rectZ(x-.389,y+.077,x+.389,5.764,.041);
    for(let v=5.69;v>y+.083;v-=.132)
      g.hex(IRON).box(.74,.067,.024,x,v,.052,END);
    g.hex(BRASS).box(.154,.079,.044,x-.312,y+.061,.047,NZ);
  }
  g.pop();
}

// Cases of replacement pendulums outside the clock repair shop. Keep
// the shutters, fascia and display cases clear of the actual shop threshold.
function clockShop(g:Geo, look:Look, phone:boolean) {
  const r=rng(569);
  g.at(39.714,255.081,34.024);
  sleeve(g,r,2.894,2.684,JADE);
  g.pop();
  for(const x of [42.511,47.555]) {
    g.at(x,255,34.024);
    g.hex(JADE).surf(S.paintedMetal).box(2.268,2.758,.055,0,1.404,.029,NZ);
    g.hex(BRASS).surf(S.bareMetal).box(2.3,.059,.098,0,.299,.055,NZ);
    g.hex(DARK).surf(S.rubber).box(2.198,1.77,.041,0,1.754,.068,NZ);
    g.hex(WOOD).surf(S.timber).box(2.268,.454,.06,0,.578,.084,NZ);
    for(let i=-1;i<=1;i++){
      const u=i*.721, o=i===-1?-.177:.177;
      const low=r.range(1.13,1.422);
      g.hex(IRON).surf(S.bareMetal).box(.435,.157,.036,u,2.331,.103,NZ);
      g.hex(0x926335).box(.055,2.297-low,.027,u,1.1485+low*.5,.103,NZ);
      g.hex(i===0?BRASS:STEEL).cyl(.177,.166,.043,phone?8:14,u,low,.115,'z');
      g.hex(BRASS).box(.017,.26,.017,u+o,2.147,.107,NZ);
      g.box(.069,.376,.027,u+o,1.856,.109,NZ);
      g.hex(CREAM).surf(S.paper).rectZ(u-.139,.508,u+.138,.621,.113);
      g.hex(IRON).surf(S.bareMetal).box(.163,.055,.036,u,.481,.125,NZ);
    }
    for (const i of [-1.5,-.5,.5,1.5])g.hex(WOOD).surf(S.timber).box(.062,2.338,.046,i*.721,1.504,.131,NZ);
    for(const y of [.321,.846,2.648])g.hex(BRASS).box(2.281,.056,.123,0,y,.091,NZ);
    g.color(1.863,1.013,.473).surf(S.emissive).box(1.847,.062,.056,0,2.553,.127,NZ);
    g.hex(IRON).surf(S.paintedMetal).box(2.343,.313,.523,0,2.833,.227,NZ);
    glass(g.at(0,3.393,0),r,2.189,1.054,phone,false);
    g.pop().pop();
  }
  g.at(43.529,255,34.029);
  g.hex(IRON).surf(S.paintedMetal).box(10.658,.144,.675,0,4.675,.296,NZ);
  g.hex(BRASS).surf(S.bareMetal).box(10.68,.052,.715,0,4.628,.322,NZ);
  g.pop();
  g.at(45,255,34.022);hood(g,2.459,3.792,OXIDE);g.pop();
  look.lamp({x:45,y:257.646,z:34.886,r:1,g:.816,b:.531,power:5,radius:4.15});
}

// The return of the long block above Tower Yard. Its gallery faces the
// arrivals hall. The maintenance bridge beside it has its own low portal.
export function stationFront(g: Geo, look:Look, chunk:KitChunk) {
  const phone=look.tier.name==='phone', r=rng(27699);
  concourse(g,look);
  depots(g,look,phone);
  for (const bank of BANKS) stairBank(g,bank,phone);
  shedVents(g);
  clockShop(g,look,phone);
  // The rear of the west landing looks down on the ticket office.
  g.at(36,261,29.196);
  g.hex(JADE).surf(S.tile).box(4.017,.824,.063,0,.321,.027,NZ);
  g.at(0,1.139,0);glass(g,r,3.457,2.018,phone,true);g.pop();
  hood(g,3.633,3.36,OXIDE);
  g.pop();
  const x=59.958,y=261,z=39.12, yaw=-Math.PI/2;
  g.at(x,y,z,yaw);
  g.hex(IRON).surf(S.paintedMetal).box(22.23,.57,1.113,2.445,.264,.467,NZ);
  g.hex(OXIDE).box(22.36,.172,1.187,2.445,.559,.502,TOP);
  for (let k=0;k<3;k++) {
    const h=1.633+k*4.183;
    for (let i=-2;i<=3;i++) {
      const a=i*3.943-1.637;
      if(i>0 || k>0) {
        g.at(a,h,.023);
        glass(g,r,3.41,2.046,phone,(i+k)%4===1);
        g.pop();
      }
      if(i>0 || k>0) {
        g.hex(i%2?IRON:JADE).surf(S.paintedMetal).post(.228,4.118,.532,a+1.944,h-.766,.223,NZ);
        g.hex(BRASS).box(.36,.179,.67,a+1.944,h-.538,.27,NZ);
      }
    }
    g.hex(IRON).surf(S.paintedMetal).box(26.4,.17,.959,.41,h+2.576,.414,NZ);
    g.hex(STEEL).surf(S.bareMetal).box(26.31,.462,.23,.375,h+2.809,.104,NZ);
  }
  // Paired cantilevered trusses above the open transfer. Leave the
  // service corridor, the yard roof and both sides of the stair clear.
  for(const a of [-3.688,4.513,8.463,12.494]) {
    g.hex(OXIDE).post(.313,14.286,.516,a,.058,.623,NZ);
    g.hex(BRASS).box(.51,.212,.726,a,.756,.623,NZ);
  }
  g.hex(STEEL).surf(S.paintedMetal).box(8.528,.422,2.116,.392,-.171,.374,NZ);
  for(const d of [-1,1]) {
    g.hex(IRON).box(.545,1.02,2.16,.392+d*3.75,-.434,.319,NZ);
    g.hex(BRASS).box(.589,.108,2.218,.392+d*3.75,-.866,.319,NZ);
    for(const h of [6.162,12.31]) g.hex(OXIDE).tube([V3(.392+d*4.101,h-.727,.381),V3(.392+d*4.101,h+.294,1.369)],.131,4);
  }
  // Move the old fascia to the last arch, below the cross-bracing.
  g.hex(IRON).surf(S.corrugated).box(7.432,2.047,.477,.393,1.716,.811,NZ);
  g.hex(STEEL).surf(S.bareMetal).box(7.491,.135,.665,.393,2.798,.793,NZ);
  for (let i=-3;i<=3;i++)g.color(1.735,.893,.286).surf(S.emissive)
    .box(.721,.062,.089,i*.928+.394,.045,1.101,NZ);
  sign(look,chunk,'tower-yard',55.525,258.982,39.033,yaw,5.362,1.341);
  sign(look,chunk,'station',55.904,258.982,39.033,-yaw,5.362,1.341);
  look.lamp({x:x-1.064,y:y-.641,z:z+.461,r:.946,g:.728,b:.412,power:26,radius:7.71});
  g.pop();

  // Tie the oversailing apartment block to both sides of the portal.
  // The opening beside the motor gate is the full width of the cage.
  for (const a of [56.09,61.79]) {
    for (const b of [35.08,42.927]) {
      g.hex(STEEL).surf(S.paintedMetal).post(.264,5.66,.17,a,255,b);
      for(const h of [.54,3.83,5.14])g.hex(BRASS).box(.293,.15,.213,a,255+h,b);
      g.hex(IRON).tube([V3(a,258.631,b),V3(a,260.04,b+(b<40?1.09:-1.09))],.136,4);
      g.hex(IRON).tube([V3(a,258.631,b),V3(59,260.553,b)],.173,4);
    }
    g.hex(OXIDE).box(.391,.472,8.192,a,260.226,39.003);
    g.hex(BRASS).box(.431,.096,8.232,a,260.033,39.003);
  }
  for (const b of [35.08,36.1,38.26,40.41,42.927])
    g.hex(IRON).box(5.909,.364,.319,58.961,260.579,b);

  // Sectional iron cladding on the three-metre return of Train Street.
  // Follow each real rise on T3 so the coping cannot cut across a door.
  for(let i=0;i<6;i++) {
    const h=260-i;
    g.at(50.026,h,21+i*2,Math.PI/2);
    g.hex(DARK).surf(S.rubber).box(1.972,2.259,.056,0,1.926,.031,NZ);
    g.at(0,1.139,.019);
    glass(g,r,1.758,1.743,phone,false);g.pop();
    g.hex(i%2?JADE:STEEL).surf(S.paintedMetal).post(.166,4.31,.136,-.904,.04,.063,NZ);
    g.hex(IRON).box(1.941,.216,.211,0,3.329,.092,NZ);
    g.color(.723,1.121,1.25).surf(S.emissive).box(.977,.076,.123,0,3.187,.126,NZ);
    g.pop();
  }
}
