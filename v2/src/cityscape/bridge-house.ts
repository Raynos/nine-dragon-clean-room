// The downhill tram runs under a walkable second street. Show the
// inhabited floor sandwiched between them at both ends of the passage.
import { Geo, S, V3 } from '../look/geo';
import { BOTH, JADE, LINEN, OXIDE, TIMBER } from './hoist';
import { ivy } from './yard';

const PI = Math.PI;
const STEEL = 0x53605d, IRON = 0x252e30, RED = 0x9d341f, BROWN = 0x573c28;
const GOLD = 0xc09b53, JADE_DARK = 0x204139, TURQUOISE = 0x31635b;

// Seen head-on through the red arch. Local -X points toward the turn.
// Keep the vent above the arrow, and the trail on the ground, in view.
function turn(g: Geo, phone: boolean) {
  g.at(-26.023, -10, 80.979, -PI/2);
  g.hex(IRON).box(4.196, 1.533, .06, 0, 1.452, .033);
  g.hex(TURQUOISE).box(4.062, 1.396, .072, 0, 1.452, .087);
  for (const d of BOTH) {
    g.hex(GOLD).box(4.036,.032,.019,0,1.451+.643*d,.129);
    g.box(.034,1.265,.019,1.934*d,1.451,.129);
    g.hex(RED).box(.139,1.624,.169,d*2.141,1.456,.091);
    for (const s of BOTH) g.hex(IRON).cyl(.044,.044,.036,6,1.853*d,1.452+.533*s,.119,'z');
  }
  for (let i = 0; i < 3; i++) {
    const x = -1.491 + i * .859;
    g.surf(S.emissive).color(2.384,1.119,.249);
    for (const d of BOTH) g.at(x, 1.451, .142, 0, 0, .66*d)
      .box(.771,.179,.038,.339,0,0).pop();
  }
  for (const u of [1.143,1.453]) g.box(.132,.837,.034,u,1.451,.141);
  g.surf(S.concrete).hex(IRON).box(4.785,.267,.165,0,.376,.082);
  if (!phone) for(let i=-7;i<=7;i++) g.at(i*.298,.382,.17,0,0,-.434)
    .hex(GOLD).box(.153,.255,.018).pop();
  for (const d of BOTH) {
    g.hex(IRON).tube([V3(2.567*d,.047,.082),V3(2.567*d,4.491,.082),
      V3(2.411*d,4.643,.084),V3(.392*d,4.646,.082)],.065,6);
    for (const y of [.639,1.876,3.648]) g.hex(OXIDE).box(.186,.068,.175,d*2.567,y,.084);
  }
  g.pop();
}

// No need to cover the old posting board between the downpipes. The
// lamp and enamel plate identify Bridge House on the uphill return.
function returnWall(g: Geo) {
  g.at(-25.979,-10,71,PI/2);
  for(const side of BOTH) {
    const x=2.487*side;
    g.hex(IRON).box(.296,5.922,.073,x,2.933,.042);
    g.hex(side===1?OXIDE:JADE).cyl(.084,.084,5.974,8,x,0,.087);
    for(const y of [.221,1.963,2.172,3.584,4.681,5.89])g.hex(GOLD).cyl(.103,.103,.068,7,x,y,.087);
    // The right bay holds the original board of tiny trade notices.
    if (side > 0) {
      for (const top of [1.074,2.149]) g.hex(BROWN).box(2.539,.062,.067,1.031,top,.039);
      continue;
    }
    g.hex(JADE_DARK).box(1.061,1.43,.068,1.632*side,1.846,.056);
    for(let j=0;j<9;j++)g.hex(STEEL).box(.922,.073,.11,1.632*side,1.316+j*.132,.099);
    g.hex(BROWN).box(.269,2.451,.143,2.084*side,1.351,.078);
  }
  g.hex(IRON).box(4.402,1.276,.161,0,3.638,.081);
  g.hex(TIMBER).box(4.883,.183,.631,0,4.295,.297);
  g.hex(RED).box(4.941,.073,.637,0,4.396,.312);
  g.surf(S.emissive).color(2.814,1.279,.483).box(3.731,.052,.093,0,4.183,.499).surf(S.concrete);
  g.hex(GOLD).box(4.542,.082,.307,0,2.996,.134);
  g.pop();
}

function windows(g: Geo, x: number, z: number, width: number, n: number, out: number, phone: boolean) {
  const w = width / n;
  g.at(x,-4.726,z,out*PI/2);
  g.hex(IRON).box(width,2.393,.644,0,1.183,-.231);
  g.hex(JADE_DARK).box(width+.094,.381,.411,0,.174,.184);
  g.hex(TIMBER).box(width+.119,.167,.632,0,2.241,.195);
  for (const y of [.078,.423,2.317]) g.hex(RED).box(width+.174,.127,.696,0,y,.11);
  for (const y of [.151,.384,2.228]) g.hex(GOLD).box(width+.177,.041,.156,0,y,.389);
  for (let i=0;i<n;i++) {
    const cx = (i + .5)*w - width/2;
    const lit = (i + n + out)%4 !== 0;
    g.hex(BROWN).box(.139,2.087,.256,cx-w/2,1.322,.244);
    if (lit) {
      const f = i%2 ? .779 : 1.078;
      g.surf(S.emissive).color(f,.579*f,.223*f).box(w-.164,1.628,.069,cx,1.316,.122);
      g.surf(S.concrete);
      // Tins, jars and pot plants in silhouette inside the frosted panes.
      for(let j=-2;j<=2;j++) {
        const h = .133 + .079*((i+j+3)%5), u=cx+j*w*.163;
        g.hex(j%2?JADE_DARK:BROWN).post(.203,h,.106,u,.479,.211);
        if (!phone && i===2 && j===1) g.hex(JADE).leaves(.181,u,.572+h,.247,13,.171,1.599,7);
        else if (j%2) g.hex(IRON).box(.124,.114,.103,u,h+.512,.211);
      }
    } else {
      g.hex(STEEL).box(w-.173,1.651,.091,cx,1.295,.146);
      for(let j=0;j<8;j++) g.hex(TURQUOISE).box(w-.197,.049,.138,cx,.592+j*.199,.173);
    }
    for(const d of BOTH) g.hex(IRON).box(.049,1.789,.102,cx+d*w*.158,1.299,.291);
    if(!phone) {
      for(const y of [.022,.167])g.hex(OXIDE).box(.113,.094,.278,cx,y,.366);
      for(let j=-2;j<=2;j++)g.hex(IRON).box(.021,.342,.041,cx+j*w*.158,1.923,.274);
    }
    if(i%3===1) ivy(g,cx+.179,.303,.449,1.31,.921,phone);
  }
  for (const y of [.521,1.688,2.109]) g.hex(BROWN).box(width,.083,.157,0,y,.316);
  g.hex(RED).box(.126,2.142,.242,width/2,1.297,.243);
  // The return face is visible from both trolley lanes. Fit separate
  // sashes to the back of the projecting box and a narrow timber soffit.
  for(let j=0;j<n;j++) {
    const u=((j+.5)/n-.5)*width;
    g.hex(TURQUOISE).box(w-.073,1.882,.049,u,1.244,-.56);
    g.surf(S.emissive).color(.876,.413,.14).box(w-.234,.764,.03,u,1.602,-.581).surf(S.concrete);
    g.hex(IRON).box(.085,.868,.074,u,1.638,-.614);
    for (const d of BOTH) g.hex(BROWN).box(.126,2.052,.091,u+d*w*.426,1.198,-.612);
    if (!phone) for(let i=0;i<4;i++)g.hex(STEEL).box(w-.226,.066,.047,u,.469+i*.143,-.587);
    g.hex(GOLD).box(.176,.088,1.184,u,-.083,-.063);
  }
  for(const y of [.041,1.211,2.114])g.hex(RED).box(width,.106,.119,0,y,-.597);
  g.hex(BROWN).box(width+.119,.072,1.065,0,-.023,-.077);
  g.pop();
}

export const FAN = {x: -15.478, y: -3.788, z: 71.199};

function motor(g: Geo, phone: boolean) {
  g.at(FAN.x, FAN.y, FAN.z);
  g.hex(IRON).cyl(.494,.748,.263,12,0,.947);
  g.hex(JADE).cyl(.148,.164,1.131,10,0,.019);
  for(const y of [.355,.821])g.hex(GOLD).cyl(.252,.249,.128,10,0,y);
  g.hex(IRON).cyl(.387,.387,.142,12,0,-.292);
  g.hex(GOLD).cyl(.337,.379,.093,12,0,-.367);
  g.surf(S.emissive).color(3.861,1.709,.524)
    .sphere(.254,0,-.361,0,10,5,.633).surf(S.concrete);
  for(const sign of BOTH) {
    g.hex(IRON).tube([V3(0,.827,0),V3(0,1.179,sign*2)],.072,4);
    g.hex(STEEL).tube([V3(.217*sign,.918,0),V3(2.315*sign,.319,0),
      V3(2.315*sign,-.273,0)],.046,5);
  }
  const n = phone ? 22 : 32;
  g.hex(RED).tube(Array.from({length:n+1},(_,i) => V3(
    Math.sin(i*2*PI/n)*2.309,-.265,Math.cos(i*2*PI/n)*2.309)),.054,5);
  g.pop();
}

export function fanRotor(g: Geo, phone: boolean) {
  g.hex(IRON).cyl(.329,.298,.331,12,0,-.158);
  g.hex(GOLD).cyl(.341,.338,.061,12,0,-.099);
  for(let j=0;j<5;j++) {
    g.at(0,0,0,j*2*PI/5);
    g.hex(OXIDE).box(.179,.086,.464,0,0,.441);
    // Each blade is a cambered sheet with a swept tip and a paint band.
    for(const [a,b,c] of [[0,.86,TURQUOISE],[.86,.94,LINEN],[.94,1,RED]]) {
      g.hex(c).grid(phone?2:4, a===0?4:1,(u,v,p) => {
        const k=a+(b-a)*v;
        p.set(.386*k*k+(u-.5)*(.351+.263*k),.203*(u-.5)*(1-.371*k)+.036*Math.sin(u*PI),.51+1.61*k);
      },1,1,true);
    }
    g.pop();
  }
}

// The timber joints and bus are fastened to the real slab at y=-2.4.
// Keeping the east end between z=69 and 75 open preserves the glide.
export function underpass(g: Geo, phone: boolean) {
  turn(g,phone);
  returnWall(g);
  windows(g,-23.893,79.644,10.051,5,-1,phone);
  windows(g,-6.156,80.603,10.093,5,1,phone);
  windows(g,-6.156,65.347,6.138,3,1,phone);
  for (const x of [-23.415,-19.124,-15.478,-10.383,-6.58]) {
    g.hex(JADE_DARK).box(.151,.427,23.677,x,-2.596,74);
    g.hex(RED).box(.331,.078,23.843,x,-2.809,74);
    for(const z of [62.416,69.16,73.32,80.866,85.594]) {
      g.hex(IRON).box(.478,.123,1.02,x,-2.883,z);
      if(!phone)for(const s of BOTH)g.hex(GOLD).cyl(.061,.061,.08,6,x,-2.991,z+s*.358);
    }
  }
  for (const z of [62.416,69.16,73.32,80.866,85.594]) {
    g.hex(BROWN).box(17.816,.311,.173,-15,-2.615,z);
    g.hex(TIMBER).box(17.977,.104,.382,-15,-2.808,z);
  }
  for(const [j,x] of [-21.487,-20.948,-8.569].entries()) {
    const y=-3.132, r=j === 0 ? .232 : .128;
    g.hex(j===1 ? STEEL : OXIDE).cyl(r,r,23.619,phone?6:9,x,y,62.194,'z');
    for(let i=0;i<6;i++){
      const z=62.763+i*4.511;
      g.hex(IRON).cyl(r+.045,r+.045,.113,8,x,y,z,'z');
      g.hex(GOLD).box(.108,.567,.079,x,y+.448,z+.057);
    }
    for(const z of [62.236,85.762])g.hex(IRON).box(r*2.46,.888,.274,x,-2.801,z);
  }
  // Follow the working switch under the house. The original paper
  // strings have four hard points on the beams and the last green post.
  for(const [x,z,a,b] of [[-22.44,62.917,-23.415,62.416],[-22.294,77.566,-23.415,77.566],
    [-19.74,77.316,-19.124,77.316]]) {
    g.hex(IRON).tube([V3(a,-2.791,b),V3(x,-4.166,z)],.027,4);
    g.hex(GOLD).cyl(.072,.072,.237,6,x,-4.323,z);
  }
  g.hex(IRON).box(.158,.143,2.964,2.636,-4.263,76.587);
  g.hex(STEEL).tube([V3(2.636,-5.292,77.94),V3(2.636,-4.271,75.534)],.057,4);
  g.hex(GOLD).cyl(.072,.072,.217,6,2.636,-4.382,75.167);
  // Long lights in pressed guards at both shoulders of the fan.
  for(const [x,z] of [[-22.048,74.278],[-17.614,65.418],[-12.941,76.713],[-7.875,66.362],[-9.974,82.764]]) {
    g.hex(IRON).box(1.838,.134,.337,x,-3.018,z);
    for(const d of BOTH) g.hex(STEEL).box(.052,.577,.113,x+d*.759,-2.675,z);
    g.surf(S.emissive).color(2.619,1.792,.837).box(1.646,.071,.156,x,-3.099,z).surf(S.concrete);
    for(const a of [-.612,.612]) g.hex(GOLD).box(.033,.183,.28,x+a,-3.064,z);
  }
  motor(g,phone);
}
