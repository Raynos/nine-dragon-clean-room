// The Works under the residential street. Repeated cast frames keep the
// roof trusses, circulating mains and shop signs on real brackets.
import { Geo, S, V3 } from '../look/geo';
import { SQUARE_Y as F } from '../ground/atlas';
import { AMBER, BOTH, CIRCLE, JADE, LINEN, STEEL } from './hoist';
import { wheel } from './pressure';
import { ivy } from './yard';

const LO = F - 44, HIGH = F - 35, PI = Math.PI;
const INK = 0x242827, PIPE = 0x922d1b, BRASS = 0xb6884b, OLD = 0x64452f;

function lintel(g: Geo,x: number,y: number,z: number,w: number,yaw: number,head: number) {
  g.at(x,y,z,yaw);
  g.hex(INK).box(w+.183,w*.25+.177,.209,0,0,-.112);
  g.hex(BRASS).box(w+.369,.114,.319,0,w*.125+.089,-.114);
  for (const d of BOTH) {
    const u = w*.371*d;
    g.hex(STEEL).post(.071,head,.071,u,0,-.139);
    g.hex(STEEL).box(.397,.108,.498,u,head,-.139);
    g.hex(BRASS).tube([V3(u,.296,-.139),V3(u-d*.745,1.361,-.139)],.037);
    g.hex(INK).box(.81,.106,.219,u,.174+w*.125,.053);
    g.surf(S.emissive).color(1.644,.961,.233).box(.659,.028,.151,u,.115+w*.125,.072).surf(S.concrete);
  }
  g.pop();
}

export function pipeGate(g: Geo,phone: boolean) {
  lintel(g,-66.437,LO+3.884,-10.071,4.137,PI,2.36);
  lintel(g,-38.521,LO+3.57,17.411,5.196,PI,2.073);
  lintel(g,-26.637,LO+3.628,21.421,5.157,PI,2.691);
  lintel(g,-42,LO+9.883,-37.493,2.357,0,1.012);
  lintel(g,-10.297,HIGH+3.621,53,4.813,-PI/2,2.152);
  // The route down from Laundry Deck passes a run of service panels,
  // fire isolators and cooling fans. The kick plates follow the slope.
  for (let i=0; i<3; i++) {
    const z = -10.717 - .822 * i, r = i ? .246 : .451, y = LO+18.244+i*.611;
    g.hex([PIPE,AMBER,JADE][i]).tube([V3(-22.759,y-.135,z),V3(-22.069,y+.19,z),
      V3(-21.687,y+.684,z),V3(-21.302,y+1.11,z),V3(-19.11,y+1.11,z)],r,10);
    g.hex(STEEL).cyl(r+.091,r+.091,.154,9,-19.179,y+1.11,z,'x');
    g.hex(INK).cyl(.131,.131,3.977,6,-19.117,y+.982,z);
  }
  const pitch = Math.atan(.35);
  g.at(-62,LO,-14.5,0,0,pitch);
  for (let n=0;n<18;n++) {
    const x = (n+.5)*2.35;
    for (const d of BOTH) {
      g.hex(STEEL).box(2.342,.067,.314,x,.048,d*3.939);
      g.hex(n%2 ? AMBER : INK).box(.926,.038,.184,x,.109,d*3.94);
    }
    if (n === 8 || n === 9) continue;
    g.hex(OLD).box(2.311,.174,.147,x,.928,-4.372);
    g.hex(PIPE).box(2.326,.116,.126,x,1.221,-4.275);
    g.hex(BRASS).box(.078,.489,.187,x+1.114,1.079,-4.29);
    g.hex(STEEL).post(.237,4.468,.238,x+1.116,.837,-4.221);
    if (!(n%3)) {
      g.hex(BRASS).box(1.086,1.194,.291,x,2.269,-4.237);
      g.hex(STEEL).box(.968,1.051,.063,x,2.269,-4.071);
      for (let j=0;j<6;j++) g.hex(INK).box(.664,.073,.061,x,2.592-j*.128,-4.026);
    }
  }
  g.pop();
  for (const z of [-16.997,-10.026,-1.148,7.237,15.628]) {
    g.hex(INK).box(8.929,.242,.22,-66.497,LO+6.231,z);
    g.hex(BRASS).box(8.934,.062,.261,-66.497,LO+6.069,z);
    for (const s of BOTH) {
      g.hex(STEEL).tube([V3(-66.5+s*4.217,LO+5.12,z),V3(-66.5+s*3.04,LO+6.197,z)],.093,6);
      if (phone && z>1) continue;
      g.surf(S.emissive).color(1.842,.873,.246).box(1.038,.091,.171,-66.5+s*2.211,LO+6.003,z).surf(S.concrete);
    }
  }
  // A collar at the return-line leak pulses in step with the branch
  // above the service gallery. The other end reaches the family room.
  g.at(-43,LO,13.218);
  g.hex(INK).cyl(.332,.271,.139,10);
  for (let i=0;i<6;i++) {
    g.hex(BRASS).cyl(.226,.226,.051,10,0,.17+i*.537);
    g.surf(S.gold).color(.139,1.067,1.451).cyl(.208,.208,.111,10,0,.244+i*.536).surf(S.concrete);
  }
  g.hex(INK).cyl(.206,.149,.21,10,0,1.313,.091,'z');
  g.hex(LINEN).cyl(.116,.116,.03,12,0,1.313,.305,'z');
  g.hex(PIPE).box(.11,.023,.017,.041,1.313,.339);
  g.pop();
  for (const [x,z] of [[-44.698,17.427],[-38.45,17.404],[-34.378,17.383]]) {
    g.hex(BRASS).cyl(.185,.185,2.387,10,x,LO,z);
    g.hex(PIPE).cyl(.269,.269,.227,10,x,LO+1.771,z);
  }
  g.hex(STEEL).tube([V3(-49.45,LO+2.549,18.876),V3(-45.61,LO+2.549,18.876),
    V3(-44.623,LO+2.528,17.427),V3(-34.45,LO+2.528,17.427),V3(-33.288,LO+2.134,17.936)],.156,9);
  for (const x of [-48.94,-44.13,-39.54,-34.06]) {
    g.hex(BRASS).tube([V3(x,LO+2.283,18.48),V3(x,LO+5.667,18.48),V3(x,LO+5.667,19.89)],.058,7);
  }
  g.hex(INK).box(17.431,.184,.192,-41.467,LO+5.669,17.513);
  for (const d of BOTH) {
    g.hex(INK).box(.142,.124,1.611,-38.522+d*1.931,LO+5.668,18.184);
    ivy(g,-42+d*3.031,LO+10.849,-37.835,1.937,1.942,phone);
  }
}

// Compression frames and return mains. Leave the western cross-corridor,
// the gallery jet and the fall toward the outer stair completely clear.
export function compression(g:Geo,phone:boolean) {
  for (let i=0;i<6;i++) {
    const z = 23.613 + i*5.024;
    g.hex(STEEL).box(27.421,.336,.299,-30,LO+12.827,z);
    for (const x of [-43.627,-16.382]) {
      const d = x < -30 ? 1 : -1;
      g.hex(INK).post(.336,6.351,.341,x,LO,z);
      g.hex(PIPE).post(.398,1.137,.471,x,LO,z);
      g.hex(BRASS).box(.432,.117,.51,x,LO+1.072,z);
      g.hex(STEEL).tube([V3(x,LO+9.672,z),V3(x+d*3.114,LO+12.776,z)],.145,6);
      g.hex(INK).box(.279,.647,.718,x+d*.227,LO+4.369,z);
      g.surf(S.emissive).color(2.14,.996,.258).box(.103,.382,.456,x+d*.378,LO+4.331,z).surf(S.concrete);
    }
  }
  for (let i=0;i<3;i++) {
    const y = LO+3.763+i*.571;
    g.hex([JADE,PIPE,BRASS][i]).tube([V3(-43.441,y,37.91),V3(-43.441,y,24.147),V3(-43.181,y,22.94),
      V3(-41.718,y,22.381),V3(-30.492,y,22.381),V3(-29.293,LO+5.929+i*.534,22.381),
      V3(-23.42,LO+5.929+i*.534,22.381),V3(-22.354,y,22.381),V3(-17.984,y,22.381)],.193,9);
    g.hex(i===1 ? PIPE : STEEL).tube([V3(-17.889,y,22.38),V3(-16.501,y,23.892),
      V3(-16.501,y,47.814),V3(-17.633,y,49.553),V3(-28.77,y,49.553)],.176,8);
  }
  // A row of mechanical shut-offs glowing at the feet of the western columns.
  for (const z of [29.58,34.451,37.22]) {
    g.at(-43.77,LO,z,PI/2);
    g.hex(JADE).post(1.874,2.713,.239);
    g.hex(INK).box(1.668,1.809,.084,0,1.5,.13);
    g.hex(BRASS).cyl(.677,.674,.112,17,0,1.512,.16,'z');
    g.hex(STEEL).cyl(.606,.612,.06,17,0,1.512,.282,'z');
    g.at(0,1.512,.394);wheel(g,.485,PIPE);g.pop();
    for (const d of BOTH) g.surf(S.emissive).color(.068,1.114,.762).box(.064,1.279,.056,d*.744,1.479,.193).surf(S.concrete);
    g.pop();
  }
  for (const [x,z] of [[-41.681,26.913],[-38.192,38.628],[-18.541,35.339]]) {
    const y = LO+11.547;
    g.hex(INK).tube([V3(x-1.326,y,z),V3(x-.516,y-1.813,z),V3(x+.516,y-1.813,z),V3(x+1.326,y,z)],.027,5);
    g.hex(INK).box(2.493,.177,.445,x,y-1.813,z);
    g.surf(S.emissive).color(.72,1.843,1.719).box(2.191,.094,.287,x,y-1.931,z).surf(S.concrete);
  }
  // Two rows of stringers carry the long flight from above the Works.
  for (const z of [45.759,49.242]) {
    g.hex(PIPE).tube([V3(-41.391,LO-.427,z),V3(-21.426,HIGH-.497,z),V3(-16.378,HIGH-.497,z)],.171,8);
    for(let i=0;i<4;i++) {
      const x=-38.788+4.712*i,h=(x+42)*.45-.536;
      g.hex(STEEL).post(.276,h,.231,x,LO,z);
      g.hex(BRASS).box(.354,.184,.277,x,LO+h*.761,z);
    }
  }
  const face = -21.947;
  for (const z of [24.946,29.518,34.09,38.662,47.806]) {
    g.hex(STEEL).box(5.82,.28,.292,-19.038,HIGH-.522,z);
    g.hex(INK).tube([V3(-16.409,HIGH-4.641,z),V3(face+.781,HIGH-.489,z)],.184,7);
    g.hex(PIPE).box(.212,.438,.426,face,HIGH-.379,z);
    g.surf(S.emissive).color(.239,1.931,1.679).box(.082,.174,.258,face-.139,HIGH-.37,z).surf(S.concrete);
  }
  for (let i=0;i<4;i++) {
    const x=-37.16+i*3.211;
    if (!phone) ivy(g,x,LO+8.921,22.406,2.382,1.994,phone);
  }
  // A recessed apron at the steam chimney and a guide up the landing.
  for (const d of BOTH) {
    g.hex(PIPE).cyl(.145,.145,4.684,7,-21.728,HIGH-4.817,43.2+d*1.932);
    g.surf(S.emissive).color(.281,1.639,1.58).cyl(.153,.153,1.273,7,-21.728,HIGH-1.824,43.2+d*1.932).surf(S.concrete);
  }
}

export function patchwork(g:Geo,phone:boolean) {
  // The main runs on hangers over the lower maintenance pass. The
  // lift station mouths are all on the outside of the support ribs.
  for (const x of [-8.813,5.603,26.471,42.279]) {
    g.hex(INK).box(.361,.281,6.279,x,HIGH+5.361,53);
    for (const d of BOTH) {
      g.hex(BRASS).box(.413,.343,.427,x,HIGH+5.364,53+d*2.761);
      g.hex(STEEL).tube([V3(x,HIGH+5.443,53+d*2.756),V3(x,HIGH+10.143,53+d*3.578)],.087,6);
      g.surf(S.emissive).color(1.987,.731,.166).box(.193,.081,1.831,x,HIGH+5.197,53+d*1.65).surf(S.concrete);
    }
  }
  for (const d of BOTH) {
    g.hex(PIPE).cyl(.289,.289,56.109,10,-10.021,HIGH+5.849,53+d*2.073,'x');
    g.hex(BRASS).cyl(.146,.146,56.195,8,-10.04,HIGH+6.187,53+d*1.714,'x');
    for (let j=0;j<16;j++) {
      const x = -9.674+j*3.676;
      g.hex(STEEL).cyl(.391,.39,.143,9,x,HIGH+5.849,53+d*2.073,'x');
      if (!phone) g.hex(BRASS).cyl(.409,.409,.032,9,x+.039,HIGH+5.849,53+d*2.073,'x');
    }
  }
  for(const x of [7.673,24.396]) {
      g.hex(STEEL).cyl(3.488,3.513,.091,23,x-.071,HIGH-3.966,53,'x');
      g.hex(INK).cyl(3.192,3.23,.143,23,x-.092,HIGH-3.966,53,'x');
      for (let i=0; i<24; i++) {
        const a=i*CIRCLE/24;
        g.hex(BRASS).cyl(.104,.104,.241,6,x-.121,HIGH-3.966+Math.sin(a)*3.337,53+Math.cos(a)*3.337,'x');
      }
  }
  // Salt-stained skid plates edged with fasteners, packed around the jets.
  for (let i=0;i<34;i++) {
    const x=-9.281+i*1.644;
    for (const d of BOTH) {
      g.hex(INK).box(1.594,.024,.38,x,HIGH+.029,53+d*1.977);
      for (let j=0;j<5;j++) g.hex(STEEL).box(.143,.036,.319,x-.643+j*.31,HIGH+.034,53+d*1.977);
      g.hex(BRASS).box(1.583,.013,.064,x,HIGH+.028,53+d*1.728);
    }
    if ((x > 14 && x < 17.77) || (x > 33.281 && x < 36.821)) continue;
    g.hex(OLD).box(.037,.017,3.477,x,HIGH+.022,53);
    if (i%5===2) for (const d of BOTH) {
      g.at(x,HIGH+.03,53+d*.378,0,0,0);
      g.hex(AMBER).tube([V3(-.227,0,d*.273),V3(.159,0,-d*.369)],.037,5);
      g.pop();
    }
  }
}
