// Hum Street's first street, built along +x from the bridge with +z out over the drop (where.ts turns it into the city): the deck and
// its needles, twelve open workshops, the homes over them, the cables under the next rib, and the railing with all that stands at it.
import { climber } from '../../look/green/plants';
import type { Block } from '../../look/kit/block';
import { wallWith } from '../../look/parts/parts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { facade } from '../../look/street/dress';
import { LOOKS, sizeOf } from '../../look/things/all';
import { BLACK, BRASS, CHINA, COLD, COPPER, DARK, ENAMEL, GREEN, GREY, INOX, IRON, LIVE, PLANK, RUBBER, RUST, WARM, WOOD, WORN_INOX, battery, between, bulb, can, coil, dial, dyed, edgeRail, fanHead, flatIron, houseMeter, leads, live, liveRow, motor, p, painted, pick, plain, radio, set, switchboard, tableLamp, trough, wire, work, workLamp, worn } from './made';
import { END_STOPS, ends, grating } from './ends';
import type { PrintName } from './prints';
import { BAYS, EDGE, HALVES, LINK, NEEDLES, RAILS, STEPS, type Trade } from './where';

/** the workshops: how high they are, how deep, and where their counters end */
const HIGH = 3.2, DEEP = 3.3, LIP = .06;
const DECK: Paint = p('concrete-stained', [.62, .63, .64], { wet: .6, grime: .8 }), SLAB: Paint = p('concrete-dark', [.72, .74, .76], { wet: .3, grime: .9 }), PATH: Paint = p('concrete-plain', [.5, .5, .5], { wet: .75, grime: .55 });
const WALLS: Record<Trade, Paint> = {
  battery: p('concrete-stained', [.6, .66, .6], { grime: .9 }), radio: p('plaster-teal', [.9, .95, .9], { grime: .7 }), fan: p('plaster-mossy', [.95, .95, .85], { grime: .6 }), lamp: p('plaster-pink', [.9, .8, .72], { grime: .6 }), food: p('tile-white', [.92, .95, .86], { wet: .4, grime: .7 }), meter: p('concrete-plain', [.8, .84, .8], { grime: .6 }),
  cable: p('concrete-dark', [1, 1, 1], { grime: .8 }), iron: p('plaster-mossy', [.8, .85, .9], { grime: .8 }), motor: p('concrete-stained', [.75, .72, .66], { grime: 1 }), sets: p('plaster-teal', [.7, .8, 1], { grime: .7 }), boards: p('tile-white', [.8, .88, .84], { wet: .4, grime: .6 }), wu: p('plaster-mossy', [1, 1, .92], { grime: .6 }),
};
/** a sign: which, its middle, the turn; `both`: it is seen from both sides */
export interface Asked { name: PrintName; at: V3; turn: number; both?: boolean }
export const SIGNS: readonly Asked[] = [
  { name: 'battery', at: [1, 3.62, .1], turn: 0 }, { name: 'radio', at: [4.15, 3.62, .16], turn: 0 }, { name: 'fan', at: [7.2, 3.35, .95], turn: 90, both: true }, { name: 'lamp', at: [12.5, 4.1, .16], turn: 0 }, { name: 'bulb', at: [10.55, 3.3, .85], turn: 90, both: true }, { name: 'noodles', at: [16.7, 3.62, .16], turn: 0 },
  { name: 'meter', at: [20.9, 3.78, .16], turn: 0 }, { name: 'wire', at: [24.05, 3.5, .16], turn: 0 }, { name: 'motor', at: [32.8, 3.8, .16], turn: 0 }, { name: 'sets', at: [37, 3.62, .16], turn: 0 }, { name: 'motor', at: [30.75, 3.45, 1], turn: 90, both: true },
  { name: 'bolt', at: [.35, 4.45, 1.9], turn: 270, both: true }, { name: 'bolt', at: [41.2, 4.2, .16], turn: 0 }, { name: 'line', at: [2, 1.75, .02], turn: 0 }, { name: 'rubber', at: [43.32, 1.8, .02], turn: 0 }, { name: 'wet', at: [18.72, 1.7, .02], turn: 0 }, { name: 'line', at: [30.72, 1.75, .02], turn: 0 },
  { name: 'live', at: [35.02, 1.7, .02], turn: 0 }, { name: 'danger', at: [39, 1.85, .02], turn: 0 }, { name: 'danger', at: [21.6, .98, 3.05], turn: 180 }, { name: 'live', at: [24.92, 1.65, .02], turn: 0 }, /* on the bare end wall, to be read from the landing */ { name: 'radio', at: [-.05, 2.75, -1.6], turn: 270 }, { name: 'danger', at: [-.05, 1.6, -.5], turn: 270 },
];
const thing = (s: Shape, name: string, at: V3, turn: number, seed: number): void => { const l = LOOKS.find((q) => q.name === name); if (!l) throw new Error(`there is no ${name}`); s.at(at, turn, () => l.draw(s, dice(seed), sizeOf(l))); };

// ---- the deck

function deck(b: Block, wet: Shape): void {
  const s = b.walls, r = dice(606);
  for (const h of HALVES) {
    const n = Math.round((h.to - h.from) / 2.1), step = (h.to - h.from) / n; for (let i = 0; i < n; i++) for (const [z0, z1, paint] of [[LIP - DEEP, .22, SLAB], [.22, 1.42, DECK], [1.42, 2.7, PATH], [2.7, EDGE, DECK]] as const) { const k = .82 + r() * .36, x = h.from + i * step; wet.quad([x, .004, z1], [x + step, .004, z1], [x + step, .004, z0], [x, .004, z0], { ...paint, tint: paint.tint!.map((v) => v * k) as unknown as V3, wet: (paint.wet ?? .5) * (.7 + r() * .5) }, { u0: x, v0: z0 }); }
    s.box([h.from, -.62, -DEEP - .9], [h.to, -.002, EDGE], SLAB, { skip: 'Y' }); s.box([h.from, -.5, EDGE], [h.to, -.1, EDGE + .1], RUST, { bevel: .01 }); s.box([h.from, -.52, EDGE], [h.to, -.46, EDGE + .2], RUST); s.box([h.from, -.12, EDGE], [h.to, -.06, EDGE + .2], RUST);
    // under the next rib: its slab as one sees it from below, with the ribs of the tin it was cast on
    s.quad([h.from, h.over - .02, -DEEP - .9], [h.to, h.over - .02, -DEEP - .9], [h.to, h.over - .02, 3.4], [h.from, h.over - .02, 3.4], p('roof-tin', [.5, .52, .55], { grime: 1 }), { normal: [0, -1, 0] });
    s.at([h.from + .1, 0, .82], 0, () => liveRow(wet, s, h.to - h.from - .2));
  }
  for (const x of NEEDLES) {
    const over = x < 26 ? 6.92 : 7.38, foot: V3 = [x, .8, -4.85], head: V3 = [x, over - .85, 2.15];
    s.box([x - .44, -1.52, -8], [x + .44, -.6, EDGE + .12], IRON, { skip: 'z' }); for (const y of [-1.52, -.66]) s.box([x - .5, y, -8], [x + .5, y + .07, EDGE + .14], RUST, { skip: 'z' });
    s.box([x - .44, over - .92, -8], [x + .44, over + .02, 3.28], IRON, { skip: 'zY' }); s.box([x - .5, over - .95, -8], [x + .5, over - .88, 3.3], RUST, { skip: 'z' });
    s.sweep([[-.42, -.47], [.42, -.47], [.42, -.4], [.1, -.36], [.1, .36], [.42, .4], [.42, .47], [-.42, .47], [-.42, .4], [-.1, .36], [-.1, -.36], [-.42, -.4]], [foot, head], RUST, { closed: true, ends: true }); s.box([x - .46, over - 1.35, 1.7], [x + .46, over - .9, 2.6], IRON, { bevel: .02 });
    for (const [dx, dz] of [[-.3, 1.85], [.3, 1.85], [-.3, 2.45], [.3, 2.45]] as const) can(s, [x + dx, over - 1.39, dz], .035, .05, INOX, 6);
  }
  // the way over the gap: gratings on two beams, a rail on either side, and light from below between the bars
  grating(s, LINK, 2, [LINK.from, LINK.to]);
}

// ---- the workshops

/** boards along the back wall or a side, full of what `put` lays on them */
function shelves(s: Shape, x0: number, x1: number, z: number, ys: readonly number[], deep: number, step: number, put: (i: number, high: number) => void, board: Paint = PLANK): void {
  ys.forEach((y, j) => { const high = (ys[j + 1] ?? HIGH - .15) - y - .05; s.box([x0, y - .03, z], [x1, y, z + deep], board); for (let x = x0 + .25; x < x1; x += 1.2) s.tube([[x, y - .03, z + deep * .85], [x, y - .24, z + .01]], .012, IRON, 4); const n = Math.max(1, Math.floor((x1 - x0) / step)); for (let i = 0; i < n; i++) s.at([x0 + (i + .5) * (x1 - x0) / n, y, z + deep / 2], 0, () => put(j * 17 + i, high)); });
}
/** a counter towards the street, with a front of its own */
function counter(s: Shape, x0: number, x1: number, front: Paint, top: Paint, high = .95): void { s.box([x0, .08, -.58], [x1, high - .05, LIP - .05], front, { skip: 'y' }); s.box([x0 + .03, 0, -.52], [x1 - .03, .08, -.02], DARK, { skip: 'y' }); worn(s, [x0 - .03, high - .05, -.64], [x1 + .03, high, LIP], top, WORN_INOX, .012); s.box([x0, high - .16, LIP - .05], [x1, high - .12, LIP - .035], WORN_INOX); }
const BROKEN = (s: Shape, r: () => number): void => { const k = r(); if (k < .5) radio(s, r, false); else if (k < .75) motor(s, r, between(r, .07, .11), true); else s.at([0, .16, 0], 0, () => fanHead(s, [0, 0, 0], .15, { blades: 3, bare: true })); };

const SHOPS: Record<Trade, (b: Block, x0: number, x1: number, r: () => number) => void> = {
  // cells on charge, a row of red lamps, and acid jars
  battery(b, x0, x1, r) {
    const s = b.walls; shelves(s, x0 + .1, x1 - .1, -1.55, [.55, 1.05, 1.55, 2.05], .42, .36, (i) => { battery(s, r); if (i % 2 === 0) live(s, [.09, .22, -.02]); if (i % 3 === 0) wire(s, [-.1, .25, .04], [.26, .25, .04], .06, .006, plain([.4, .03, .02]), 4); }, IRON); counter(s, x0 + .08, x1 - .5, GREEN, DARK, .9); s.at([x0 + .5, .9, -.25], 8, () => battery(s, r)); s.at([x0 + .95, .9, -.3], -12, () => battery(s, r));
    // what one sees first of the whole street, from the landing: reels of wire, a small motor taken apart, pliers and a driver
    const q = dice(66); coil(s, [x0 + .22, .905, -.2], .085, COPPER); coil(s, [x0 + 1.25, .905, -.22], .1, RUBBER); s.at([x0 + 1.24, .97, -.2], 40, () => motor(s, q, .085, true)); s.at([x0 + .72, .905, -.1], 25, () => { s.box([-.09, 0, -.008], [.03, .014, .008], INOX); s.box([.03, 0, -.014], [.12, .024, .014], plain([.45, .06, .03], { wet: .7 }), { bevel: .005 }); }); dial(s, [x0 + .5, 2.55, -1.5], .13, .6, true); dial(s, [x0 + 1, 2.55, -1.5], .13, .4, true); trough(s, [(x0 + x1) / 2, 2.85, -.7], 1.1, 24, [.7, 1, .82]);
  },
  // the repair counter: radios to the ceiling, one of them always between two stations
  radio(b, x0, x1, r) {
    const s = b.walls; shelves(s, x0 + .12, x1 - .12, -DEEP + .04, [1.35, 1.82, 2.28, 2.74], .34, .42, () => radio(s, r)); counter(s, x0 + .15, x1 - .95, p('wood-dark', [1.8, 1.1, .8], { grime: .5, wet: .3 }), WOOD);
    for (const [x, on] of [[.5, true], [1.15, false]] as const) s.at([x0 + x, .95, -.3], x * 9 - 12, () => radio(s, r, on)); s.at([x0 + 1.95, .95, -.26], 0, () => work(s, r, .9, 0, 0)); s.at([x0 + .02, 0, -1.7], 90, () => shelves(s, -.9, .8, .1, [.9, 1.4, 1.9, 2.4], .3, .42, () => radio(s, r)));
    for (let i = 0; i < 6; i++) s.at([x1 - .17, 1.3 + (i % 3) * .5, -.45 - Math.floor(i / 3) * .5], -90, () => { coil(s, [0, 0, .02], .15, pick(r, [COPPER, RUBBER, plain([.4, .05, .03]), plain([.05, .12, .3])]), true); s.tube([[0, .17, -.1], [0, .15, .1]], .008, IRON, 4); }); workLamp(s, [x0 + 1.4, HIGH, -.55], 1.05, { power: 38 }); workLamp(s, [x0 + 2.6, HIGH, -2.7], 1.35, { power: 24, colour: COLD });
  },
  // fans in rows on the walls, and one that always runs (moving.ts turns it)
  fan(b, x0, x1, r) {
    const s = b.walls, hues = [painted([.1, .22, .2]), painted([.3, .3, .26]), painted([.3, .07, .05]), painted([.08, .16, .3]), CHINA]; for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) fanHead(s, [x0 + .5 + i * .78, 1.25 + j * .66, -DEEP + .32], between(r, .2, .29), { blades: 3 + (i + j) % 3, paint: pick(r, hues), turn: r() * 6 });
    s.box([x0 + .1, .5, -DEEP + .04], [x1 - .1, .54, -DEEP + .7], PLANK); for (let i = 0; i < 5; i++) s.at([x0 + .5 + i * .76, .54, -DEEP + .38], r() * 40 - 20, () => { if (i % 2) motor(s, r, .12); else for (let k = 0; k < 4; k++) s.at([0, k * .035, 0], k * 25, () => s.tube([[-.22, .02, 0], [.22, .02, 0]], .02, pick(r, hues), 5, true)); });
    counter(s, x0 + 1, x1 - .15, painted([.1, .2, .24], { grime: .8 }), WORN_INOX); s.at([x0 + 1.5, .95, -.28], 15, () => { can(s, [0, 0, 0], .13, .03, hues[0]!, 12); s.tube([[0, .03, 0], [0, .3, -.08]], .014, INOX, 6); fanHead(s, [0, .42, 0], .2, { blades: 4, paint: hues[0]!, bent: true }); }); s.at([x0 + 2.4, .95, -.3], -8, () => motor(s, r, .1, true)); s.at([x0 + 3.2, .95, -.28], 0, () => work(s, r, .8, 0, 0));
    for (const [x, z, q] of [[.42, -.8, .32], [.5, -1.6, .28]] as const) { can(s, [x0 + x, 0, z], .2, .04, GREY, 14); s.tube([[x0 + x, .04, z], [x0 + x, 1.1, z - .1]], .016, INOX, 7); fanHead(s, [x0 + x, 1.28, z], q, { blades: 4, paint: pick(r, hues) }); } workLamp(s, [x0 + 2.3, HIGH, -.6], 1, { power: 36 }); trough(s, [x0 + 2, 2.95, -2.4], 1.8, 26);
  },
  // the brightest front of the street: lamps on every board, bulbs on every cord
  lamp(b, x0, x1, r) {
    const s = b.walls, tints: readonly V3[] = [[1, .66, .3], [1, .42, .2], [.95, .8, .5], [.5, .85, .6], [1, .3, .3], [.5, .7, 1]]; shelves(s, x0 + .12, x1 - .12, -DEEP + .04, [.5, 1.05, 1.6, 2.15, 2.68], .36, .4, (i) => tableLamp(s, r, i % 5 !== 2, pick(r, tints))); counter(s, x0 + .15, x1 - .9, p('wood-planks', [1.4, 1, .7], { grime: .5 }), WOOD, .9);
    for (let i = 0; i < 7; i++) s.at([x0 + .4 + i * .42, .9, -.3 + (i % 2) * .08], i * 40, () => { if (i % 3 === 1) { s.box([-.14, 0, -.1], [.14, .14, .1], PLANK); for (let k = 0; k < 6; k++) bulb(s, [-.1 + (k % 3) * .1, .14, -.045 + Math.floor(k / 3) * .09], .035, k === i % 6 ? .8 : 0); } else tableLamp(s, r, i % 2 === 0, pick(r, tints)); });
    for (let i = 0; i < 13; i++) { const x = x0 + .4 + (i * 1.37 % (x1 - x0 - .8)), z = -.35 - (i * .61 % 1.9), y = 1.95 + r() * .75; wire(s, [x, HIGH, z], [x, y + .22, z], 0, .005, BLACK, 1); if (i % 3 === 2) workLamp(s, [x, HIGH, z], HIGH - y, { power: 0, q: .16, shade: painted(pick(r, [[.3, .06, .04], [.06, .14, .28], [.3, .26, .1]] as const)) }); else bulb(s, [x, y, z], between(r, .045, .085), .8, pick(r, tints.slice(0, 3))); }
    s.lamp({ at: [x0 + 1.4, 2, -.6], colour: [1, .7, .38], power: 62, reach: 8.5, kind: 'lamp' }); s.lamp({ at: [x0 + 3, 1.7, -2], colour: [1, .6, .3], power: 40, reach: 6, kind: 'lamp' });
  },
  // where all of them eat: four stools and a pot
  food(b, x0, x1, r) {
    const s = b.walls; counter(s, x0 + .15, x1 - .85, p('tile-worn', [.45, 1.05, .75], { wet: .5, grime: .5 }), WORN_INOX, 1); shelves(s, x0 + .1, x1 - .1, -DEEP + .04, [1.4, 1.85, 2.3], .3, .24, (i) => { const k = i % 4; if (k === 1) for (let q = 0; q < 4; q++) can(s, [0, q * .035, 0], .075 - .004 * q, .03, CHINA, 10); else can(s, [0, 0, 0], .06, .16 + (i % 3) * .05, dyed(pick(r, [[.3, .05, .03], [.1, .2, .1], [.4, .3, .1]] as const), { wet: .6 }), 9, k === 2 ? BRASS : DARK); });
    s.box([x0 + .15, 0, -DEEP + .06], [x1 - .4, .85, -DEEP + .75], p('tile-white', [.9, .9, .85], { grime: .8, wet: .4 }), { top: WORN_INOX }); for (const [x, q, h] of [[.6, .24, .34], [1.35, .27, .42], [2.2, .2, .26]] as const) { can(s, [x0 + x, .85, -DEEP + .42], q, h, INOX, 16, WORN_INOX); s.box([x0 + x - .04, .85 + h, -DEEP + .4], [x0 + x + .04, .89 + h, -DEEP + .44], BLACK); }
    s.tube([[x0 + .3, 2.5, -.95], [x1 - .5, 2.5, -.95]], .012, INOX, 6); for (let i = 0; i < 8; i++) { const x = x0 + .45 + i * .33; s.tube([[x, 2.5, -.95], [x, 2.28, -.95]], .006, INOX, 4); if (i % 3) can(s, [x, 2.14, -.95], .06, .14, pick(r, [ENAMEL, INOX, BRASS]), 9); else s.box([x - .07, 2.02, -.96], [x + .07, 2.28, -.94], PLANK); }
    for (let i = 0; i < 5; i++) s.at([x0 + .5 + i * .56, 1, -.28 + (i % 2) * .1], 0, () => { if (i === 2) { can(s, [0, 0, 0], .09, .2, dyed([.3, .05, .03], { wet: .7 }), 10, BRASS); for (let k = 0; k < 7; k++) s.tube([[.17 + (k % 3) * .012, 0, -.02], [.15 + k * .014, .24, -.05 + (k % 2) * .03]], .0035, PLANK, 3); can(s, [.18, 0, 0], .04, .13, CHINA, 8); } else { can(s, [0, 0, 0], .085, .07, CHINA, 12, plain([.42, .24, .08], { wet: .9 })); } }); for (let i = 0; i < 4; i++) thing(s, 'round steel stool', [x0 + .55 + i * .72, 0, .42], i * 30, 40 + i); workLamp(s, [x0 + 1.1, HIGH, -.5], .95, { power: 40, shade: painted([.32, .06, .04]) }); workLamp(s, [x0 + 2.7, HIGH, -.5], .95, { power: 34, shade: painted([.32, .06, .04]) });
  },
  // meters of every house in the city, row on row, and the master meter they are checked against
  meter(b, x0, x1, r) {
    const s = b.walls; s.box([x0 + .15, .95, -DEEP + .02], [x1 - .15, 2.95, -DEEP + .06], PLANK); for (let j = 0; j < 4; j++) for (let i = 0; i < 11; i++) if (r() < .9) { houseMeter(s, [x0 + .42 + i * .345, 1.02 + j * .48, -DEEP + .06], r); if (j) s.tube([[x0 + .42 + i * .345, 1.02 + j * .48, -DEEP + .1], [x0 + .42 + i * .345, .86 + j * .48, -DEEP + .1]], .012, r() < .3 ? COPPER : RUBBER, 4); }
    counter(s, x0 + .95, x1 - .15, GREY, DARK); for (let i = 0; i < 5; i++) s.at([x0 + 1.3 + i * .56, .95, -.34], i * 14 - 30, () => { if (i === 2) { s.box([-.17, 0, -.1], [.17, .4, .1], WOOD, { bevel: .015 }); dial(s, [0, .22, .1], .13, .62, true); } else s.at([0, 0, 0], 0, () => houseMeter(s, [0, 0, -.05], r)); }); workLamp(s, [x0 + 2.2, HIGH, -.6], 1.1, { power: 36 }); trough(s, [x0 + 2.2, 2.96, -2.2], 1.6, 22, [.85, 1, .85]);
  },
  // wire by the metre: drums on a bar, rings on the wall
  cable(b, x0, x1, r) {
    const s = b.walls, hues = [RUBBER, COPPER, plain([.45, .05, .03], { wet: .4 }), plain([.05, .14, .36], { wet: .4 }), plain([.5, .36, .05], { wet: .4 }), plain([.3, .3, .3], { wet: .4 })]; for (let j = 0; j < 4; j++) { const y = .42 + j * .66; s.tube([[x0 + .1, y, -1.3], [x1 - .1, y, -1.3]], .02, INOX, 6); for (let i = 0; i < 3; i++) s.at([x0 + .42 + i * .53, y, -1.3], 90, () => { const c = hues[(i + j * 2) % 6]!; for (const e of [-.19, .19]) s.at([0, 0, e], 0, () => can2of(s, .27, .025, PLANK)); can2of(s, .2, .34, c); }); }
    counter(s, x0 + .1, x1 - .55, PLANK, WOOD, .9); for (let i = 0; i < 3; i++) coil(s, [x0 + .35 + i * .42, .9, -.3], .16, hues[i + 1]!, false, 3); for (let i = 0; i < 4; i++) s.at([x1 - .17, 1.3 + i * .42, -.45], -90, () => { coil(s, [0, 0, .02], .16, hues[(i * 2 + 1) % 6]!, true); s.tube([[0, .18, -.1], [0, .16, .1]], .008, IRON, 4); }); workLamp(s, [x0 + .9, HIGH, -.55], .9, { power: 28 });
  },
  iron(b, x0, x1, r) {
    const s = b.walls; shelves(s, x0 + .1, x1 - .1, -1.7, [.5, .95, 1.35, 1.75, 2.15, 2.55], .4, .32, (i) => { if (i % 4 === 3) can(s, [0, 0, 0], .12, .2, pick(r, [ENAMEL, INOX, painted([.3, .06, .04])]), 12, INOX); else s.at([0, 0, 0], r() * 40 - 70, () => flatIron(s, r)); }, IRON); counter(s, x0 + .55, x1 - .08, painted([.22, .1, .05], { grime: .8 }), WORN_INOX, .92); for (let i = 0; i < 3; i++) s.at([x0 + .8 + i * .4, .92, -.28], i * 50, () => flatIron(s, r)); trough(s, [(x0 + x1) / 2, 2.8, -.75], 1.1, 24);
  },
  // coils are wound here: a lathe, a chain hoist, motors a man can't lift
  motor(b, x0, x1, r) {
    const s = b.walls; thing(s, 'metal lathe', [x0 + 3.2, 0, -2.75], 0, 12); shelves(s, x0 + .15, x0 + 2.2, -DEEP + .04, [.35, .95, 1.55, 2.15], .5, .52, () => motor(s, r, between(r, .13, .18))); s.box([x0 + .3, 0, -1], [x0 + 2.7, .62, -.12], p('wood-planks', [1, .8, .6], { grime: .9 }), { bevel: .02 }); for (const [x, q, turn] of [[.75, .24, 20], [1.45, .19, -30], [2.2, .27, 10]] as const) s.at([x0 + x, .62, -.55], turn, () => motor(s, r, q, true));
    s.box([x0 + .1, 2.88, -1.35], [x1 - .1, 3.04, -1.21], RUST); s.box([x0 + 3.3, 2.62, -1.4], [x0 + 3.55, 2.88, -1.16], painted([.4, .28, .05]), { bevel: .02 }); for (const k of [-.05, .05]) s.tube([[x0 + 3.42 + k, 2.62, -1.28], [x0 + 3.42 + k * .4, 1.25, -1.28]], .011, INOX, 4); s.at([x0 + 3.42, .66, -1.28], 35, () => motor(s, r, .26, true)); s.box([x0 + 3.05, 0, -1.6], [x0 + 3.8, .06, -.95], PLANK); for (let i = 0; i < 5; i++) s.at([x0 + .17, 1.2 + (i % 3) * .55, -.5 - Math.floor(i / 3) * .6], 90, () => { coil(s, [0, 0, .02], .2, COPPER, true); s.tube([[0, .22, -.1], [0, .2, .11]], .008, IRON, 4); }); workLamp(s, [x0 + 1.5, HIGH, -.55], 1, { power: 40 }); workLamp(s, [x0 + 3.5, HIGH, -2.2], .8, { power: 26, colour: COLD });
  },
  // old sets, bought and sold: a wall of them, half of them on
  sets(b, x0, x1, r) {
    const s = b.walls, w = x1 - x0; for (let j = 0; j < 4; j++) { let x = x0 + .2; const y = .06 + j * .72; if (j) s.box([x0 + .1, y - .04, -DEEP + .1], [x1 - .1, y, -DEEP + .8], IRON); while (x < x1 - .5) { const q = between(r, .52, .78), on = r() < .45; if (x + q > x1 - .12) break; s.at([x + q / 2, y, -DEEP + .5], between(r, -8, 8), () => set(s, r, q, on)); x += q + .05; } }
    counter(s, x0 + .15, x0 + w - .95, p('wood-planks', [1.2, 1.1, 1], { grime: .8 }), DARK, .85); s.at([x0 + .62, .85, -.3], 14, () => set(s, r, .6, true)); s.at([x0 + 1.4, .85, -.3], -6, () => set(s, r, .5, false)); s.at([x0 + 2.25, .85, -.28], 0, () => work(s, r, .8, 0, 0)); s.lamp({ at: [x0 + 1.9, 1.5, -1.9], colour: [.55, .76, 1], power: 46, reach: 7.5, kind: 'room' }); workLamp(s, [x0 + 2.4, HIGH, -.55], 1, { power: 22 });
  },
  // the foreman's own: the boards that watch the ribs, their dials and red lamps
  boards(b, x0, x1, r) {
    const s = b.walls; for (const [x, w, h] of [[.85, 1.35, 2.35], [2.2, 1.2, 2.55], [3.45, 1.15, 2.35]] as const) s.at([x0 + x, 0, -DEEP + .5], 0, () => switchboard(s, r, w, h)); s.box([x0 + 1, 0, -1.35], [x0 + 3.2, .06, -.62], PLANK); worn(s, [x0 + 1, .78, -1.35], [x0 + 3.2, .84, -.62], WOOD, WORN_INOX, .012); for (const x of [x0 + 1.06, x0 + 3.14]) for (const z of [-1.29, -.68]) s.box([x - .03, 0, z - .03], [x + .03, .78, z + .03], WOOD);
    s.at([x0 + 1.8, .84, -1], 0, () => work(s, r, 1, 0, 0)); s.at([x0 + 2.85, .84, -1.05], -20, () => { s.box([-.2, 0, -.13], [.2, .3, .13], GREY, { bevel: .015 }); dial(s, [-.08, .18, .13], .08, .7, true); dial(s, [.1, .18, .13], .08, .3, true); }); for (let i = 0; i < 6; i++) live(s, [x0 + .35 + i * .7, 2.75, -DEEP + .1], i % 3 === 1); s.box([x0 + .1, 2.72, -DEEP + .02], [x1 - .1, 2.75, -DEEP + .2], IRON);
    s.box([x0 + .15, .5, LIP - .06], [x1 - .15, .54, LIP - .02], RUST); s.box([x0 + .15, .95, LIP - .06], [x1 - .15, .99, LIP - .02], RUST); for (let x = x0 + .15; x < x1; x += .796) s.box([x - .02, 0, LIP - .06], [x + .02, .99, LIP - .02], RUST); workLamp(s, [x0 + 2.1, HIGH, -1], 1, { power: 40 }); s.lamp({ at: [x0 + .9, 1.7, -2], colour: LIVE, power: 9, reach: 4, kind: 'sign' });
  },
  // Foreman Wu's own door. Her boots stand by it
  wu(b, x0, x1) {
    const s = b.walls, m = (x0 + x1) / 2 - .1; wallWith(s, [x0, 0, x1, HIGH + .1], [[m - .55, 0, m + .55, 2.3]], WALLS.wu, .2); b.draw('door', [m, 0, 0], 0, { seed: 21, open: true, wide: 1.1, high: 2.3 }); s.box([x0 + .06, .75, .02], [x0 + .32, 1.25, .16], GREEN, { bevel: .01 }); live(s, [x0 + .19, 1.25, .09], true);
    s.tube([[m + .75, 2.62, 0], [m + .75, 2.7, .32]], .014, IRON, 5); s.at([m + .75, 2.7, .32], 0, () => workLamp(s, [0, 0, 0], .16, { power: 26, reach: 6 }));
  },
};
/** a disc that looks along z, for drums */
function can2of(s: Shape, q: number, deep: number, paint: Paint): void { const n = 14; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, c = (i + 1) / n * 6.2832, P = (t: number, z: number): V3 => [Math.cos(t) * q, Math.sin(t) * q, z]; s.quad(P(c, -deep / 2), P(c, deep / 2), P(a, deep / 2), P(a, -deep / 2), paint); for (const e of [1, -1]) { const m = s.point([0, 0, e * deep / 2], [0, 0, e], 0, 0, paint), i0 = s.point(P(a, e * deep / 2), [0, 0, e], Math.cos(a) * q, Math.sin(a) * q, paint), i1 = s.point(P(c, e * deep / 2), [0, 0, e], Math.cos(c) * q, Math.sin(c) * q, paint); if (e > 0) s.tri(m, i0, i1); else s.tri(m, i1, i0); } } }

function workshops(b: Block): void {
  const s = b.walls;
  BAYS.forEach(({ from: x0, to: x1, trade, shutter }, i) => {
    const r = dice(900 + i * 31), wall = WALLS[trade], dim = (k: number): Paint => ({ ...wall, tint: wall.tint!.map((v) => v * k) as unknown as V3 });
    if (trade !== 'wu') {
      const back = trade === 'battery' ? 1.6 : trade === 'cable' ? 1.75 : trade === 'iron' ? 1.75 : DEEP; s.quad([x0, 0, -back], [x1, 0, -back], [x1, HIGH, -back], [x0, HIGH, -back], wall, { u0: x0 }); s.quad([x0, HIGH, -back], [x1, HIGH, -back], [x1, HIGH, 0], [x0, HIGH, 0], dim(.7), { normal: [0, -1, 0] });
      // the shutter, rolled up over the front as far as it goes, on its two rails
      const low = HIGH - .28 - shutter; s.box([x0 + .06, HIGH - .3, -.12], [x1 - .06, HIGH + .06, .14], p('metal-sheet', [.6, .62, .62], { grime: .9, wet: .3 }), { bevel: .03 }); s.quad([x0 + .1, low, .02], [x1 - .1, low, .02], [x1 - .1, HIGH - .28, .02], [x0 + .1, HIGH - .28, .02], p('metal-shutter', [.75, .8, .8], { grime: .8 })); s.box([x0 + .1, low - .05, 0], [x1 - .1, low, .045], IRON);
    }
    // the walls between them, each with a steel post before it that carries its number of cables
    for (const [x, k] of [[x0, 1], [x1, -1]] as const) { s.box([Math.min(x, x + k * .07), 0, -DEEP], [Math.max(x, x + k * .07), HIGH, .01], dim(.85), { skip: 'zyY' }); } s.box([x0 - .09, 0, -.02], [x0 + .09, HIGH + .1, .12], i % 2 ? RUST : IRON, { bevel: .012 }); if (i === BAYS.length - 1 || BAYS[i + 1]!.from !== x1) s.box([x1 - .09, 0, -.02], [x1 + .09, HIGH + .1, .12], IRON, { bevel: .012 });
    if (i % 2) { s.box([x0 - .08, 1.5, .12], [x0 + .08, 1.78, .2], GREY, { bevel: .01 }); s.tube([[x0, 1.78, .16], [x0, HIGH + 1.5, .16]], .018, IRON, 5); live(s, [x0, 1.78, .16]); }
    SHOPS[trade](b, x0, x1, r);
  });
}
/** the homes and stores over the workshops, up to the next rib */
function above(b: Block): void {
  const s = b.walls; for (const [h, seed] of [[HALVES[0], 41], [HALVES[1], 58]] as const) { facade(b, { left: [h.from, 0], right: [h.to, 0], from: HIGH + .1, top: h.over - .5, seed, reach: .75 }); for (const [x, turn] of [[h.from, 90], [h.to, -90]] as const) s.at([x, 0, 0], turn, () => s.box(turn > 0 ? [-.02, 0, -.1] : [-DEEP, 0, -.1], turn > 0 ? [DEEP, h.over, .02] : [.02, h.over, .02], SLAB, { skip: 'yY' })); }
}

// ---- overhead

/** trays with thick cables from end to end, the bundle that drops through the gap to the hall, and lamps under them */
function cables(b: Block): void {
  const s = b.walls, r = dice(77), hang = (x: number): number => (x < 26 ? 5.95 : 6.4), end = 45.3, trays = [{ z: 1.05, y: 4.75, n: 6 }, { z: 2.35, y: 5.05, n: 5 }];
  for (const t of trays) {
    for (const x of NEEDLES) { for (const e of [-.3, .3]) s.tube([[x, t.y - .04, t.z + e], [x, hang(x), t.z + e]], .012, IRON, 4); s.box([x - .025, t.y - .07, t.z - .34], [x + .025, t.y - .03, t.z + .34], RUST); }
    for (const [a, c] of [[0, 25.6], [28.1, end]] as const) { for (const e of [-.3, .3]) s.box([a, t.y - .04, t.z + e - .012], [c, t.y + .05, t.z + e + .012], RUST); for (let x = a + .3; x < c; x += .6) s.box([x - .012, t.y - .03, t.z - .3], [x + .012, t.y - .015, t.z + .3], IRON, { skip: 'zZ' }); }
    // each cable for itself, a little lower between two hangers, and one that has slipped off the edge
    for (let k = 0; k < t.n; k++) { const q = between(r, .035, .075), off = -.24 + k * .48 / (t.n - 1), loose = k === t.n - 1, line: V3[] = []; for (let x = -.8; x <= end + .6; x += 1.45) line.push([x, t.y + .02 + q + (loose ? -.24 * Math.abs(Math.sin(x * .73)) : (k % 2) * .04), t.z + off + Math.sin(x * .9 + k * 2) * .035 + (loose ? .17 : 0)]); s.tube(line, q, pick(r, [RUBBER, RUBBER, plain([.05, .05, .055], { wet: .3 }), plain([.2, .045, .03], { wet: .4 }), plain([.09, .1, .1], { wet: .3 })]), 6); }
    for (let x = 1.2 + t.z; x < end; x += 4.8) if (x < 24.5 || x > 29) live(s, [x, t.y - .16, t.z + .3], t.z < 2);
  }
  // down and in: all that is live leaves the street here, on the cliff's side of the gap
  for (let k = 0; k < 7; k++) { const q = .07 + (k * 5 % 4) * .018, x = 25.45 + k * .42, z = -.35 - (k % 3) * .28, from: V3 = [x + (k < 4 ? -2.2 : 2), 4.86, .85 + (k % 3) * .16]; s.tube([from, [x + (k < 4 ? -.9 : .8), 4.8, .7], [x, 4.35, z + .25], [x, 3.2, z], [x + .06, 1, z - .05], [x, -3, z], [x + .1, -9, z - .2], [x + .04, -17, z - .5]], q, k % 4 === 2 ? plain([.2, .045, .03], { wet: .4 }) : RUBBER, 8); }
  for (const y of [2.6, .4, -3.4]) { s.box([25.1, y, -.75], [28.6, y + .09, -.62], RUST); s.box([25.1, y, -.12], [28.6, y + .09, .0], RUST); } live(s, [26, 2.69, -.05], true); live(s, [27.8, 2.69, -.05]);
  // thin ones from the trays down to every front, and across to the railing
  for (const { from: x0, to: x1 } of BAYS) { const x = x0 + (x1 - x0) * between(r, .2, .8); wire(s, [x, 4.8, 1.05], [x + between(r, -.4, .4), HIGH + .55, .1], .12, .016, RUBBER, 5); wire(s, [x + .3, 4.8, .8], [x + 1, HIGH + .2, .12], .2, .01, RUBBER, 5); } for (const x of [3.4, 13, 22, 33, 41.5]) wire(s, [x, 5.05, 2.6], [x + 1.1, 2.3, EDGE - .05], .25, .014, RUBBER, 7);
}

// ---- the railing's side

/** lamps on posts, what is under repair, what waits to be fetched. The middle 2.4 m stay free */
/** the leaf in the rail: chained while nothing stands under it, and folded back along the rail once the steps do */
function stepsGate(s: Shape): void {
  const wide = STEPS.to - STEPS.from - .06; s.at([STEPS.from + .03, 0, EDGE - .06], STEPS.open ? 172 : 0, () => {
    for (const y of [.12, .6, 1.08]) s.tube([[0, y, 0], [wide, y, 0]], .02, RUST, 6); for (const x of [0, wide]) s.tube([[x, .12, 0], [x, 1.08, 0]], .024, RUST, 6); for (let x = .14; x < wide - .05; x += .14) s.tube([[x, .12, 0], [x, 1.08, 0]], .008, IRON, 4);
    if (!STEPS.open) { s.tube([[wide - .06, .72, -.04], [wide + .05, .66, -.07], [wide + .06, .58, 0], [wide - .05, .6, .04], [wide - .06, .72, -.04]], .012, INOX, 5); s.box([wide - .035, .5, -.085], [wide + .025, .58, -.055], BRASS, { bevel: .005 }); }
  });
}
function railing(b: Block): void {
  const s = b.walls, r = dice(4242); for (const [i, h] of RAILS.entries()) s.at([h.from, 0, EDGE - .06], 0, () => edgeRail(s, h.to - h.from, [1, 4, 6][i]!)); stepsGate(s);
  for (const x of [4.6, 13.2, 22.4, 32.4, 41.2]) { s.tube([[x, 0, EDGE - .1], [x, 3.1, EDGE - .1], [x, 3.3, EDGE - .25], [x, 3.32, EDGE - .8]], .03, IRON, 7); workLamp(s, [x, 3.34, EDGE - .8], .3, { power: 30, reach: 7.5, q: .23, colour: x === 22.4 ? COLD : WARM }); s.box([x - .09, 1.35, EDGE - .2], [x + .09, 1.65, EDGE - .06], GREY, { bevel: .01 }); }
  for (const x of [21.6, 42.6]) { s.at([x, 0, 3.25], 180, () => leads(s, 4.86, 1)); for (const [a, c] of [[[x - .72, 2.78], [x + .72, 2.78]], [[x - .72, 2.78], [x - .72, 3.6]], [[x + .72, 2.78], [x + .72, 3.6]]] as const) s.box([Math.min(a[0], c[0]) - .03, .005, Math.min(a[1], c[1]) - .03], [Math.max(a[0], c[0]) + .03, .012, Math.max(a[1], c[1]) + .03], p('concrete-plain', [2, 1.35, .16], { grime: .5 }), { skip: 'y' }); }
  // heaps that wait: sets nobody fetched, motors, cartons of parts
  for (const [x0, n] of [[6.6, 5], [16.2, 4], [36, 6]] as const) for (let i = 0; i < n; i++) s.at([x0 + (i % 3) * .5 + r() * .08, Math.floor(i / 3) * .42, 3.32], between(r, 160, 200), () => { if (i % 3 === 1) set(s, r, .5, false); else if (i < 3) { s.box([-.21, 0, -.17], [.21, .4, .17], dyed([.24, .16, .09], { grime: .8 }), { bevel: .008 }); if (n < 6) s.at([0, .4, 0], 20, () => BROKEN(s, r)); } else BROKEN(s, r); });
  thing(s, 'oil drum', [10.6, 0, 3.3], 0, 5); thing(s, 'plastic stool', [11.3, 0, 3.2], 20, 6); thing(s, 'tool rack', [30, 0, 3.42], 180, 7); thing(s, 'mender’s bench', [33.9, 0, 3.24], 180, 8); s.at([33.9, .85, 3.24], 180, () => { motor(s, r, .15, true); s.at([.5, 0, 0], 0, () => work(s, r, .5, 0, 0)); }); thing(s, 'wooden stool', [34.6, 0, 2.95], 10, 9); thing(s, 'bottle crate', [19, 0, 3.35], 90, 3); thing(s, 'plastic stool', [18.2, 0, 3.2], 0, 8); thing(s, 'plastic stool', [17.9, 0, 3.4], 40, 2);
  for (const [x, h, seed] of [[8.9, .6, 4], [9.4, .45, 7], [24.2, .7, 5], [24.6, .5, 9], [39.2, .6, 12], [41.55, .75, 6], [45.08, .4, 3]] as const) b.draw('pot', [x, 0, 3.38], seed * 50, { seed, high: h }); for (const [x, y, seed] of [[15, 1.1, 4], [38.6, 1.1, 8]] as const) b.leaves.at([x, y, EDGE], 0, () => climber(b.leaves, { seed, wide: 2.4, drop: 1.6, near: b.distant ? 0 : 1, /* (with the usual green they shone like neon at noon) */ own: [.5, .5, .62] }));
  // the way in from the bridge: a steel frame with the bolt of light over it
  for (const z of [.02, EDGE - .06]) s.box([.25, 0, z - .08], [.45, 5.3, z + .08], RUST, { bevel: .015 }); for (const y of [3.55, 5.24]) s.box([.27, y, 0], [.43, y + .12, EDGE], RUST, { bevel: .01 }); s.lamp({ at: [-.5, 4.3, 1.9], colour: [.5, .8, 1], power: 26, reach: 8, kind: 'sign' }); s.lamp({ at: [1.2, 4.3, 1.9], colour: [.6, .82, 1], power: 18, reach: 7, kind: 'sign' }); s.lamp({ at: [12.5, 4, .9], colour: [1, .5, .8], power: 16, reach: 6, kind: 'sign' });
}
/** all of it, into a block and its wet floor */
export function street(b: Block, wet: Shape): void { deck(b, wet); workshops(b); above(b); cables(b); railing(b); ends(b, wet); }

/** what stands in a walker's way: from, to, up to, out from, out to */
export const STOPS: readonly (readonly [x0: number, x1: number, high: number, z0: number, z1: number])[] = [
  ...HALVES.map((h) => [h.from, h.to, HIGH, -1, LIP] as const), ...RAILS.map((h) => [h.from, h.to, 1.12, EDGE - .1, EDGE] as const), ...(STEPS.open ? [] : [[STEPS.from, STEPS.to, 1.12, EDGE - .1, EDGE] as const]), [LINK.from, LINK.to, 1.12, LINK.near - .05, LINK.near + .02], [LINK.from, LINK.to, 1.12, LINK.far - .02, LINK.far + .05], [LINK.from - .05, LINK.from, 1.12, LINK.far, EDGE], [LINK.to, LINK.to + .05, 1.12, LINK.far, EDGE],
  [21.1, 22.1, 1.12, 2.9, 3.6], [42.1, 43.1, 1.12, 2.9, 3.6], [6.35, 7.9, .85, 3.05, 3.6], [15.95, 17.5, .85, 3.05, 3.6], [35.75, 37.3, .85, 3.05, 3.6], [10.3, 10.9, .9, 3, 3.6], [29.4, 30.6, 1.9, 3.15, 3.65], [33.1, 34.7, .85, 2.88, 3.6], [.22, .48, 5.3, -.08, .1], [.22, .48, 5.3, EDGE - .16, EDGE],
  ...END_STOPS,
];
