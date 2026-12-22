// Dresses a room sheet (src/plan/rooms/sheet.ts): walls, floor and ceiling with the marks of eighty years, the sheet's own things in
// looks that fit whose room it is, small things on every top, things on the walls, and its lamps. All of one storey goes into one
// Shape, so a room is one piece to draw. x and z are the sheet's own metres, y = 0 its floor. The same sheet always looks the same.
import type { Paint, Shape, V3 } from '../parts/shape';
import { wallWith, type Hole } from '../parts/parts';
import { THINGS } from '../../plan/rooms/things';
import { things, way, type Sheet, type Thing, type Way } from '../../plan/rooms/sheet';
import { dice } from '../stand/street';
import { BLACK, BRASS, CARD, CLOTHS, DARK, ENAMEL, INOX, PALE, PAPER, PLANK, PLASTICS, RED_WOOD, STEEL, WOOD, ball, between, can, cloth, dye, dyed, hung, least, p, painted, pick, plain, plastic, soft, turned, wire, type Dice, type RGB } from './make';
import { LOOKS, looksOf, seedOf, sizeOf } from './all';
import { shoe } from './work';
import type { Look, Taste } from './thing';

export type Hanging = 'tube' | 'bulb' | 'shade' | 'paper' | 'panel' | 'lantern';
/** what a room is papered, tiled and lit with */
export interface Finish { wall: Paint; low: Paint; band: Paint; floor: Paint; ceiling: Paint; /** how high the lower part goes */ rise: number; lamp: Hanging; light: RGB; power: number; pipes: boolean; rug: boolean; bills: number }
const F = (wall: Paint, low: Paint, band: Paint, floor: Paint, ceiling: Paint, rise: number, lamp: Hanging, light: RGB, power: number, more: Partial<Finish> = {}): Finish => ({ wall, low, band, floor, ceiling, rise, lamp, light, power, pipes: false, rug: false, bills: 0, ...more });
const WARM: RGB = [1, .62, .32], AMBER: RGB = [1, .5, .18], COOL: RGB = [.72, .95, 1], CREAM: RGB = [1, .8, .55], ROSE: RGB = [1, .3, .2], raw = p('concrete-plain', [.95, .93, .9], { grime: .8 }), smoke = p('concrete-plain', [.85, .72, .55], { grime: 1 });
export const FINISHES: Record<Taste, readonly Finish[]> = {
  trade: [F(p('tile-white', [1.05, 1, .85], { grime: .7 }), p('tile-worn', [.45, 1.05, .75], { grime: .6 }), painted([.05, .2, .14]), p('tile-mosaic', [1, .95, .9], { wet: .5 }), smoke, 1.2, 'shade', WARM, 26, { pipes: true, bills: 3 }), F(p('wood-planks', [1.1, 1, .9]), p('metal-sheet', [.9, .9, .85], { grime: .9 }), STEEL, p('concrete-stained', [1, 1, 1], { wet: .2 }), raw, 1, 'tube', COOL, 24, { pipes: true, bills: 5 }), F(p('concrete-cast', [1.2, 1.1, .95], { grime: .7 }), p('tile-white', [.95, .9, .7], { grime: .9 }), DARK, p('paving-slabs', [1.1, 1.05, .95], { wet: .3 }), smoke, 1.5, 'bulb', AMBER, 26, { pipes: true, bills: 4 })],
  poor: [F(p('plaster-teal', [1.1, 1, .85], { grime: .9 }), p('plaster-mossy', [.9, .85, .75], { grime: 1 }), painted([.06, .2, .18]), p('concrete-plain', [.9, .85, .8], { grime: .8 }), raw, 1.1, 'bulb', WARM, 22, { pipes: true, bills: 2 }), F(p('metal-sheet', [.9, .8, .7], { grime: 1 }), p('wood-planks', [.8, .7, .6], { grime: .9 }), PLANK, p('wood-planks', [.85, .8, .7]), p('roof-tin', [.8, .75, .7], { grime: 1 }), .9, 'bulb', AMBER, 22, { bills: 6, pipes: true })],
  old: [F(p('plaster-pink', [1, .9, .75], { grime: .7 }), p('wood-dark', [1.6, 1, .7]), RED_WOOD, p('wood-planks', [1.15, .9, .7], { wet: .15 }), smoke, 1, 'paper', AMBER, 24, { rug: true }), F(dyed([.36, .28, .17], { grime: .8 }), p('wood-dark', [1.9, .9, .65]), RED_WOOD, p('tile-brown', [1.4, 1, .8], { wet: .3 }), p('wood-dark', [1.1, .8, .6]), 1.25, 'lantern', ROSE, 26, { rug: true, bills: 1 })],
  neat: [F(dyed([.2, .3, .26], { grime: .4 }), p('tile-white', [1.1, 1.1, 1], { grime: .3 }), ENAMEL, p('tile-mosaic', [1.2, 1.2, 1.15], { wet: .4 }), plain([.5, .48, .42]), 1.15, 'panel', COOL, 22), F(dyed([.38, .3, .2], { grime: .3 }), dyed([.13, .2, .17], { grime: .5 }), PALE, p('wood-planks', [1.35, 1.1, .85], { wet: .2 }), plain([.46, .43, .36]), .95, 'paper', CREAM, 24, { rug: true })],
  company: [F(p('concrete-cast', [1.15, 1.2, 1.2], { grime: .4 }), painted([.12, .17, .17], { grime: .5 }), DARK, p('concrete-dark', [1.3, 1.35, 1.4], { grime: .5, wet: .4 }), p('concrete-cast', [.8, .82, .85]), 1.3, 'panel', COOL, 28, { pipes: true })],
};
const ON: Record<string, string[]> = {
  stove: ['kettle', 'wok and ladle', 'steamers'], table: ['bowls and chopsticks', 'teapot and cups', 'bottles and a glass', 'mah-jong tiles', 'thermos'], desk: ['desk lamp', 'radio', 'books and papers', 'typewriter', 'telephone', 'photograph in a frame', 'alarm clock', 'thermos'],
  counter: ['cash tin and account book', 'abacus', 'steamers', 'bowls and chopsticks', 'telephone', 'goldfish bowl', 'teapot and cups'], bench: ['radio', 'desk lamp', 'thermos', 'teapot and cups', 'sewing basket', 'bottles and a glass'], cutting: ['sewing basket', 'thermos', 'radio'], steel: ['steamers', 'wok and ladle', 'bowls and chopsticks', 'rice cooker'],
  cabinet: ['photograph in a frame', 'alarm clock', 'goldfish bowl', 'thermos', 'incense burner'], sink: [], wardrobe: ['kerosene lamp'], sewing: ['thermos'], 'bench seat': ['books and papers', 'thermos'],
};
/** these come in sets: every one in a room is the same, but for one that was bought later */
const SETS = new Set(['stool', 'table', 'bench seat', 'steel', 'vat', 'lockers', 'rail', 'bed', 'bunk']);
/** what a sheet's own words ask for: a word in it, a kind, and the look that must then be there */
const ASKS: readonly (readonly [RegExp, string, string])[] = [[/noodle/i, 'press', 'noodle press'], [/print/i, 'press', 'printing press'], [/noodle|soup/i, 'vat', 'soup boiler'], [/fish/i, 'vat', 'fish tank'], [/dye/i, 'vat', 'dye vat'], [/umbrella/i, 'rail', 'umbrella rail'], [/roast|duck/i, 'rail', 'roast meat rail'], [/card|mah-jong/i, 'table', 'mah-jong table'], [/dentist|teeth|tooth/i, 'chair', 'dentist’s chair'], [/barber|hair/i, 'chair', 'barber’s chair'], [/tailor|cloth/i, 'rail', 'clothes rail'], [/shoe|cobbler/i, 'bench', 'cobbler’s bench'], [/mender|mends|radio/i, 'bench', 'mender’s bench'], [/joiner|carpenter/i, 'bench', 'joiner’s bench'], [/butcher|meat/i, 'cutting', 'butcher’s block'], [/noodle/i, 'counter', 'steel noodle counter'], [/pawn|debt/i, 'counter', 'pawn counter with bars'], [/tooth|dentist/i, 'counter', 'glass-fronted counter']];

/** looks that belong to one trade: a room only gets them when its sheet speaks of it */
const SPECIAL = new Set([...ASKS.map((a) => a[2]), 'fish box with ice', 'moulding machine']);
/** what a sheet says there is a great deal of */
const MANY: readonly (readonly [RegExp, string])[] = [[/radio/i, 'radio'], [/clock/i, 'alarm clock'], [/book|letters/i, 'books and papers'], [/fish/i, 'goldfish bowl']];
/** which of its finishes suits: those who cook are tiled and warm, those who mend are boards and tubes */
const wears = (s: Sheet, taste: Taste, own: number): Finish => { const l = FINISHES[taste], w = `${s.id} ${s.who}`; return l[taste === 'trade' ? /noodle|cook|roast|tea|soup|bake|kitchen/i.test(w) ? 0 : /weld|metal|machine|print|mend/i.test(w) ? 1 : 2 : (own >>> 4) % l.length]!; };
/** whose room it is, by what the sheet says of its people and its job */
export const tasteOf = (s: Sheet): Taste => /company|clerk|guard|officer|inspector/i.test(s.who.split(/,| who | and /)[0]!) ? 'company' : /dentist|doctor|teacher|singer|nurse/i.test(s.who) ? 'neat' : s.job === 'shop' || /shop|smith|who (?:press|cook|bake|weld|print)/i.test(s.who) ? 'trade' : /old|blind|widow|grand|priest|owe|years/i.test(s.who) ? 'old' : 'poor';
const cellAt = (rows: readonly string[], x: number, z: number): string => { const c = rows[Math.floor(z)]?.[Math.floor(x)] ?? ''; return c === '#' || c === '.' ? '' : c; };
/** how far it is from a point to the end of its space, along an axis */
const run = (rows: readonly string[], x: number, z: number, dx: number, dz: number): number => { const own = cellAt(rows, x, z); let d = 0; while (d < 14 && cellAt(rows, x + dx * d, z + dz * d) === own) d += .1; return d; };

export interface Placed { look: Look; thing: Thing; turn: number; seed: number }
/** Which look each thing of a sheet gets, and which way it faces: its back to the nearer wall. */
export function placeThings(sheet: Sheet, floor = 0, taste = tasteOf(sheet)): Placed[] {
  const rows = sheet.plan[floor]!.split('\n'), words = `${sheet.id} ${sheet.who} ${sheet.one}`, seen = new Map<string, Look>();
  return things(sheet.things, THINGS).all.filter((t) => t.floor === floor).map((t, n) => {
    const seed = seedOf(`${sheet.id} ${t.name} ${n}`), every = looksOf(t.name), plainer = every.filter((l) => !SPECIAL.has(l.name)), all = plainer.length ? plainer : every, asked = ASKS.find(([word, kind, name]) => kind === t.name && word.test(words) && every.some((l) => l.name === name)), fits = all.filter((l) => l.taste.includes(taste)), from = fits.length ? fits : all;
    let l = asked && !seen.has(t.name) ? every.find((q) => q.name === asked[2])! : from[(seed >>> 3) % from.length]!; const before = seen.get(t.name);
    if (before && SETS.has(t.name)) l = seed % 7 === 0 ? l : before; else if (before === l && from.length > 1) l = from[(from.indexOf(l) + 1) % from.length]!; seen.set(t.name, l);
    const [ax, az] = t.turned ? [1, 0] : [0, 1], ahead = run(rows, t.x, t.z, ax, az), behind = run(rows, t.x, t.z, -ax, -az), front = Math.abs(ahead - behind) < .3 ? seed % 2 === 0 : ahead > behind;
    return { look: l, thing: t, turn: (t.turned ? 90 : 0) + (front ? 0 : 180), seed };
  });
}

interface Wall { at: V3; turn: number; long: number; own: string; other: string; holes: { from: number; to: number; high: number; way: Way }[] }
/** Every stretch of wall a space can see, each drawn from its left end as seen from inside. */
export function wallsOf(sheet: Sheet, floor = 0): Wall[] {
  const rows = sheet.plan[floor]!.split('\n'), W = Math.max(...rows.map((r) => r.length)), D = rows.length, ways = sheet.doors.map(way).filter((w): w is Way => !!w && w.floor === floor), out: Wall[] = [];
  // [step along the wall as its viewer sees it, from left to right], and where the wall stands
  for (const [dx, dz, turn] of [[0, -1, 0], [1, 0, -90], [0, 1, 180], [-1, 0, 90]] as const) {
    const lines = dx ? W : D, along = dx ? D : W;
    for (let a = 0; a < lines; a++) { let from = -1, own = '', other = ''; const end = (b: number): void => { if (from < 0) return; const line = a + (dx + dz > 0 ? 1 : 0), back = dz > 0 || dx < 0, start = back ? b : from, long = b - from;
      out.push({ at: dx ? [line, 0, start] : [start, 0, line], turn, long, own, other, holes: ways.filter((w) => w.ax === (dx ? 'x' : 'z') && Math.abs(w.line - line) < .6 && w.hi > from && w.lo < b && [w.a, w.b].includes(own)).map((w) => ({ from: back ? b - w.hi : w.lo - from, to: back ? b - w.lo : w.hi - from, high: w.high, way: w })) }); from = -1; };
      for (let b = 0; b <= along; b++) { const x = dx ? a : b, z = dx ? b : a, c = b < along ? cellAt(rows, x + .5, z + .5) : '', n = b < along ? cellAt(rows, x + .5 + dx, z + .5 + dz) : ''; const wall = !!c && n !== c; if (from >= 0 && (!wall || c !== own || n !== other)) end(b); if (wall && from < 0) { from = b; own = c; other = n; } } }
  }
  return out;
}

export interface Dressed { placed: Placed[]; small: number; finish: Finish; taste: Taste; lamps: number; /** walls as boxes, to stop light */ solids: (readonly [V3, V3])[]; /** the names of all that is in it */ names: string[] }
export interface Dressing { floor?: number; high?: number; taste?: Taste; finish?: Partial<Finish>; /** windows, written as doors are: 'R z0 .5-1.8' */ windows?: readonly string[]; ceiling?: boolean; seed?: number }

export function dressRoom(s: Shape, sheet: Sheet, o: Dressing = {}): Dressed {
  const floor = o.floor ?? 0, H = o.high ?? 3.35, taste = o.taste ?? tasteOf(sheet), own = seedOf(sheet.id) + (o.seed ?? 0), r = dice(own), f: Finish = { ...wears(sheet, taste, own), ...o.finish }, rows = sheet.plan[floor]!.split('\n');
  const placed = placeThings(sheet, floor, taste), walls = wallsOf(sheet, floor), names: string[] = [], solids: (readonly [V3, V3])[] = [], WALL = .05, coarse = least(s) > 0; let small = 0, lamps = 0;
  const windows = (o.windows ?? []).map((at) => way({ at, to: 'window' })!);
  // floors and ceilings, one strip for each run of cells
  rows.forEach((row, z) => { for (let x = 0; x < row.length;) { const c = cellAt(rows, x + .5, z + .5); let e = x + 1; while (e < row.length && cellAt(rows, e + .5, z + .5) === c) e++; if (c) { s.quad([x, 0, z + 1], [e, 0, z + 1], [e, 0, z], [x, 0, z], f.floor, { u0: x, v0: -z }); if (o.ceiling !== false) s.quad([x, H, z], [e, H, z], [e, H, z + 1], [x, H, z + 1], f.ceiling, { u0: x, v0: z }); } x = e; } });

  for (const w of walls) s.at(w.at, w.turn, () => s.at([0, 0, WALL], 0, () => {
    const holes: Hole[] = w.holes.map((h) => [Math.max(0, h.from), 0, Math.min(w.long, h.to), h.high]), glass: Hole[] = windows.filter((q) => { const along = w.turn % 180 ? w.at[0] : w.at[2]; return q.a === w.own && (q.ax === 'x') === (w.turn % 180 !== 0) && Math.abs(q.line - along) < .6; }).map((q) => { const back = w.turn === 180 || w.turn === 90, o0 = w.turn % 180 ? w.at[2] : w.at[0]; return back ? [o0 - q.hi, .95, o0 - q.lo, 2.2] : [q.lo - o0, .95, q.hi - o0, 2.2]; });
    const cut = [...holes, ...glass], part = (y0: number, y1: number, paint: Paint): void => wallWith(s, [0, y0, w.long, y1], cut.filter((h) => h[1] < y1 && h[3] > y0).map((h) => [h[0], Math.max(y0, h[1]), h[2], Math.min(y1, h[3])]), paint, WALL * 2 + .02, f.wall);
    part(0, f.rise, f.low); part(f.rise, H, f.wall);
    const free: [number, number][] = []; let x = 0; for (const h of [...cut].sort((a, b) => a[0] - b[0])) { if (h[0] - x > .1) free.push([x, h[0]]); x = Math.max(x, h[2]); } if (w.long - x > .1) free.push([x, w.long]);
    for (const [a, b] of free) { s.box([a, f.rise - .025, 0], [b, f.rise + .025, .022], f.band, { skip: 'zxX' }); s.box([a, 0, 0], [b, .1, .016], dye(f.band, .7), { skip: 'zyxX' }); }
    for (const h of holes) { for (const X of [h[0], h[2] - .06]) s.box([X, 0, -WALL * 2], [X + .06, h[3], .035], f.band, { bevel: .008, skip: 'y' }); s.box([h[0], h[3] - .06, -WALL * 2], [h[2], h[3] + .03, .035], f.band, { bevel: .008 }); s.box([h[0] + .06, .0, -WALL * 2], [h[2] - .06, .016, .05], p('paving-slabs', [1.6, 1.5, 1.4], { grime: 0, wet: .4 }), { skip: 'y' }); }
    for (const g of glass) { const n = Math.max(2, Math.round((g[2] - g[0]) / .5)); s.quad([g[0], g[1], -.09], [g[2], g[1], -.09], [g[2], g[3], -.09], [g[0], g[3], -.09], plain([.02, .045, .075], { glow: .006, wet: 1 })); for (let i = 0; i < 9; i++) { const X = between(r, g[0] + .06, g[2] - .16), y = between(r, g[1] + .1, g[3] - .2); s.quad([X, y, -.088], [X + .05, y, -.088], [X + .05, y + .075, -.088], [X, y + .075, -.088], plain(pick(r, [[1, .55, .2], [1, .7, .35], [.5, .8, 1], [1, .15, .4]] as RGB[]), { glow: between(r, .015, .06) })); } for (let i = 0; i <= n; i++) { const X = g[0] + (g[2] - g[0] - .04) * i / n; s.box([X, g[1], -.08], [X + .04, g[3], -.03], f.band); } for (const y of [g[1], g[1] + (g[3] - g[1]) * .62, g[3] - .04]) s.box([g[0], y, -.08], [g[2], y + .04, -.03], f.band); s.box([g[0] - .08, g[1] - .05, -.04], [g[2] + .08, g[1], .1], f.band, { bevel: .01 }); const c = dyed(CLOTHS[(own >>> 6) % CLOTHS.length]!); s.tube([[g[0] - .12, g[3] + .06, .06], [g[2] + .12, g[3] + .06, .06]], .01, BRASS, 5); hung(s, [g[0] - .1, g[0] + .28], g[3] + .06, g[3] - g[1] + .18, .06, c, { folds: 4, deep: .025, seed: 1 }); hung(s, [g[2] - .16, g[2] + .1], g[3] + .06, g[3] - g[1] + .12, .06, c, { folds: 3, deep: .025, seed: 2 }); }
    // where people patched it
    for (const [a, b] of free) if (b - a > 1.2 && r() < .5) { const X = between(r, a + .1, b - .7), y = between(r, .3, 2), c = p('concrete-plain', [1.4, 1.35, 1.25], { grime: .2 }); s.box([X, y, 0], [X + .4, y + .3, .007], c, { bevel: .003, skip: 'z' }); s.box([X + .15, y + .22, 0], [X + .58, y + .42, .008], dye(c, .9), { bevel: .003, skip: 'z' }); }
    if (!coarse) for (const [a, b] of free) if (b - a > .8) for (let i = 0; i < f.bills; i++) if (r() < .5) { const X = between(r, a + .05, b - .5), y = between(r, 1.45, 2.2), W = between(r, .18, .36), h = W * between(r, 1, 1.5); s.box([X, y, .001], [X + W, y + h, .004 + i * .0015], pick(r, [PAPER, PAPER, dyed([.4, .05, .04]), dyed([.34, .27, .08]), dyed([.1, .2, .22])]), { skip: 'zxXyY' }); s.box([X + W * .2, y + h * .3, .0045 + i * .0015], [X + W * .8, y + h * .75, .005 + i * .0015], pick(r, [BLACK, dyed([.4, .06, .04]), dyed([.12, .2, .24])]), { skip: 'zxXyY' }); }
    dressWall(w, cut);
  }));
  for (const w of walls) { const boxes: [number, number, number, number][] = []; let x = 0; for (const h of [...w.holes].sort((a, b) => a.from - b.from)) { if (h.from > x) boxes.push([x, h.from, 0, H]); boxes.push([h.from, h.to, h.high, H]); x = h.to; } if (x < w.long) boxes.push([x, w.long, 0, H]); for (const [a, b, y0, y1] of boxes) { const [X, , Z] = w.at; const lo: V3 = w.turn === 0 ? [X + a, y0, Z - .1] : w.turn === 180 ? [X - b, y0, Z] : w.turn === -90 ? [X, y0, Z + a] : [X - .1, y0, Z - b], hi: V3 = w.turn === 0 ? [X + b, y1, Z] : w.turn === 180 ? [X - a, y1, Z + .1] : w.turn === -90 ? [X + .1, y1, Z + b] : [X, y1, Z - a]; solids.push([lo, hi]); } }

  // the sheet's things, and what lies on them
  const words = `${sheet.id} ${sheet.who} ${sheet.one}`;
  const used = new Set<string>(), tops = LOOKS.filter((l) => l.kind === 'top');
  for (const q of placed) { const [w, d, h] = sizeOf(q.look), t = q.thing, slip = SETS.has(t.name) || t.name === 'chair' ? between(r, -5, 5) : 0; names.push(q.look.name);
    s.at([t.x, 0, t.z], q.turn + slip * (t.name === 'stool' ? 4 : t.name === 'table' ? 1 : .15), () => { q.look.draw(s, dice(q.seed), [w, d, h]);
      const wish = ON[t.name] ?? []; for (const top of q.look.tops ?? []) { let x = top[0]; const many = Math.max(1, Math.round((top[2] - top[0]) * between(r, 1.6, 3.2))); for (let i = 0; i < many; i++) { const lots = MANY.find(([w]) => w.test(words))?.[1], can2 = wish.filter((n) => !used.has(n)), name = lots && r() < .7 && (wish.length || top[3] - top[1] > .2) ? lots : pick(r, can2.length ? can2 : wish), l = tops.find((v) => v.name === name); if (!l) break; const [W, D] = sizeOf(l); if (x + W > top[2] + .03 || D > top[3] - top[1] + .06) continue; used.add(name); const X = x + W / 2 + between(r, 0, Math.max(0, Math.min(.15, top[2] - x - W))), Z = between(r, top[1] + D / 2, Math.max(top[1] + D / 2, top[3] - D / 2)); s.at([X, top[4], Z], between(r, -16, 16), () => l.draw(s, dice(q.seed + i * 7 + 1), sizeOf(l))); names.push(name); small++; x = X + W / 2 + .04; } }
    }); }
  if (f.rug && !coarse) { const t = placed.find((q) => q.thing.name === 'table') ?? placed.find((q) => ['bed', 'bunk', 'desk', 'bench'].includes(q.thing.name)); if (t) { const c = dyed(CLOTHS[(own >>> 7) % CLOTHS.length]!, { grime: .9 }), b = dyed([.3, .22, .1]), W = 1.25, D = .85, off = t.look.kind === 'table' ? 0 : .9, a = t.turn * Math.PI / 180, x = t.thing.x + Math.sin(a) * off, z = t.thing.z + Math.cos(a) * off; if (cellAt(rows, x + W, z) && cellAt(rows, x - W, z) && cellAt(rows, x, z + D) && cellAt(rows, x, z - D)) s.at([x, .004, z], between(r, -4, 4), () => { s.box([-W, 0, -D], [W, .008, D], b, { skip: 'y' }); s.box([-W + .12, .008, -D + .12], [W - .12, .011, D - .12], c, { skip: 'y' }); s.box([-W + .3, .011, -D + .3], [W - .3, .013, D - .3], dye(c, .6), { skip: 'y' }); cloth(s, (u, v) => [W - .02 - u * .16, .014 + Math.sin(u * 3) * .04, D - .3 + (1 - v) * .28], 4, 2, c, {}); }); } }

  // what gathers along the foot of the walls, close in and never by a door
  let heaps = 0; if (!coarse) for (const w of walls) { const a = -w.turn * Math.PI / 180, ux = Math.cos(a), uz = Math.sin(a); let x = between(r, .15, .6); while (x < w.long - .5) { const W = between(r, .3, .5), cx = x + W / 2, X = w.at[0] + cx * ux - .22 * uz, Z = w.at[2] + cx * uz + .22 * ux, free = w.holes.every((h) => cx < h.from - .55 || cx > h.to + .55) && placed.every(({ thing: t }) => Math.abs(X - t.x) > t.hx + .36 || Math.abs(Z - t.z) > t.hz + .36); if (free && r() < .62) { s.at(w.at, w.turn, () => s.at([cx, 0, .25], 0, () => heap(s, r, taste))); heaps++; x += W + between(r, .1, .9); } else x += .35; } }
  // what hangs from the ceiling: the umbrellas of a mender, or a line of washing where people live
  if (!coarse) { const c = rows.map((row, z) => [...row].map((_, x) => [x, z] as const)).flat().filter(([x, z]) => cellAt(rows, x + .5, z + .5) === cellAt(rows, .5, .5));
    if (/umbrella/i.test(words)) for (let i = 0; i < 40; i++) { const [x, z] = c[Math.floor(r() * c.length)]!, X = x + r(), Z = z + r(), y = H - between(r, .02, .3), k = dyed(pick(r, [[.02, .02, .025], [.25, .03, .03], [.32, .2, .07], [.03, .1, .12], [.12, .13, .06]] as RGB[]), { wet: .4 }); s.tube([[X, H, Z], [X, y, Z]], .004, DARK, 3); s.tube([[X, y - .06, Z], [X, y, Z], [X + .03, y + .02, Z], [X + .05, y - .03, Z]], .009, WOOD, 4); turned(s, [X, y - .72, Z], [[.006, 0], [.028, .3], [.04, .55], [.01, .66]], k, 7); }
    else if (sheet.job === 'home' || sheet.job === 'secret' || taste === 'poor') { const long = run(rows, .5, 1.3, 1, 0); if (long > 2) { const y = 2.35, x1 = .5 + long - .06; wire(s, [.06, y, 1.3], [x1, y + .1, 1.3], .08, .005); let x = .5; while (x < x1 - .7) { const W = between(r, .35, .8); if (r() < .75) hung(s, [x, x + W], y + .0 - Math.sin(x / x1 * 3.14) * .05, between(r, .45, .95), 1.3, dyed(pick(r, CLOTHS)), { folds: 3, deep: .02, seed: x }); x += W + between(r, .06, .5); } } } }

  // lamps: one to every space, two where it is long; and the wire that feeds each
  const spaces = new Map<string, number[]>(); rows.forEach((row, z) => [...row].forEach((_, x) => { const c = cellAt(rows, x + .5, z + .5); if (c) { const b = spaces.get(c) ?? [99, 99, 0, 0]; spaces.set(c, [Math.min(b[0]!, x), Math.min(b[1]!, z), Math.max(b[2]!, x + 1), Math.max(b[3]!, z + 1)]); } }));
  for (const [c, [x0, z0, x1, z1]] of spaces) { const long = Math.max(x1! - x0!, z1! - z0!), n = long > 6.5 ? 2 : 1, wide = x1! - x0! >= z1! - z0!; for (let i = 0; i < n; i++) { let x = wide ? x0! + long * (i + .5) / n : (x0! + x1!) / 2, z = wide ? (z0! + z1!) / 2 : z0! + long * (i + .5) / n; const over = i ? undefined : placed.map((q) => q.thing).find((t) => ['table', 'bench', 'counter', 'cutting', 'steel', 'press', 'desk'].includes(t.name) && Math.hypot(t.x - x, t.z - z) < 1.9 && cellAt(rows, t.x, t.z) === c); if (over) { x = over.x; z = over.z; } if (cellAt(rows, x, z) !== c) continue; hangLamp(x, z, i === 1 && r() < .3); } }
  if (f.pipes && !coarse) for (const w of walls.filter((v) => v.long > 3).slice(0, 3)) s.at(w.at, w.turn, () => { for (let i = 0; i < 2 + own % 2; i++) s.tube([[0, H - .14 - i * .11, .13], [w.long, H - .14 - i * .11, .13]], .03 + (i % 2) * .018, i % 2 ? p('metal-flaking', [.9, .7, .6], { grime: 1 }) : p('metal-sheet', [1, .95, .85], { grime: .9 }), 7); for (let x = .4; x < w.long; x += 1.3) s.box([x, H - .4, .05], [x + .025, H, .2], STEEL); });
  return { placed, small: small + heaps, finish: f, taste, lamps, solids, names };

  /** what hangs on a stretch of wall, where no door is and no tall thing stands before it */
  function dressWall(w: Wall, cut: readonly Hole[]): void {
    const all = LOOKS.filter((l) => l.kind === 'wall' && l.taste.includes(taste) && !names.includes(l.name)), many = Math.round(w.long / 1.5 * between(r, .8, 1.3)); let left = all; const a = -w.turn * Math.PI / 180, ux = Math.cos(a), uz = Math.sin(a), full: [number, number, number, number][] = cut.map((h) => [h[0] - .1, h[2] + .1, h[1] - .1, h[3] + .12]);
    for (const { thing: t } of placed) { const X = t.x - w.at[0], Z = t.z - w.at[2], u = X * ux + Z * uz, off = -X * uz + Z * ux, hu = w.turn % 180 ? t.hz : t.hx, ho = w.turn % 180 ? t.hx : t.hz; if (off > 0 && off - ho < .35) full.push([u - hu - .03, u + hu + .03, 0, t.high + .3]); }
    for (let i = 0; i < many * 5 && left.length && full.length < many + cut.length + placed.length; i++) { const l = pick(r, left), [W, D, h] = sizeOf(l), y = l.up ?? 1.4, x = between(r, .1 + W / 2, w.long - .1 - W / 2); if (w.long < W + .3 || y + h > H - .3 || full.some((q) => x + W / 2 > q[0] && x - W / 2 < q[1] && y + h > q[2] && y < q[3])) continue; full.push([x - W / 2 - .15, x + W / 2 + .15, y, y + h]); left = left.filter((q) => q !== l); names.push(l.name); s.at([x, y, D / 2 + .002], 0, () => l.draw(s, dice(own + i), sizeOf(l))); small++; }
  }
  function hangLamp(x: number, z: number, dead: boolean): void {
    const kind = f.lamp, glow = (c: RGB, k: number): Paint => dead ? dyed(kind === 'lantern' ? [.2, .03, .02] : [.3, .27, .2]) : plain(c, { glow: k }), y = kind === 'panel' ? H - .1 : kind === 'tube' ? H - .5 : kind === 'bulb' ? H - .75 : H - 1.05; lamps++;
    if (kind === 'panel') { s.box([x - .62, H - .09, z - .16], [x + .62, H, z + .16], INOX, { skip: 'Y' }); s.box([x - .58, H - .1, z - .12], [x + .58, H - .09, z + .12], glow(f.light, .4), { skip: 'Y' }); }
    else if (kind === 'tube') { for (const q of [-.5, .5]) s.tube([[x + q, H, z], [x + q, y + .05, z]], .004, INOX, 3); s.box([x - .65, y + .01, z - .05], [x + .65, y + .06, z + .05], plain([.4, .4, .37]), { bevel: .01 }); s.tube([[x - .6, y - .01, z], [x + .6, y - .01, z]], .018, glow(f.light, .7), 8, true); }
    else { s.tube([[x, H, z], [x, y + .16, z]], .005, BLACK, 4); can(s, [x, y + .09, z], .022, .07, BLACK, 7); if (kind === 'shade' || kind === 'bulb') ball(s, [x, y + .05, z], .042, glow(f.light, .85), 9, 1.2); if (kind === 'shade') { const c = painted([.05, .17, .12], { wet: .6 }); turned(s, [x, y + .03, z], [[.21, 0], [.18, .05], [.06, .12], [.03, .16]], c, 16); turned(s, [x, y + .034, z], [[.03, .13], [.195, 0]], ENAMEL, 16); } if (kind === 'paper') turned(s, [x, y - .16, z], [[.06, 0], [.12, .02], [.18, .06], [.215, .115], [.22, .16], [.2, .215], [.15, .265], [.06, .31]], glow([f.light[0], f.light[1] * 1.1, f.light[2] * 1.3], .16), 16); if (kind === 'lantern') { turned(s, [x, y - .2, z], [[.09, 0], [.15, .035], [.195, .1], [.21, .18], [.195, .26], [.15, .325], [.09, .36]], glow([1, .16, .05], .2), 16); for (const v of [-.21, .15]) can(s, [x, y + v, z], .095, .03, BRASS, 12); s.tube([[x, y - .2, z], [x, y - .45, z]], .015, dyed([.42, .05, .03]), 5); } }
    if (!coarse && kind !== 'panel') { const w = run(rows, x, z, -1, 0) - .1; wire(s, [x, H - .01, z], [x - w, H - .06, z + .1], .09, .006); }
    if (!dead) s.lamp({ at: [x, y - .22, z], colour: f.light, power: f.power * 1.5, reach: 8, kind: 'room' });
  }
}
/** One little heap of what people keep on the floor, .45 wide and .4 deep, its back to the wall at z = -.2. */
function heap(s: Shape, r: Dice, taste: Taste): void {
  const n = Math.floor(r() * 10), c = pick(r, CLOTHS);
  if (n === 0) { let y = 0; for (let i = 0; i < 7; i++) { const t = between(r, .03, .07); s.at([0, y, 0], between(r, -8, 8), () => { s.box([-.17, 0, -.14], [.17, t, .14], i % 3 ? PAPER : dyed([.3, .27, .2]), { skip: 'y' }); }); y += t; } s.box([-.012, 0, .13], [.012, y, .155], dyed([.3, .2, .08])); } // newspapers, tied up
  else if (n === 1) for (let i = 0; i < 3; i++) shoe(s, [-.17 + i * .17, 0, .02], dyed(pick(r, [[.05, .03, .02], [.02, .02, .022], [.3, .05, .05], [.05, .1, .24]] as RGB[]), { wet: .4 }), 88 + between(r, -14, 14), i !== 1);
  else if (n === 2) { s.tube([[-.08, .3, .02], [0, 1.42, -.17]], .013, PALE, 6, true); turned(s, [-.09, .01, .03], [[.13, 0], [.1, .15], [.03, .3]], dyed([.3, .2, .08]), 9); turned(s, [.13, 0, .02], [[.09, 0], [.12, .24], [.13, .25], [.115, .25], [.09, .02], [0, .02]], plastic(pick(r, PLASTICS)), 12); }
  else if (n === 3) for (let i = 0; i < 7; i++) turned(s, [-.17 + (i % 4) * .1, 0, -.1 + Math.floor(i / 4) * .11 + r() * .02], [[.034, 0], [.036, .16], [.012, .22], [.014, .27], [0, .27]], plain(pick(r, [[.02, .07, .03], [.12, .05, .01], [.36, .36, .32]] as RGB[]), { wet: 1 }), 8);
  else if (n === 4) { s.at([-.02, 0, 0], between(r, -6, 6), () => { s.box([-.2, 0, -.16], [.2, .3, .16], CARD, { bevel: .008 }); s.at([.02, .3, 0], 9, () => { s.box([-.16, 0, -.13], [.16, .22, .13], dye(CARD, 1.25), { bevel: .008 }); s.box([-.1, .06, .131], [.04, .15, .132], PAPER, { skip: 'z' }); }); }); }
  else if (n === 5) { turned(s, [0, 0, 0], [[.12, 0], [.17, .16], [.19, .34], [.16, .4], [.165, .43], [.14, .43], [.14, .36], [0, .36]], p('tile-brown', [1.4, 1, .8], { wet: .6 }), 14); turned(s, [0, .42, 0], [[.17, 0], [.16, .02], [0, .03]], PLANK, 14); }
  else if (n === 6) { const q = dyed(c, { wet: .2 }); for (const [x, h] of [[-.1, 1.15], [.03, .95], [.14, 1.28]] as const) s.tube([[x, 0, .03], [x + .02, h, -.13]], .042, x > 0 && x < .1 ? q : dyed([.32, .26, .15]), 9, true); } // rolled mats
  else if (n === 7) { s.box([-.2, 0, -.13], [.2, .19, .13], taste === 'company' ? painted([.12, .16, .15]) : painted([.3, .06, .04]), { bevel: .01 }); s.tube([[-.1, .19, 0], [-.08, .25, 0], [.08, .25, 0], [.1, .19, 0]], .009, INOX, 5); s.at([.05, .0, .16], 30, () => { s.box([-.1, 0, -.012], [.08, .012, .012], INOX); }); }
  else if (n === 8) { soft(s, [0, 0, 0], [.38, .34, .32], dyed(c), 2, 10); soft(s, [.05, .28, -.02], [.28, .2, .24], dyed(pick(r, CLOTHS)), 4, 9); }
  else { s.box([-.2, .0, -.15], [.2, .06, .15], PLANK, { bevel: .006 }); for (const [x, z, q] of [[-.09, 0, .09], [.1, -.03, .07]] as const) { turned(s, [x, .06, z], [[q * .7, 0], [q, .15], [q * 1.08, .16], [q * .85, .16], [0, .13]], p('tile-brown', [1.6, 1.1, .9]), 11); for (let i = 0; i < 12; i++) { const a = i * 2.4, l = between(r, .08, .2), y = .22 + between(r, .06, .3); s.quad([x, .2, z], [x + Math.cos(a) * l * .5 + .02, y, z + Math.sin(a) * l * .4], [x + Math.cos(a) * l, y - .03, z + Math.sin(a) * l * .5], [x + Math.cos(a) * l * .5 - .02, y + .02, z + Math.sin(a) * l * .4], dyed([.03, .11, .03], { wet: .5 }), { normal: [0, .8, .6] }); } } }
}

/** How much two dressed rooms share, 0 to 1: finishes count for a half, things for the rest. Rooms over .5 look like copies. */
export function likeness(a: Dressed, b: Dressed): number {
  const key = (q: Paint): string => q.scan + (q.tint ?? []).map((v) => v.toFixed(1)).join(), marks = (d: Dressed): string[] => [key(d.finish.wall), key(d.finish.low), key(d.finish.floor), d.finish.lamp, d.finish.light.join()], x = marks(a), y = marks(b), A = new Set(a.names), B = new Set(b.names);
  return x.filter((v, i) => v === y[i]).length / x.length / 2 + [...A].filter((v) => B.has(v)).length / Math.max(1, new Set([...A, ...B]).size) / 2;
}
