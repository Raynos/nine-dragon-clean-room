// Taiping Ward's night desk. The shallow relief shares the shop wall's
// batch. Dimensions for the mail and key hardware come from Foundry's
// Returning Home pack (see docs/v2/astra/BUILD.md, The night desk).
import { Geo, NY, NZ, S, V3 } from '../look/geo';

const TEAK = 0x622e1c, RED = 0x9d2a1d, GOLD = 0xdca456, OLD = 0x9f6f37;
const INK = 0x171f23, JADE = 0x23605a, PAPER = 0xffdfa8;
const BOTH = [-1, 1];

// Six folded doors, each with a lip above the opening and a brass lock.
// The rear of the case is sunk into the wall to leave the walkway open.
function mail(g: Geo, phone: boolean, occupied: number) {
  g.hex(0x263b42).surf(S.paintedMetal).box(.87,.64,.098,0,0,.059,NZ);
  for (let i = 0; i < 6; i++) {
    const x = (i%3-1)*.273, y = i < 3 ? .15 : -.15;
    g.hex(i === occupied ? 0x508579 : 0x708384).surf(S.paintedMetal);
    if (phone) g.rectZ(x-.132,y-.145,x+.132,y+.145,.128);
    else g.box(.264,.29,.018,x,y,.119,NZ);
    g.hex(INK).rectZ(x-.0955,y+.062,x+.0955,y+.102,.132);
    g.hex(0xb0c0b9);
    if (phone) g.rectZ(x-.104,y+.096,x+.104,y+.118,.16);
    else g.box(.208,.022,.028,x,y+.107,.146,NZ);
    g.hex(OLD).surf(S.bareMetal).rectZ(x-.05,y-.0215,x+.05,y+.0355,.134);
    g.hex(PAPER).surf(S.paper).rectZ(x-.0435,y-.015,x+.0435,y+.029,.138);
    if (!phone) {
      g.hex(INK).rectZ(x-.028,y+.003,x+.006,y+.011,.141);
      g.hex(GOLD).surf(S.bareMetal).cyl(.015,.015,.009,7,x+.094,y-.072,.129,'z');
      g.hex(INK).rectZ(x+.091,y-.08,x+.097,y-.068,.14);
    }
    if (i === occupied) {
      g.at(x+.008,y+.071,.141,0,0,-.084);
      g.hex(PAPER).surf(S.paper).rectZ(-.077,-.085,.077,.003,.007);
      g.hex(RED).rectZ(-.071,-.079,.071,-.072,.01);
      g.hex(INK).rectZ(-.048,-.05,.006,-.044,.01).pop();
    }
  }
}

// The three fobs on alternate hooks stay legible from outside the shop.
function rack(g: Geo, phone: boolean) {
  g.hex(TEAK).surf(S.timber).box(.57,.21,.054,0,0,.032,NZ);
  g.hex(0x8a4930).box(.58,.038,.17,0,.092,.087,NZ);
  for (let i = -2; i <= 2; i++) {
    const x = i*.104;
    g.hex(GOLD).surf(S.bareMetal);
    if (phone) {
      g.rectZ(x-.011,-.058,x+.011,-.014,.169);
    } else {
      g.cyl(.022,.022,.012,8,x,-.013,.06,'z');
      g.tube([V3(x,-.013,.068),V3(x,-.03,.095),V3(x,-.066,.127),
        V3(x,-.059,.157),V3(x,-.025,.174)],.0085,4,true);
    }
    if (i%2) continue;
    if (!phone) {
      const ring = Array.from({length:9},(_,j) => V3(x+.018*Math.cos(j*Math.PI/4),-.06+.018*Math.sin(j*Math.PI/4),.165));
      g.tube(ring,.003,3);
    }
    if (phone) g.rectZ(x-.016,-.148,x+.016,-.053,.171);
    else g.hex(GOLD).box(.032,.066,.006,x,-.115,.168,NZ);
    g.hex(RED).surf(S.lacquer).rectZ(x-.013,-.128,x+.013,-.092,.174);
  }
}

export function nightDesk(g: Geo, width: number, phone: boolean) {
  const half = width/2, side = half-.632, hatch = half-1.247;
  g.hex(INK).surf(S.timber).box(width,.65,.044,0,.806,.025,NZ);
  g.hex(TEAK).box(width,1.966,.04,0,2.108,.023,NZ);
  g.hex(0x392318).rectZ(-half+.072,1.164,half-.072,2.43,.05);
  for (const d of BOTH) {
    for (const u of [hatch+.034,half-.028])
      g.hex(TEAK).surf(S.timber).box(.086,2.552,.088,u*d,1.804,.096,NZ);
    g.hex(JADE).surf(S.lacquer).rectZ(d*side-.507,.576,d*side+.507,1.035,.067);
  }
  // Warm clerestory lights above the hanging bamboo blind.
  const span = (width-.216)/8;
  for (let i = 0; i < 8; i++) {
    const x = (i-3.5)*span;
    g.color(1.51,.733,.23).surf(S.emissive).rectZ(x-span/2+.031,2.538,x+span/2-.031,2.955,.054);
    if (!phone) {
      g.hex(TEAK).surf(S.timber).rectZ(x-.019,2.54,x+.019,2.96,.078);
      g.rectZ(x-span/2,2.72,x+span/2,2.753,.078);
    }
  }
  g.hex(OLD).surf(S.bareMetal).box(width+.077,.086,.121,0,2.482,.093,NZ);
  g.hex(TEAK).surf(S.timber).box(width+.132,.102,.147,0,3.037,.084,NZ);
  // Check-in window, counter and a hanging pull cord.
  g.color(.884,.381,.096).surf(S.emissive).rectZ(-hatch,1.151,hatch,2.39,.053);
  for (let i=-2; i<=2; i++) {
    const x=i*hatch/3;
    g.hex(TEAK).surf(S.timber);
    if (phone) g.rectZ(x-.021,1.161,x+.021,2.141,.088);
    else g.box(.042,.98,.024,x,1.651,.076,NZ);
  }
  g.hex(0x9b5a28).rectZ(-hatch,2.047,hatch,2.414,.099);
  for (let i=0; i<9; i++) {
    const y = 2.058+i*.041;
    g.hex(i%3 ? 0xbc823b : 0xc5965a).rectZ(-hatch,y,hatch,y+.031,.103);
  }
  for (const d of BOTH) g.hex(0x592619).rectZ(d*hatch*.8-.018,2.05,d*hatch*.8+.018,2.419,.11);
  g.hex(RED).surf(S.lacquer).box(hatch*2,.067,.068,0,2.034,.122,NZ);
  g.hex(PAPER).surf(S.cloth).rectZ(hatch-.13,1.634,hatch-.121,2.076,.127);
  g.hex(RED).box(.033,.086,.027,hatch-.125,1.625,.127,NZ);
  g.hex(TEAK).surf(S.timber).box(width+.137,.1,.176,0,1.115,.094,NZ);
  g.hex(GOLD).surf(S.bareMetal).rectZ(-half,1.08,half,1.095,.184);
  // A second bank has mail for a different room.
  for (const i of [0,1]) {
    mail(g.at(-side,1.489+i*.647,-.008),phone,i ? 1 : 5);
    g.pop();
  }
  for (const y of [1.548,1.937,2.313]) {
    rack(g.at(side,y,0),phone);
    g.pop();
  }
  // Enamel guest books, handwritten slips, the bell and its black base.
  for (let i = 0; i < 4; i++) {
    const x = -.825+(i%2)*.038, y = 1.165+i*.067;
    g.hex(i%2 ? RED : JADE).surf(S.lacquer).box(.394,.066,.115,x,y+.033,.12,NZ);
    g.hex(PAPER).surf(S.paper).rectZ(x-.168,y+.011,x+.175,y+.053,.18);
  }
  for (let i=0; i<3; i++) {
    g.at(.583+i*.137,1.195,.087,0,0,(1-i)*.102);
    g.hex(PAPER).surf(S.paper).rectZ(-.059,0,.059,.287,0);
    g.hex(RED).rectZ(-.059,.25,.059,.268,.006);
    for (let j=0;j<4;j++) g.hex(INK).rectZ(-.04,.214-j*.036,j%2?.039:.014,.223-j*.036,.006);
    g.pop();
  }
  if (phone) {
    g.hex(INK).surf(S.lacquer).rectZ(-.178,1.165,-.03,1.191,.173);
    g.hex(GOLD).surf(S.bareMetal).lathe([[.066,0],[.056,.049],[.009,.064],[.009,.087],[0,.087]],6,-.104,1.191,.11);
    return;
  }
  g.hex(INK).surf(S.lacquer).cyl(.074,.071,.026,12,-.104,1.165,.11);
  g.hex(GOLD).surf(S.bareMetal).lathe([[.066,0],[.067,.016],[.056,.049],[.023,.063],[.009,.064],[.009,.083],[.02,.084],[.02,.091],[0,.091]],
    12,-.104,1.191,.11);
}
