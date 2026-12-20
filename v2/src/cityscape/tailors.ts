import type * as THREE from 'three/webgpu';
import { Geo, S, V3 } from '../look/geo';
import { AMBER, BOTH, JADE, LINEN, OXIDE, STEEL, TIMBER } from './hoist';
import type { TAILORS } from '../places/stack/market';

const BLACK = 0x162121, BRASS = 0xcd9449, CHROME = 0xbdc2b7;
const circle = 2 * Math.PI;
const loop = (f: (a:number) => THREE.Vector3, n: number) => Array.from({length:n+1}, (_,i) => f(i * circle/n));

// A cast-iron machine, with the belt and winding wheel on the buyer's
// right. The thread runs from the upright reel over the guide to the foot.
function lockstitch(g: Geo, phone: boolean) {
  g.at(.036, .921, .39);
  g.hex(BLACK).box(.79,.04,.34, .048,.023).box(.167,.353,.218, .258,.218);
  g.box(.624,.121,.193, .023,.375).box(.148,.214,.178, -.239,.313);
  g.hex(BRASS).box(.623,.018,.201, .02,.41).box(.77,.008,.345, .05,.032);
  g.hex(CHROME).cyl(.014,.014,.164,6, -.242,.053,.032);
  g.box(.064,.013,.065, -.242,.061,.047);
  g.hex(STEEL).cyl(.032,.032,.19,8,.303,.345,0,'x');
  g.hex(BLACK).tube(loop(a=>V3(.422,.345+.15*Math.cos(a),.15*Math.sin(a)),phone?10:16),.019,5);
  for (let i = 0; i < 3; i++) {
    const y=.15*Math.cos(Math.PI*i/3), z=.15*Math.sin(Math.PI*i/3);
    g.hex(BRASS).tube([V3(.422,.345-y,-z), V3(.422,.345+y,z)],.009,4);
  }
  g.hex(BRASS).cyl(.009,.009,.151,5,.194,.424,0);
  g.hex(OXIDE).cyl(.047,.047,.108,8,.194,.442,0);
  g.hex(LINEN).tube([V3(.157,.523,.019), V3(-.23,.473,.034), V3(-.238,.35,.105), V3(-.24,.061,.061)],.0029,3);
  g.pop();
}

function shears(g: Geo) {
  g.at(.22,.94,.39,.36);
  for (const d of BOTH) {
    g.hex(BLACK).tube(loop(a=>V3(.114+.059*Math.cos(a),d*.006,.052*d+.034*Math.sin(a)),10),.011,4);
    g.at(-.069, d*.005, .014*d, .22*d);
    g.hex(CHROME).box(.266,.009,.034);
    g.pop();
  }
  g.hex(BRASS).cyl(.018,.018,.023,6,.014,-.01,0);
  g.pop();
}

/** Local to a 4.5 m stall. This replaces the middle six rolls. The cloth
 * follows the rounded worktop and falls over the edge facing the aisle. */
export function sewingTable(g: Geo, work: typeof TAILORS[number]['work'], phone: boolean) {
  const sewing = work === 'sewing';
  g.hex(TIMBER).box(2.48,.392,1.08,0,.703,.03);
  g.hex(BLACK).box(2.458,.36,.031,0,.705,.579);
  for (let i = -2; i <= 2; i++) {
    g.hex(0x975531).box(.46,.28,.054,i*.482,.714,.596);
    g.hex(BRASS).box(.136,.056,.029,i*.482,.75,.631);
  }
  g.hex(0xa87142).box(2.49,.058,1.152,0,.887,.079);
  g.hex(0x432f23).box(2.459,.036,.059,0,.879,.655);
  const width = sewing ? .617 : 1.386, x = sewing ? -.26 : .14;
  g.hex(sewing ? JADE : OXIDE).surf(S.cloth).grid(phone ? 6 : 12, 10, (u, v, p) => {
    const fold = .013 * Math.sin(21*u) + .011*Math.sin(32*u + 3*v);
    const bend = Math.min(1,Math.max(0, (v-.5)*5));
    const drop = Math.max(0, v-.7);
    p.set(x + width * (u-.5), .925 - .06 * (1-Math.cos(bend*Math.PI/2))
      - (1.51 + .14*Math.sin(13*u))*drop + fold*.16, .098 + Math.min(v,.5)*1.104
        + .066*Math.sin(bend*Math.PI/2) + fold*bend);
  },width,1,true);
  g.surf(S.concrete);
  if (sewing) lockstitch(g, phone);
  else {
    shears(g);
    g.hex(LINEN).box(.096,.029,.039, -.281,.948,.32);
    g.hex(AMBER).box(.94,.016,.049, .064,.937,.565);
    for (let i = -10; i <= 10; i++) g.hex(BLACK).box(.005,.003,i%5 ? .02 : .046, .064+i*.044,.946,.559);
    g.hex(TIMBER).cyl(.064,.064,1.054,8,-.47,.993,.146,'x');
    g.hex(OXIDE).cyl(.067,.067,.959,9,-.429,.993,.146,'x');
  }
  // Spools are on steel pegs at the back, out of reach of the hand wheel.
  for (let i = 0; i < 10; i++) {
    const x = (i-4.5)*.221;
    g.hex(STEEL).cyl(.016,.016,.277,5,x,1.562,-.478,'z');
    g.hex([JADE,OXIDE,AMBER,LINEN,0x375a8a][(i+(sewing?2:0))%5]).cyl(.066,.066,.167,8,x,1.562,-.391,'z');
    g.hex(LINEN).cyl(.069,.069,.012,7,x,1.562,-.215,'z');
  }
  g.hex(STEEL).box(1.55,.043,.094,0,1.744,.26);
  g.surf(S.emissive).color(2.45,1.85,.97).box(1.46,.031,.066,0,1.708,.26);
  g.surf(S.concrete);
}
