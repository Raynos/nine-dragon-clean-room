// How each of the round tower's upper galleries lives: wire drawers at 100 m, bell tuners at 120, the beds of the night shift at 142, and pigeons and beans in the light at 164. All of it stands with its back to
// the shops, so that between it and the rail there is room to pass and to fight.
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { turned } from '../../look/things/make';
import { TOWER } from '../tower-rail';
import { on } from './where';

const RAD = Math.PI / 180, IRON: Paint = { scan: 'metal-flaking', tint: [.42, .3, .24], wet: .5, grime: .9 }, CAST: Paint = { scan: 'metal-flaking', tint: [.3, .42, .36], wet: .5, grime: .6 }, COPPER: Paint = { scan: 'plain', tint: [.62, .26, .12], metal: .85, wet: .6, grime: .3 }, BRONZE: Paint = { scan: 'plain', tint: [.5, .35, .15], metal: .85, wet: .5, grime: .35 };
const WOOD: Paint = { scan: 'wood-planks', tint: [1.1, .8, .54], wet: .3, grime: .6 }, DARK: Paint = { scan: 'wood-planks', tint: [.46, .3, .2], wet: .4, grime: .7 }, RED: Paint = { scan: 'plaster-pink', tint: [1.05, .18, .11], wet: .6, grime: .6 }, CLOTH = (tint: readonly [number, number, number]): Paint => ({ scan: 'plaster-pink', tint: [tint[0] * 1.9, tint[1] * 1.9, tint[2] * 1.9], wet: .1, grime: .15 }), PALE: Paint = { scan: 'plaster-pink', tint: [.95, .92, .84], wet: .2, grime: .5 };

/** what stands there: its gallery, degrees, how far out, half its width and depth, its height, and how it is drawn (its front looks along +z of its own, to the tower's middle) */
interface Thing { y: number; deg: number; r: number; hx: number; hz: number; high: number; draw(b: Block, seed: number): void }

/* 100 m: wire. Reels, and a bench on which a rod is drawn thin; the wires go over the rail and right across the tower to dry (`strung`) */
function reel(s: Shape, x: number, z: number, y: number, big: number, full: number): void { const h = big * 1.05, w = big * full; turned(s, [x, y, z], [[0, 0], [big, 0], [big, .05], [w, .07], [w, h - .07], [big, h - .05], [big, h], [.09, h], [.09, h - .03], [0, h - .03]], WOOD, 18, { paints: [WOOD, WOOD, WOOD, COPPER, WOOD, WOOD, WOOD, IRON, IRON] }); }
const reels = (many: number) => (b: Block, seed: number): void => { const r = dice(seed), s = b.walls; for (let i = 0; i < many; i++) { const big = .4 + r() * .14, x = (i - (many - 1) / 2) * 1.08; reel(s, x, -.05, 0, big, .66 + r() * .2); if (r() < .7) reel(s, x + (r() - .5) * .1, -.05, big * 1.05, big * .82, .7 + r() * .16); } };
function bench(b: Block): void {
  const s = b.walls; for (const x of [-1.25, 1.25]) for (const z of [-.28, .28]) s.box([x - .06, 0, z - .06], [x + .06, .72, z + .06], CAST, { bevel: .015 }); s.box([-1.5, .72, -.4], [1.5, .82, .4], CAST, { bevel: .02 }); s.box([-.06, .82, -.26], [.06, 1.3, .26], IRON, { bevel: .02 }); for (const z of [-.15, 0, .15]) s.tube([[-.08, 1.06, z], [.08, 1.06, z]], .035, BRONZE, 8, true);
  for (const [x, big] of [[-1, .3], [.95, .38]] as const) turned(s, [x, .82, 0], [[0, 0], [big + .07, 0], [big + .07, .04], [big, .06], [big, .34], [big + .07, .36], [big + .07, .4], [.06, .4], [.06, .56], [0, .56]], COPPER, 20, { paints: [CAST, CAST, CAST, COPPER, CAST, CAST, CAST, IRON, IRON] });
  s.tube([[-.98, 1.06, .3], [-.06, 1.06, .02], [.95, 1.04, .38]], .012, COPPER, 5); s.tube([[.95, 1.38, 0], [1.3, 1.42, .2]], .022, IRON, 6, true); s.tube([[1.3, 1.42, .2], [1.3, 1.6, .2]], .03, WOOD, 6, true);
}
/** wires from rail to rail, over where no stair is: from, to (degrees) */ const WIRES: readonly (readonly [number, number])[] = [[196, 318], [200, 314.5], [204, 311], [208, 307.5], [212, 304], [216, 300.5], [220, 297]];
function strung(s: Shape): void {
  for (const [i, [a, c]] of WIRES.entries()) { const p = on(a, TOWER.rail + .1, 101.3), q = on(c, TOWER.rail + .1, 101.3), sag = .7 + (i % 3) * .16; s.tube(Array.from({ length: 15 }, (_, k): V3 => { const t = k / 14; return [p.x + (q.x - p.x) * t, 101.3 - Math.sin(t * Math.PI) * sag, p.z + (q.z - p.z) * t]; }), .014, COPPER, 4); }
  for (const [lo, hi] of [[194, 222], [295, 320]] as const) { s.tube(Array.from({ length: 7 }, (_, i): V3 => { const { x, y, z } = on(lo + (hi - lo) * i / 6, TOWER.rail + .1, 101.3); return [x, y, z]; }), .04, IRON, 6, true); for (let i = 0; i < 7; i++) { const { x, z } = on(lo + (hi - lo) * i / 6, TOWER.rail + .1, 0); s.tube([[x, 101.06, z], [x, 101.3, z]], .02, IRON, 5); } }
}

/* 120 m: bells. Cast below in the Foundry, tuned here, from as small as a cup to taller than he is */
function bell(s: Shape, x: number, y: number, z: number, h: number): void {
  const r = h * .4; turned(s, [x, y, z], [[r * .86, .02], [r, 0], [r * .97, h * .1], [r * .84, h * .4], [r * .78, h * .74], [r * .6, h * .9], [r * .2, h * .95], [0, h * .95]], BRONZE, Math.round(14 + h * 14)); for (const q of [.2, .52, .72]) s.tube(Array.from({ length: 15 }, (_, i): V3 => { const w = r * (q < .3 ? .945 : q < .6 ? .83 : .795); return [x + Math.sin(i / 14 * 6.2832) * w, y + h * q, z + Math.cos(i / 14 * 6.2832) * w]; }), h * .012, BRONZE, 5);
  s.tube([[x - r * .16, y + h * .93, z], [x, y + h * 1.1, z], [x + r * .16, y + h * .93, z]], h * .035, BRONZE, 6);
}
function chime(b: Block, seed: number): void {
  const s = b.walls, sizes = seed % 2 ? [.34, .42, .52, .64, .8] : [.8, .62, .5, .4, .32]; for (const x of [-1.6, 1.6]) { s.box([x - .08, 0, -.08], [x + .08, 2.3, .08], RED, { bevel: .02 }); s.box([x - .12, 0, -.34], [x + .12, .12, .34], DARK, { bevel: .02 }); } s.box([-1.85, 2.22, -.09], [1.85, 2.4, .09], RED, { bevel: .03 }); for (const e of [-1, 1]) s.box([e * 1.85 - .05, 2.18, -.12], [e * 1.85 + .05, 2.5, .12], BRONZE, { bevel: .03 });
  let x = -1.32; for (const h of sizes) { x += h * .4; s.tube([[x, 2.22, 0], [x, 2 - .04, 0]], .014, IRON, 4); bell(s, x, 2 - h * 1.1, 0, h); x += h * .4 + .07; }
}
function great(b: Block): void {
  const s = b.walls; for (const x of [-1.15, 1.15]) for (const z of [-.5, .5]) s.tube([[x, 0, z], [x * .82, 2.75, z * .3]], .085, RED, 8, true); s.box([-1.25, 2.68, -.14], [1.25, 2.92, .14], RED, { bevel: .04 }); s.tube([[0, 2.68, 0], [0, 2.4, 0]], .05, IRON, 6); bell(s, 0, .42, 0, 1.8);
  s.lamp({ at: [-.4, 1.7, 1.5], colour: [1, .7, .34], power: 20, reach: 6, kind: 'lamp' });
  // the log it is struck with, on two ropes
  for (const x of [.95, 1.62]) s.tube([[x, 2.75, .02], [x, 1.02, .02]], .014, DARK, 4); s.tube([[.84, 1, .02], [1.8, 1, .02]], .08, WOOD, 9, true); for (const x of [.95, 1.62]) s.tube([[x - .03, 1, .02], [x + .03, 1, .02]], .09, IRON, 9);
}

/* 142 m: whoever works at night sleeps here by day, three over one another, behind a curtain */
const COLOURS = [[.24, .36, .62], [.62, .2, .18], [.22, .46, .4], [.74, .56, .24], [.46, .32, .56], [.6, .58, .52]] as const;
function bunk(b: Block, seed: number): void {
  const s = b.walls, r = dice(seed); for (const x of [-1.02, 1.02]) for (const z of [-.4, .4]) s.box([x - .035, 0, z - .035], [x + .035, 2.45, z + .035], CAST, { bevel: .01 }); for (const z of [-.4, .4]) s.box([-1.02, 2.4, z - .03], [1.02, 2.46, z + .03], CAST);
  for (const [i, y] of [.34, 1.06, 1.78].entries()) {
    const a = COLOURS[Math.floor(r() * 6)]!, d = 1 + r() * .3, down = r() < .34; s.box([-1, y - .06, -.4], [1, y, .4], WOOD, { bevel: .01 }); s.box([-.97, y, -.36], [.97, y + .1, .36], PALE, { bevel: .035 }); s.box([-.95, y + .1, -.24], [-.6, y + .2, .24], PALE, { bevel: .05 });
    if (down) s.box([-.5, y + .09, -.38], [.96, y + .24, .39], CLOTH([a[0] * d, a[1] * d, a[2] * d]), { bevel: .06 }); else { s.box([-.36, y + .09, -.38], [.96, y + .15, .39], CLOTH([a[0] * d, a[1] * d, a[2] * d]), { bevel: .025 }); s.box([-.5, y + .1, -.38], [-.24, y + .2, .39], CLOTH([a[0] * d * .8, a[1] * d * .8, a[2] * d * .8]), { bevel: .04 }); }
    // its curtain, drawn as far as he who sleeps there likes
    const c = COLOURS[(Math.floor(r() * 5) + i) % 6]!, to = down ? .96 : -.5 + r() * .5, n = Math.max(4, Math.round((to + .98) / .09)); s.tube([[-1, y + .64, .43], [1, y + .64, .43]], .01, IRON, 4); for (let k = 0; k < n; k++) { const x = -.98 + (to + .98) * k / n; s.box([x, y + .02, .425 + (k % 2) * .022], [x + (to + .98) / n + .004, y + .63, .437 + (k % 2) * .022], CLOTH([c[0] * (.8 + (k % 2) * .2), c[1] * (.8 + (k % 2) * .2), c[2] * (.8 + (k % 2) * .2)])); }
  }
  // a night lamp at its head
  if (seed % 2) { turned(s, [-1.02, 2.3, .56], [[.05, 0], [.1, .05], [.1, .2], [.04, .25]], { scan: 'plain', tint: [.5, .72, 1], glow: .7 }, 8); s.tube([[-1.02, 2.5, .4], [-1.02, 2.6, .56], [-1.02, 2.54, .56]], .012, IRON, 4); s.lamp({ at: [-.7, 2, 1.1], colour: [.62, .78, 1], power: 18, reach: 6, kind: 'lamp' }); }
  for (let y = .3; y < 2.3; y += .3) s.tube([[.72, y, .47], [.98, y, .47]], .014, IRON, 4); for (const x of [.72, .98]) s.tube([[x, .05, .47], [x, 2.4, .47]], .018, IRON, 5); s.box([-.7, 0, .5], [-.44, .09, .74], DARK, { bevel: .03 }); s.box([-.38, 0, .52], [-.12, .09, .76], DARK, { bevel: .03 });
}

/* 164 m: morning. Pigeon lofts, and boxes of beans */
function loft(b: Block, seed: number): void {
  const s = b.walls, green: Paint = { scan: 'wood-planks', tint: seed % 2 ? [.4, .78, .66] : [1.05, .82, .42], wet: .2, grime: .5 }, HOLE: Paint = { scan: 'plain', tint: [.03, .025, .02] }; for (const x of [-.8, .8]) for (const z of [-.26, .26]) s.box([x - .045, 0, z - .045], [x + .045, .82, z + .045], DARK);
  s.box([-1, .8, -.38], [1, 2.02, .36], green, { bevel: .02 }); for (const y of [.98, 1.38, 1.76]) { s.box([-1.02, y - .14, .36], [1.02, y - .11, .5], WOOD, { bevel: .006 }); for (let i = 0; i < 5; i++) { const x = -.78 + i * .39; s.at([x, y, .362], 0, () => turnedDisc(s, HOLE)); } }
  s.box([-1.12, 2.02, -.5], [1.12, 2.08, .56], RED, { bevel: .015 }); s.box([-1.06, 2.08, -.42], [1.06, 2.13, .46], RED, { bevel: .015 }); const r = dice(seed); for (let i = 0; i < 6; i++) { const y = [.89, 1.29, 1.67, 2.13][Math.floor(r() * 4)]!, x = -.85 + r() * 1.7; pigeon(s, x, y, .43, r() * 360, r); }
}
const turnedDisc = (s: Shape, paint: Paint): void => { s.tube([[0, 0, 0], [0, 0, .006]], .085, paint, 12, true); };
export function pigeon(s: Shape, x: number, y: number, z: number, deg: number, r: () => number): void {
  const g = .5 + r() * .5, body: Paint = { scan: 'plain', tint: [g * .8, g * .84, g * .95] }, neck: Paint = { scan: 'plain', tint: [.16, .34, .3] }; s.at([x, y, z], deg, () => { s.tube([[0, .08, -.15], [0, .1, -.06], [0, .13, .05], [0, .19, .09]], .05, body, 7, true); s.tube([[0, .17, .085], [0, .235, .1]], .032, neck, 6, true); s.box([-.006, .222, .125], [.006, .234, .16], WOOD); s.box([-.03, .07, -.25], [.03, .085, -.13], body); for (const e of [-.018, .018]) s.tube([[e, 0, .01], [e, .07, 0]], .006, RED, 4); });
}
function beans(b: Block, seed: number): void { const s = b.walls; s.box([-1.1, 0, -.3], [1.1, .46, .3], DARK, { bevel: .02 }); s.box([-1.03, .4, -.24], [1.03, .47, .24], { scan: 'concrete-dark', tint: [.6, .44, .32], wet: .6 }); for (const x of [-1, 0, 1]) s.tube([[x, .4, -.24], [x, 2.2, -.24]], .018, WOOD, 5); for (const y of [1.3, 2.18]) s.tube([[-1.06, y, -.24], [1.06, y, -.24]], .014, WOOD, 5); b.draw('climber', [-.5, 2.2, -.2], 0, { seed, wide: 1.1, high: 1.7 }); b.draw('climber', [.55, 2.2, -.2], 0, { seed: seed + 1, wide: 1.1, high: 1.6 }); }

const R = 24.05, row = (y: number, hx: number, hz: number, high: number, draw: Thing['draw'], ...degs: readonly number[]): Thing[] => degs.map((deg) => ({ y, deg, r: R, hx, hz, high, draw }));
export const THINGS: readonly Thing[] = [
  ...row(100, 1.65, .5, 1, reels(3), 172, 233, 322), ...row(100, 1.1, .5, 1, reels(2), 80, 20), ...row(100, 1.5, .42, 1.3, bench, 206, 308),
  ...row(120, 1.9, .34, 2.4, chime, 225, 268, 150, 30), ...row(120, 1.3, .6, 2.8, great, 185),
  ...row(142, 1.06, .48, 2.45, bunk, 40, 47, 80, 87, 285, 292, 325, 332, 218),
  ...row(164, 1.1, .45, 2.1, loft, 210, 262, 318), ...row(164, 1.1, .3, 1.2, beans, 105, 113, 150, 236, 290, 340),
];
export function live(b: Block): void { for (const [i, { y, deg, r, draw }] of THINGS.entries()) { const p = on(deg, r, y); b.at([p.x, p.y, p.z], deg + 180, () => { draw(b, 700 + i * 7); }); } strung(b.walls); }
export const liveSolids = (): Solid[] => THINGS.map(({ y, deg, r, hx, hz, high }): Solid => ({ tone: 'wall', ...on(deg, r, y + high / 2), hx, hy: high / 2, hz, rot: { x: 0, y: Math.sin(deg * RAD / 2), z: 0, w: Math.cos(deg * RAD / 2) } }));
