// Workshop pieces for the incidents. A moving part has its pivot at its axle or eye.
import { P } from '../../look/hall/paints';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { hash2 } from '../../core/rng';

export type Draw = (s: Shape) => void;
const iron: Paint = { ...P.iron, tint: [0.48, 0.5, 0.53] };
const gold: Paint = { scan: 'plain', tint: [0.62, 0.315, 0.074], metal: 0.52, wet: 0.42 };
const chalk: Paint = { scan: 'plain', tint: [0.79, 0.72, 0.56], grime: 0.19 };
const rope: Paint = { ...P.planks, tint: [0.96, 0.72, 0.42] };
const red: Paint = { ...P.red, tint: [1.25, 0.57, 0.48] };
const core: Paint = { scan: 'plain', tint: [3, 2.05, 1.05], glow: 0.8 };
const edge: Paint = { scan: 'plain', tint: [1.2, 0.58, 0.19], glow: 0.26 };
const black: Paint = { scan: 'plain', tint: [0.035, 0.031, 0.046] };
const strip = (s: Shape, x: number, y: number, l: number, i: number) => {
  const join = 0.13 + hash2(i, 7) * 0.09, middle = 0.45 + hash2(i, 8) * 0.3;
  const lengths = [0, join, ...(hash2(i, 9) < 0.6 ? [middle] : []), 1];
  for (let n = 1; n < lengths.length; n++) {
    const wood: Paint = { ...P.planks, tint: [0.73 + 0.32 * hash2(i, n), 0.75, 0.58] };
    s.box([x, y, (lengths[n - 1]! - 0.5) * l], [x + 0.193, y + 0.012, (lengths[n]! - 0.5) * l - 0.006], wood);
  }
};
function hoop(s: Shape, radius: number, y: number, width: number, paint: Paint, z = 0): void {
  s.tube(Array.from({ length: 21 }, (_, i): V3 => [Math.cos(i * Math.PI / 10) * radius, y + Math.sin(i * Math.PI / 10) * radius, z]), width, paint, 6);
}
export const lamp = (lit: boolean): Draw => s => {
  s.tube([[0, 0, 0], [0, 0.075, 0]], 0.148, iron, 10, true);
  s.tube([[0, 0.07, 0], [0, 0.12, 0]], 0.123, gold, 10, true);
  s.tube([[0, 0.11, 0], [0, 0.34, 0]], 0.104, lit ? edge : black, 10);
  s.tube([[0, 0.16, 0], [0, 0.31, 0]], 0.111, lit ? core : iron, 10);
  s.tube([[0, 0.34, 0], [0, 0.38, 0]], 0.142, iron, 10, true);
  for (const d of [-1, 1]) s.tube([[d * 0.126, 0.05, 0], [d * 0.126, 0.38, 0], [0, 0.52, 0]], 0.012, gold, 5);
};
export const tick: Draw = s => {
  s.at([-0.19, 0, 0], -42, () => s.box([-0.08, 0, -0.18], [0.08, 0.02, 0.3], chalk));
  s.at([0.13, 0, 0.03], 36, () => s.box([-0.08, 0, -0.42], [0.08, 0.02, 0.31], chalk));
};
export const boat = (i: number): Draw => s => {
  s.box([-0.72, -0.4, -1.86], [0.72, -0.02, 1.86], P.wood, { bevel: 0.1 });
  for (let n = 0; n < 7; n++) strip(s, -0.7 + n * 0.2, -0.02, 3.65, n + i * 9);
  for (const k of [-1, 1]) {
    s.box([k * 0.71 - 0.06, -0.25, -1.97], [k * 0.71 + 0.06, 0.35, 1.95], i % 2 ? red : P.teal, { bevel: 0.022 });
    s.tube([[k * 0.71, 0.37, -2.08], [k * 0.71, 0.34, 1.9], [0, 0.58, 2.58]], 0.057, gold, 6);
    s.tube([[k * 0.68, 0.14, -1.45], [0, 2.5, 0], [k * 0.68, 0.14, 1.45]], 0.027, rope, 6);
    s.box([-0.7, 0.08, k * 1.6], [0.7, 0.19, k * 1.6 + 0.22], P.wood);
    for (const z of [-0.85, 0.55]) s.tube([[k * 0.61, 0, z], [k * 0.61, 1.53, z]], 0.034, P.wood, 6);
  }
  s.box([-0.81, 1.51, -1.15], [0.81, 1.6, 0.81], i % 3 ? P.roof : red, { bevel: 0.028 });
  s.at([0.23, 0.23, -0.64], 0, () => lamp(true)(s));
  if (i === 2) for (const x of [-0.33, -0.06, 0.23]) s.tube([[x, 0.18, 1.72], [x, 0.27, 1.72]], 0.115, chalk, 10, true);
};
export const ladder: Draw = s => {
  for (const x of [-0.35, 0.35]) s.tube([[x, 0, 0], [x, 5.4, -0.64]], 0.051, P.wood, 6);
  for (let i = 1; i < 16; i++) s.tube([[-0.35, i * 0.33, i * -0.039], [0.35, i * 0.33, i * -0.039]], 0.03, rope, 5);
};
export const dockCrane: Draw = s => {
  // A timber mast and a pair of tied stays. The line from the outer eye to the painter moves with each pull.
  s.tube([[-4.1, -.25, 0], [-4.1, 16.68, 0]], .148, P.wood, 8, true);
  s.tube([[-4.62, 16.28, 0], [.24, 16.28, 0]], .128, iron, 7);
  s.tube([[-4.1, 11.22, 0], [-.43, 16.29, 0]], .08, P.wood, 7);
  for (const sign of [-1, 1]) {
    s.tube([[-3.67, 0, sign * 1.36], [-4.1, 6.82, 0]], .059, iron, 6);
    s.tube([[-3.67, -.05, sign * 1.36], [-3.67, .15, sign * 1.36]], .135, gold, 8, true);
  }
  for (const h of [.13, 1.1, 6.8, 11.24, 16.21]) s.tube([[-4.1, h - .06, 0], [-4.1, h + .06, 0]], .156, gold, 8);
  s.tube([[0, 16.21, -.19], [0, 16.21, .19]], .18, gold, 9, true);
};
export const painter: Draw = s => s.tube([[0, 0, 0], [0, 1, 0]], .036, rope, 6);
export const wheel: Draw = s => {
  hoop(s, 0.48, 0, 0.05, P.wood);
  for (let i = 0; i < 8; ++i) {
    const t = i * Math.PI / 4;
    s.tube([[0, 0, 0], [Math.cos(t) * 0.59, Math.sin(t) * 0.59, 0]], 0.026, i % 2 ? gold : iron, 6);
  }
  s.tube([[0, 0, -0.21], [0, 0, 0.13]], 0.102, iron, 12, true);
  s.tube([[0.48, 0, 0], [0.48, 0, 0.2]], 0.052, red, 7, true);
};
export const post = (bright: boolean): Draw => s => {
  s.tube([[0, 0, 0], [0, 1.15, 0]], 0.092, P.wood, 8, true);
  for (const h of [0.12, 0.92, 1.09]) s.tube([[0, h - 0.035, 0], [0, h + 0.035, 0]], 0.098, gold, 8, true);
  s.tube([[-0.22, 0.98, 0.1], [0.22, 0.98, 0.1]], 0.044, iron, 7, true);
  for (let i = 0; i < 3; ++i) s.tube([[-0.16, 0.85, 0.12], [0.13, 0.85 + i * 0.044, 0.11], [0.13, 0.89 + i * 0.044, -0.08], [-0.15, 0.87, -0.08], [-0.16, 0.85, 0.12]], 0.024, bright ? red : rope, 5);
};
export const line = (bright: boolean): Draw => s => {
  s.tube([[0, 0, 0], [0, -0.2, 1.65], [0, -0.23, 3.25], [0, 0, 5]], 0.046, bright ? red : rope, 6);
};
export const hooks: Draw = s => {
  for (const y of [0.34, 1.95]) for (const z of [-0.85, 0.85]) {
    s.box([-0.035, y - 0.13, z - 0.14], [0.035, y + 0.13, z + 0.14], iron);
    s.tube([[0, y, z], [0.26, y, z], [0.27, y + 0.15, z]], 0.048, gold, 8, true);
  }
};
export const register: Draw = s => {
  // Two volumes on a dock crate. Six rows and the red binding face the clerk.
  s.box([-.36,0,-.24],[.36,.69,.24],P.planks,{bevel:.025});
  for (const y of [.07,.59]) s.box([-.375,y,-.25],[.375,y+.045,.25],iron);
  s.box([-.335,.693,-.214],[.335,.721,.214],red,{bevel:.01});
  for (const x of [-.16,.16]) {
    s.box([x-.147,.715,-.195],[x+.147,.758,.195],chalk);
    for (let i=0; i<6; i++) {
      const z=-.15+i*.054;
      s.box([x-.12,.759,z],[x-.09,.762,z+.022],red);
      s.box([x-.07,.759,z],[x+.065+.045*hash2(i,3),.762,z+.008],black);
    }
  }
  s.tube([[-.002,.746,-.195],[-.002,.746,.195]],.013,rope,6);
};
const payBox = (loaded: boolean): Draw => s => {
  s.box([-0.68, 0, -0.45], [0.68, 0.1, 0.45], iron);
  if (loaded) {
    s.box([-0.52, 0.11, -0.34], [0.52, 0.7, 0.34], red, { bevel: 0.04 });
    for (const x of [-0.38, 0.38]) s.box([x - 0.044, 0.095, -0.36], [x + 0.044, 0.72, 0.36], gold);
  }
  for (let i = 0; i < 8; i++) for (const d of [-1, 1]) s.tube([[-0.63 + i * 0.18, 0, d * 0.43], [-0.63 + i * 0.18, 0.96, d * 0.43]], 0.023, iron, 5);
  s.box([-0.69, 0.95, -0.47], [0.69, 1.02, 0.47], iron);
  s.tube([[-0.64, 1, 0], [0, 1.65, 0], [0.64, 1, 0]], 0.03, rope, 6);
  hoop(s, 0.115, 1.74, 0.035, gold);
};
export const cage = payBox(true), emptyCage = payBox(false);
export const cover: Draw = s => {
  s.box([-0.32, 0, -0.54], [0.32, 1.52, 0.54], P.planks, { bevel: 0.025 });
  for (const y of [0.06, 1.45]) s.box([-0.34, y, -0.57], [0.34, y + 0.054, 0.57], iron);
  for (const x of [-0.3, 0.3]) s.tube([[x, 0.14, -0.52], [x, 1.42, 0.52]], 0.047, gold, 5);
};
export const coats = (sale: boolean): Draw => s => {
  s.tube([[-1, 0, 0], [-1, 1.75, 0], [1, 1.75, 0], [1, 0, 0]], 0.036, iron, 6);
  for (const x of [-0.65, 0, 0.65]) {
    s.tube([[x, 1.76, 0], [x, 1.42, 0]], 0.017, gold, 6);
    s.box([x - 0.2, 0.47, -0.06], [x + 0.2, 1.51, 0.06], P.teal, { bevel: 0.03 });
    s.tube([[x - 0.28, 0.98, 0.09], [x - 0.24, 1.45, 0], [x + 0.24, 1.45, 0], [x + 0.29, 0.98, 0.09]], 0.078, P.wood, 6);
    if (sale) s.box([x - 0.09, 1.15, 0.057], [x + 0.1, 1.4, 0.073], chalk);
  }
};
export const mast: Draw = s => {
  for (const x of [-1, 1]) s.tube([[x * 1.8, 0, 0], [0, 8.4, 0]], 0.145, iron, 7, true);
  for (let i = 0; i < 6; i++) {
    const k = 1.77 - i * 0.24;
    s.tube([[-k, i * 1.1, 0], [k, i * 1.1, 0]], 0.09, P.wood, 6);
  }
  s.tube([[0, 8.35, -0.15], [0, 8.35, 1.25]], 0.3, gold, 10, true);
};
export const blades = (count: number): Draw => s => {
  s.tube([[0, 0, -0.2], [0, 0, 0.21]], 0.52, iron, 12, true);
  for (let i = 0; i < count; i++) {
    const t = i * 2 * Math.PI / count, a = Math.sin(t), b = Math.cos(t);
    const p = (u: number, v: number): V3 => [a * u + b * v, b * u - a * v, 0];
    s.tube([p(0.14, 0), p(6.65, 0)], 0.115, P.wood, 7);
    for (let n = 0; n < 4; n++) {
      const h = 2.4 + n * 1.01, w = -0.96 + n * 0.1;
      const a = p(h, 0), b = p(h + 0.94, 0), c = p(h + 0.94, w), d = p(h, w);
      s.quad(a, b, c, d, n === 3 ? red : chalk);
      s.quad(d, c, b, a, n === 3 ? red : chalk);
    }
  }
};
export const flag: Draw = s => {
  s.box([-0.03, 0, -0.02], [2.3, 1.38, 0.015], red);
  s.tube([[0, 0, 0], [0, 1.55, 0]], 0.056, gold, 6);
};
/** The bridge and the market approach the same isolator from opposite sides.
 * The casting on the lid repeats its mark for someone standing over it. */
function raised(s: Shape, shape: number, lid: boolean): void {
  const p = (x:number,y:number,d:number): V3 => lid ? [x,1.093+d,y] : [x,.735+y,.164+d];
  if (shape===0) s.box(p(-.04,-.137,0), p(.04,.137,.043),chalk,{ bevel:.008 });
  else if (shape===1) {
    for (const x of [-.083,.083]) s.tube([p(x,0,0),p(x,0,.052)],.06,chalk,10,true);
  } else {
    const ring = Array.from({ length:17 },(_,i) => p(.108*Math.cos(i*Math.PI/8),.108*Math.sin(i*Math.PI/8),.018));
    s.tube(ring,.024,chalk,6);
  }
}
function plate(s: Shape, shape: number): void {
  s.box([-.191,.54,.134],[.191,.93,.165],black,{ bevel:.009 });
  for (const x of [-.155,.155]) for (const y of [.575,.895]) {
    s.tube([[x,y,.162],[x,y,.178]],.012,gold,5,true);
  }
  raised(s,shape,false);
}
export const pattern = (shape: number): Draw => s => {
  s.box([-.208,.52,-.14],[.208,.95,.14],gold,{ bevel:.021 });
  for (const yaw of [0,180]) s.at([0,0,0],yaw,()=>{
    plate(s,shape);
    for (const x of [-.14,.14]) s.tube([[x,.93,.135],[x,.997,.111],[x,.964,.055]],.012,rope,5);
  });
};
export const switchbox = (shape: number, lit: boolean): Draw => s => {
  s.box([-.22,0,-.14],[.22,1.02,.14],iron,{ bevel:.028 });
  s.box([-.24,1,-.17],[.24,1.08,.18],red);
  s.box([-.196,1.079,-.149],[.196,1.094,.149],black,{ bevel:.005 });
  raised(s,shape,true);
  for (const yaw of [0,180]) s.at([0,0,0],yaw,()=>{
    plate(s,shape);
    const y = lit ? .43 : .28;
    s.tube([[-.164,.36,.128],[-.164,y,.227],[.164,y,.227],[.164,.36,.128]],.031,gold,7,true);
    if (lit) s.box([-.13,.94,.139],[.13,.99,.158],core);
  });
};
export const meal: Draw = s => {
  s.box([-0.7, 0, -0.28], [0.7, 0.61, 0.28], P.wood, { bevel: 0.024 });
  for (const x of [-0.37, 0, 0.37]) {
    s.tube([[x, 0.61, 0], [x, 0.72, 0]], 0.126, chalk, 10, true);
    s.tube([[x, 0.716, 0], [x, 0.727, 0]], 0.099, edge, 10, true);
  }
};

/** An iron davit over the gorge. Two triangular stays take the weight out to the eye of a suspended hull. */
export const davit = (drop: number): Draw => s => {
  const high = Math.max(3.02, drop + 1.82);
  s.tube([[-2.12, drop - .33, 0], [-2.12, high, 0], [.27, high, 0]], .078, iron, 7);
  for (const sign of [-1, 1]) {
    s.tube([[-2.08, drop, sign * .53], [-2.12, high - 1, 0], [-.38, high, 0]], .042, gold, 6);
    s.box([-2.26, drop - .27, sign * .53 - .11], [-1.95, drop + .032, sign * .53 + .11], iron);
  }
  s.tube([[0, 2.48, 0], [0, high + .03, 0]], .037, rope, 6);
  s.tube([[0, high - .075, -.13], [0, high - .075, .13]], .134, gold, 10, true);
};
export const pails = (redTin: boolean, pair: boolean): Draw => s => {
  for (const x of pair ? [-.35, .35] : [0]) {
    s.tube([[x, 0, 0], [x, .38, 0]], .19, redTin ? red : iron, 10, true);
    s.tube([[x, .374, 0], [x, .39, 0]], .199, gold, 10, true);
    s.tube([[x, .388, 0], [x, .399, 0]], .172, black, 10, true);
    s.tube([[x - .19, .31, 0], [x - .15, .58, 0], [x + .15, .58, 0], [x + .19, .31, 0]], .019, rope, 6);
  }
  if (pair) s.tube([[-.71, .53, .03], [0, .59, .03], [.71, .53, .03]], .054, P.wood, 6, true);
};
export const flagPost: Draw = s => {
  post(true)(s);
  s.at([0, 1.08, 0], 0, () => flag(s));
};

export const pennant: Draw = s => {
  // The lamp below hides the first 40 cm of the pole. Cloth must read in the unlit street.
  s.tube([[0,-.11,0],[0,.87,0]],.018,gold,6,true);
  const vermilion: Paint = { scan:'plain', tint:[.97,.046,.018], wet:.14, grime:.12 };
  const flap = (a: V3,b: V3,c: V3,d: V3,paint: Paint) => { s.quad(a,b,c,d,paint); s.quad(d,c,b,a,paint); };
  for (const [x,u,z,w,p] of [[0,.135,0,.055,vermilion],[.135,.205,.055,.048,chalk],[.205,.38,.048,-.03,vermilion]] as const) {
    const low = .45 - .12*x, end = .45 - .12*u;
    flap([x,low,z],[u,end,w],[u,end+.36,w],[x,low+.36,z],p);
  }
  for (const y of [.46,.79]) s.tube([[-.02,y,0],[.08,y+.02,.036]],.012,chalk,5);
  flap([.38,.595,-.03],[.55,.68,.024],[.56,.79,.03],[.38,.764,-.03],vermilion);
  flap([.38,.404,-.03],[.56,.38,.03],[.55,.46,.024],[.38,.595,-.03],vermilion);
  s.tube([[0,.81,0],[.135,.794,.055],[.205,.786,.048],[.38,.764,-.03],[.56,.79,.03]],.009,chalk,5);
  s.tube([[.56,.38,.03],[.38,.404,-.03],[.205,.426,.048],[.135,.434,.055],[0,.45,0]],.009,chalk,5);
};
export const freightLines: Draw = s => {
  for (const z of [-.21, .21]) s.tube([[0, -.38, z], [0, 38.49, z]], .027, rope, 6);
  for (const high of [0, 17.5, 35]) {
    s.tube([[-1.55, high - .3, -.41], [-1.55, high + 3.55, -.41], [.17, high + 3.55, -.41]], .063, iron, 7);
    s.tube([[-1.55, high, -.42], [-.06, high + 3.53, -.42]], .043, P.wood, 6);
    s.tube([[0, high + 3.39, -.49], [0, high + 3.39, .37]], .15, gold, 10, true);
    for (const h of [.1, .85, 1.36]) s.tube([[-1.55, high + h, -.41], [-1.55, high + h + .09, -.41]], .086, h > 1 ? chalk : gold, 6);
  }
};
export const freightBasket: Draw = s => {
  s.tube([[0, 0, 0], [0, .06, 0]], .28, P.wood, 10, true);
  for (let n = 0; n < 10; n++) {
    const t = n * Math.PI / 5, x = Math.sin(t) * .25, z = Math.cos(t) * .25;
    s.tube([[x, .05, z], [x, .49, z]], .022, n % 2 ? gold : P.wood, 5);
  }
  for (const y of [.06, .44]) s.tube([[0, y, 0], [0, y + .048, 0]], .28, y > .1 ? chalk : gold, 10);
  s.at([0, .06, 0], 0, () => lamp(true)(s));
  for (const z of [-.21, .21]) s.tube([[-.24, .45, 0], [0, .98, z], [.24, .45, 0]], .024, rope, 5);
};
export const loop = (band: boolean): Draw => s => {
  hoop(s, .205, 0, .043, band ? chalk : gold);
  s.tube([[0, -.4, 0], [0, -.21, 0]], .039, rope, 5);
  if (band) for (const i of [-1, 0, 1]) s.box([i * .085 - .022, .151, -.05], [i * .085 + .022, .256, .05], chalk);
};
