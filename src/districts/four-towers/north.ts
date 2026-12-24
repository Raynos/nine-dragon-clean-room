// The third and the fourth tower, and what stands between them. The third is two thin slabs held together by a core and three rooms that hang between them like
// bridges; the fourth climbs in four steps with a cross of gold on every side, and ends in a lantern. The side one sees from the road is finished; the one to the cliff
// is a plain wall with windows on it. In the gaps live a hundred and forty people: to the road their houses show closed shutters, and above the fifth floor they stop pretending.
import type { Block } from '../../look/kit/block';
import type { Paint, Shape } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { between } from '../../look/things/make';
import { A, C, COLUMNS, D, HOUSES, ROCK } from './plan';
import { at } from './road';
import { ALABASTER, BRONZE, BULB, COVE, DOORGREEN, GLASS, GOLD, PALE, PLASTER, WALL, shaded } from './stone';
import { face, foot, roomOf, under, windows } from './tower';

const SIDES = [0, 1, 2, 3] as const, FADED: Paint = { scan: 'plain', tint: [.36, .33, .27], wet: .25, grime: .4 }, SHUTTER: Paint = { scan: 'plain', tint: [.3, .3, .25], wet: .35, grime: .25 };
/** a wall nobody comes near: flat, its windows painted on it */
function plainWall(s: Shape, half: number, floors: number, high: number, bays: number, seed: number, _fine = 0): void {
  const w = 2 * half / bays, top = floors * high; s.quad([-half, 0, 0], [half, 0, 0], [half, top, 0], [-half, top, 0], FADED);
  for (let f = 0; f < floors; f++) for (let i = 0; i < bays; i++) { const a = -half + i * w + .3, b = a + w - .6, y = f * high + .7; if (Math.sin(seed * 5.1 + f * 2.7 + Math.floor((i + f) / 2) * 4.3) > .45) s.pane({ at: [a, y, .03], wide: b - a, tall: high - 1.4, room: roomOf(seed * 97 + f * 13 + i), lit: .45 }); else s.quad([a, y, .03], [b, y, .03], [b, y + high - 1.4, .03], [a, y + high - 1.4, .03], GLASS); }
}
/** a flat roof, seen only from higher up */
const roof = (s: Shape, x: number, z: number, hx: number, hz: number, y: number): void => s.quad([x - hx, y, z + hz], [x + hx, y, z + hz], [x + hx, y, z - hz], [x - hx, y, z - hz], PALE);

function third(s: Shape): void {
  at(s, C, () => {
    foot(s, A, COLUMNS, 13, { lamps: 1 }); const y = A.sill, high = (C.podium - y) / 3;
    for (const k of SIDES) face(s, k, 13, y, () => { (k === 2 ? plainWall : windows)(s, 13, 3, high, 9, k + 51); s.box([-13.3, -.35, -.3], [13.3, .3, .3], BRONZE, { bevel: .03 }); s.box([-13.4, C.podium - y - .3, -.4], [13.4, C.podium - y + .9, .3], WALL, { bevel: .04 }); });
    roof(s, A.x, A.z, 13, 13, C.podium + .04);
    for (const [n, [off, top]] of C.slabs.entries()) {
      const m = { x: A.x + off, z: A.z }, floors = Math.round((top - C.podium) / 4.78), h = (top - C.podium) / floors, long = 12.98;
      // (their inner sides see each other across 5.6 m)
      for (const k of SIDES) { const broad = !(k % 2), half = broad ? long : C.deep, out = broad ? C.deep : long; face(s, k, out, C.podium, () => { (k === 2 || (k === 0 && n === 1) ? plainWall : windows)(s, half, floors, h, broad ? 9 : 4, k + 60 + n * 7, 2); s.box([-half - .3, top - C.podium - .3, -.4], [half + .3, top - C.podium + .8, .3], WALL, { bevel: .04 }); s.box([-half - .32, top - C.podium + .8, -.42], [half + .32, top - C.podium + .9, .34], GOLD, { skip: 'y' }); }, m); }
      roof(s, m.x, m.z, C.deep, long, top + .05);
    }
    // the core, and the rooms on either side of it: all glass, a floor and a ceiling of bronze, and light in every one of them
    for (const e of [-1, 1]) { face(s, e > 0 ? 1 : 3, 4, C.podium, () => { s.quad([-2.86, 0, 0], [2.86, 0, 0], [2.86, 86, 0], [-2.86, 86, 0], WALL); s.box([-.12, 0, 0], [.12, 86, .06], COVE, { skip: 'zyY' }); });
      for (const [i, low] of C.rooms.entries()) { const a = A.z + e * 4.1, b = A.z + e * 12.9, h = 7.6, z0 = Math.min(a, b), z1 = Math.max(a, b), x = 2.84;
        s.box([A.x - x, low, z0], [A.x + x, low + .35, z1], BRONZE, { bevel: .04 }); s.box([A.x - x, low + h - .35, z0], [A.x + x, low + h, z1], BRONZE, { bevel: .04 }); under(s, A.x - x, A.x + x, z0, z1, low + h - .37, COVE); s.quad([A.x - x, low + .36, z1], [A.x + x, low + .36, z1], [A.x + x, low + .36, z0], [A.x - x, low + .36, z0], PALE);
        face(s, e > 0 ? 1 : 3, 12.8, low + .35, () => { s.quad([-x, 0, -1.6], [x, 0, -1.6], [x, h - .7, -1.6], [-x, h - .7, -1.6], { ...ALABASTER, glow: .03 }); for (let k = 0; k <= 4; k++) { const q = -x + .06 + k * (2 * x - .12) / 4; s.box([q - .05, 0, -.1], [q + .05, h - .7, .06], i === 1 ? GOLD : BRONZE, { skip: 'yY' }); } s.box([-x, 3.3, -.08], [x, 3.42, .04], BRONZE, { skip: 'xX' }); }); } }
  });
}
function fourth(s: Shape): void {
  at(s, D, () => {
    foot(s, A, COLUMNS, 13, { lamps: 1 });
    // (the two lower bodies are the city's own and stay, since a stair climbs one side of them: ours hang before them)
    for (const [n, [q, y0, y1]] of D.bodies.entries()) { const half = q + .42, floors = Math.round((y1 - y0) / 4.75), high = y1 - y0;
      for (const k of n < 2 ? ([0, 1, 3] as const) : SIDES) face(s, k, half, y0, () => {
        (k === 2 ? plainWall : windows)(s, half, floors, high / floors, n < 2 ? 8 : 7, k + 70 + n * 5, n ? 0 : 5); s.box([-half - .3, -.35, -.3], [half + .3, .3, .35], BRONZE, { bevel: .03 }); s.box([-half - .3, high - .3, -.4], [half + .3, high + .9, .3], WALL, { bevel: .04 });
        for (const e of [-1, 1]) s.tube([[-e * (half - .1), .4, .32], [e * (half - .1), high - .4, .32]], .17, GOLD, 6); s.box([-.5, high / 2 - .5, .2], [.5, high / 2 + .5, .55], GOLD, { bevel: .06 });
      });
      roof(s, A.x, A.z, half, half, y1 + .06); }
    // a cage of gold round the wind mill, open to all sides: the cinema on the roof is in it (../mill-roofs, which has its posts as solids: CAGE)
    for (const k of SIDES) face(s, k, 6, 453, () => { for (const x of [-6, -2, 2, 6]) s.box([x - .1, 0, 0], [x + .1, 6.8, .3], GOLD, { skip: 'yY' }); s.box([-6.5, 6.6, -.5], [6.5, 7.2, .5], GOLD, { bevel: .05 }); });
  });
}
/** closed shutters in rows, all of one pale colour, and nobody at them; from the sixth floor on windows, pipes and what has been washed */
function houses(b: Block): void {
  const s = b.walls; for (const [n, { x0, x1, z0, z1, top, front }] of HOUSES.entries()) {
    const r = dice(811 + n), x = (x0 + x1) / 2, z = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2, high = 3.05;
    s.box([x0, ROCK, z0], [x1, 344.6, z1], FADED, { skip: 'y' }); s.box([x0 + .04, 344.6, z0 + .04], [x1 - .04, top, z1 - .04], PLASTER, { skip: 'y' }); s.box([x0 - .08, 344.4, z0 - .08], [x1 + .08, 344.9, z1 + .08], WALL, { bevel: .03 }); s.box([x0 - .05, top - .1, z0 - .05], [x1 + .05, top + .8, z1 + .05], PLASTER, { bevel: .02 });
    for (const k of front ? ([0, 1, 3] as const) : ([1, 3] as const)) face(s, k, k ? hz : hx, ROCK, () => { const half = (k ? hx : hz) - .5, bays = Math.max(2, Math.round(half * 2 / 1.75)), w = half * 2 / bays;
      for (let f = 1; ROCK + (f + 1) * high < top; f++) for (let i = 0; i < bays; i++) { const c = -half + (i + .5) * w, y = f * high + .75, up = ROCK + f * high > 344.6;
        if (!up) { s.box([c - .46, y, -.02], [c + .46, y + 1.55, .05], SHUTTER, { skip: 'z', bevel: .01 }); s.box([c - .012, y, .05], [c + .012, y + 1.55, .056], DOORGREEN, { skip: 'z' }); s.box([c - .56, y - .1, -.02], [c + .56, y - .02, .13], WALL, { skip: 'z' }); continue; }
        const lit = r() < .42; if (lit) s.pane({ at: [c - .5, y, .02], wide: 1, tall: 1.3, room: roomOf(n * 211 + k * 53 + f * 11 + i), lit: .45 }); else s.quad([c - .5, y, .02], [c + .5, y, .02], [c + .5, y + 1.3, .02], [c - .5, y + 1.3, .02], GLASS); s.box([c - .03, y, .02], [c + .03, y + 1.3, .05], DOORGREEN, { skip: 'z' }); s.box([c - .6, y - .08, -.02], [c + .6, y, .16], PLASTER, { skip: 'z' });
        if (k === 0 && r() < .5) { const wash: Paint = { scan: 'plain', tint: ([[.62, .6, .55], [.4, .12, .1], [.2, .3, .28], [.6, .5, .3]] as const)[Math.floor(r() * 4)]!, wet: .1 }, l = between(r, .5, .95); s.tube([[c - .5, y - .02, .02], [c - .5, y - .02, .75]], .012, DOORGREEN, 4); s.tube([[c + .5, y - .02, .02], [c + .5, y - .02, .75]], .012, DOORGREEN, 4); for (const q of [.4, .7]) s.box([c - .42, y - l, q], [c + .36, y - .02, q + .015], wash); } }
      // to the road: a door as green as the other one, and one shutter that somebody has left open
      if (k === 0) { s.box([-.5, .1, -.02], [.5, 2.2, .04], { scan: 'plain', tint: [.05, .12, .09], wet: .6, grime: .3 }, { skip: 'z', bevel: .01 }); s.box([-.62, 2.2, -.02], [.62, 2.34, .3], WALL, { skip: 'z' }); s.lamp({ at: [0, 2.1, .6], colour: BULB, power: 14, reach: 4, kind: 'lamp' }); }
    }, { x, z });
    if (front) { b.draw('pipes', [x0 - .02, ROCK + .1, z0 + 6.2 + n], -90, { seed: 5 + n, high: 22 }); shaded(b.leaves, () => { b.draw('climber', [x0 - .02, 344.8, z1 - 1.1], -90, { seed: 4 + n, wide: 1.6, high: 3.4 }); }); }
  }
  // between the third tower and the house after it a hand's width of dark: a wall closes it to the road
  s.box([136.3, ROCK, -200.1], [136.6, ROCK + 3.4, -197.2], WALL, { skip: 'y' }); s.box([136.24, ROCK + 3.4, -200.1], [136.66, ROCK + 3.52, -197.2], WALL, { bevel: .02 });
  s.box([136.3, ROCK, -167.2], [136.6, ROCK + 3.4, -165.6], WALL, { skip: 'y' });
}
export function north(b: Block): void { third(b.walls); fourth(b.walls); houses(b); }
