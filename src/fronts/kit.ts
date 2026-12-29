// What stands in a front's bays as long as nobody has drawn anything better: the street kit's parts, each in two forms. Near (level 0) one may stand right before it; at level 1, from
// some ten metres on, it is the same thing in the same place with a tenth of the triangles. A lane's own part takes the place of one of these: src/fronts/parts/<lane>.ts (form.ts).
import { SELLS, front as shopfront, shopBoard, signShape } from '../look/doors/fronts';
import { doorPlan, doorway } from '../look/doors/doors';
import { airBox, cage, homeBalcony, leanTo } from '../look/doors/hanging';
import { poles } from '../look/green/washing';
import { shutter } from '../look/kit/wreck';
import { ROOMS } from '../look/parts/panes';
import { pipes, window } from '../look/parts/parts';
import type { Paint, Shape } from '../look/parts/shape';
import { dyed, p } from '../look/things/make';
import { fills, hangs, type Bay, type Behind, type Home } from './form';
import { lampOf, seedOf } from './middle';
import { hash } from './plain';
import { household, type Household } from './households';
import { joinery, openLeaves } from './joinery';

const ROOM: Record<Home, number> = { living: ROOMS.living, kitchen: ROOMS.kitchen, bedroom: ROOMS.bedroom, workshop: ROOMS.workshop, corridor: ROOMS.corridor, mahjong: ROOMS.mahjong };
type RGB = readonly [number, number, number];
/** shutters, rails and washing, as the city's far picture has them (pages/city/facade.ts, GAY) */
const GAY: readonly RGB[] = [[.62, .1, .07], [.08, .36, .3], [.1, .22, .5], [.72, .5, .12], [.72, .7, .64]];
const gay = (seed: number, k = 1): RGB => GAY[Math.floor(hash(seed) * GAY.length)]!.map((v) => v * k) as unknown as RGB;
const FRAME = p('metal-green', [1.2, 1.25, 1.15], { wet: .3, grime: .6 }), SLAB = p('concrete-stained', [.9, .9, .92], { wet: .8, grime: 1 }), NIGHT: Paint = { scan: 'plain', tint: [.012, .012, .014] }, STEEL = p('metal-flaking', [.8, .75, .7], { wet: .6, grime: .6 }), TIN = p('metal-sheet', [.8, .78, .72], { wet: .8, grime: 1 });

/** what the panes since `from` show: the same room, lamp and curtain as the front has from afar (src/look/parts/middle.ts, glassMaterial) */
function shows(s: Shape, from: number, seed: number, o: { room?: number; lit: number; hue: number; curtain?: number; somebody?: boolean; cloth?: number }): void { for (let i = from; i < s.panes.length; i++) { const q = s.panes[i]!; s.panes[i] = { ...q, room: (o.room ?? q.room) + (o.somebody ? 16 : 0), lit: o.lit, colour: [o.hue, Math.round(Math.min(1, o.curtain ?? 0) * 7), o.cloth ?? seedOf(seed)] }; } }
/** glass with its room in a hole `wide` by `high`: with frames and a sill, or from farther off with plain bars, as many of them */
function glass(s: Shape, level: 0 | 1, wide: number, high: number, behind: Behind, sill: boolean, seed: number, fit?: { bay: Bay; home: Household; phone: boolean }): void {
  const from = s.panes.length, room = ROOM[behind.home], lit = behind.lit && .25 + .75 * behind.lit, n = Math.max(1, Math.round(wide / .8));
  if (fit) {
    s.pane({ at: [-wide / 2, 0, -.13], wide, tall: high, room, lit });
    joinery(s, fit.bay, fit.home, level, fit.phone, sill, n);
  } else if (level === 0) window(s, { at: [-wide / 2, 0], wide, tall: high, lit, room, sill, panes: n, tint: ([[1.2, 1.25, 1.15], [.9, 1.3, 1.1], [1.6, 1.5, 1.35], [.7, .9, 1.1]] as const)[seed % 4] });
  else {
    s.pane({ at: [-wide / 2, 0, -.13], wide, tall: high, room, lit }); const bar = (a: number, b: number, c: number, d: number): void => { s.quad([a, b, -.09], [c, b, -.09], [c, d, -.09], [a, d, -.09], FRAME); };
    for (let i = 0; i <= n; i++) { const x = -wide / 2 + wide * i / n; bar(Math.max(-wide / 2, x - .03), 0, Math.min(wide / 2, x + .03), high); } bar(-wide / 2, high * .68 - .03, wide / 2, high * .68 + .03); if (sill) s.box([-wide / 2 - .09, -.09, 0], [wide / 2 + .09, 0, .13], SLAB, { skip: 'zxX' });
  }
  shows(s, from, seed, { room, lit, hue: behind.own?.lamp ?? lampOf(behind.hue), curtain: behind.curtain, somebody: !!behind.somebody, ...(behind.own && { cloth: behind.own.cloth }) });
}
fills('window', (b, f, bay, { level, seat, phone }) => {
  const { wide, high } = bay.hole!, home = !seat ? household(bay) : undefined;
  glass(b.walls, level, wide, high, f.behind, !seat, bay.seed, home && { bay, home, phone });
  if (f.kind !== 'shutters') return;
  if (home) { openLeaves(b.walls, bay, home, level); return; }
  // its two leaves stand open against the wall
  const wood = dyed(gay(bay.seed * 7 + 61, .8), { grime: .5, wet: .2 }), w = Math.min(wide * .46, (bay.wide - wide) / 2 - .04); if (w < .1) return;
  for (const e of [-1, 1]) { const x = e < 0 ? -wide / 2 - w - .02 : wide / 2 + .02; b.walls.box([x, -.03, .015], [x + w, high + .03, .05], wood, { skip: 'z', bevel: level ? 0 : .008 }); if (level === 0) for (let y = .08; y < high - .06; y += .09) b.walls.box([x + .05, y, .05], [x + w - .05, y + .03, .066], wood, { skip: 'z' }); }
});
fills('balcony', (b, f, bay, { level, out, phone }) => {
  const { wide, high } = bay.hole!, home = household(bay);
  glass(b.walls, level, wide, high, f.behind, false, bay.seed, home && { bay, home, phone });
  homeBalcony(b.walls, { seed: bay.seed, wide: bay.wide * .88, out: Math.min(.95, out), far: level === 1, low: f.rail !== 'cage', kind: f.rail === 'bars' ? 'rail' : f.rail, same: true, ...(level === 0 && { leaves: b.leaves }) }); });
fills('box', (b, f, bay, { level }) => {
  const w = bay.wide * .44, h = bay.high * .8, s = b.walls, d = f.out, skin = f.tin ? TIN : SLAB; s.box([-w, .1, 0], [w, .9, d], skin, { skip: 'z' }); s.box([-w, h - .15, 0], [w, h, d + .06], skin, { skip: 'z' });
  for (const e of [-1, 1]) s.box([e < 0 ? -w : w - .08, .9, 0], [e < 0 ? -w + .08 : w, h - .15, d], skin, { skip: 'zyY' }); s.at([0, .9, d - .02], 0, () => { glass(s, level, 2 * w - .16, h - 1.05, f.behind, false, bay.seed); });
});
// (a shutter hangs loose in its hole: behind it is dark, or one saw the sky through the slits)
fills('shutter', (b, f, bay, { level }) => {
  const { wide, high } = bay.hole!, w = wide / 2 + .02, up = (f.up ?? 0) * high; b.at([0, up, 0], 0, () => { shutter(b.walls, { seed: bay.seed, wide, high: high - up }); });
  // (one that is up a little: the workshop behind it, as the form from afar shows it)
  if (up > .1) { const s = b.walls, from = s.panes.length; s.pane({ at: [-wide / 2, 0, -.13], wide, tall: up, room: ROOMS.workshop, lit: .5 }); shows(s, from, bay.seed, { lit: .5, hue: 0 }); if (level === 0) s.box([-wide / 2, 0, -.13], [wide / 2, .05, .02], SLAB, { skip: 'z' }); }
  b.walls.quad([-w, -.1, -.17], [w, -.1, -.17], [w, high + .02, -.17], [-w, high + .02, -.17], NIGHT);
});
fills('door', (b, f, bay, { level }) => {
  const { wide, high } = bay.hole!, open = !!f.home || !!f.to;
  // (the kit's lamp over a shut door is dark. Where this one is said to burn, src/fronts/lamps.ts, its glass glows)
  if (f.lit > 0 && !open) b.walls.box([-.07, high + .13, .06], [.07, high + .29, .2], { scan: 'plain', tint: doorPlan(bay.seed, false).light, glow: .3 + .4 * f.lit }, { skip: 'z' });
  if (level === 0) {
    const from = b.walls.panes.length;
    doorway(b.walls, { seed: bay.seed, open, wide, high, hall: !bay.shortHall, clear: open, plan: bay.sheltered ? { hood: 'none', lamp: 'tube' } : undefined });
    if (open && bay.shortHall) b.walls.pane({ at: [-wide / 2, 0, -.44], wide, tall: high, room: ROOMS.corridor, lit: .8 });
    shows(b.walls, from, bay.seed, { lit: .8, hue: 1 });
    return;
  }
  if (open) b.walls.pane({ at: [-wide / 2, 0, -.25], wide, tall: high, room: ROOMS.corridor, lit: .8, colour: [1, 0, seedOf(bay.seed)] }); else b.walls.quad([-wide / 2, 0, -.12], [wide / 2, 0, -.12], [wide / 2, high, -.12], [-wide / 2, high, -.12], p('metal-green', [1.4, 1.5, 1.3], { wet: .2, grime: .7 }));
});
fills('shop', (b, f, bay, { level, deep }) => {
  const { wide, high } = bay.hole!, s = b.walls, from = s.panes.length, look = { room: SELLS[f.trade].room, lit: 1, hue: SELLS[f.trade].light[2] > .9 ? 2 : hash(bay.seed + 4) < .5 ? 0 : 1, somebody: hash(bay.seed + 5) < .6 }; if (level === 0) { shopfront(s, { seed: bay.seed, canopy: !bay.insetCounter && !bay.sheltered, open: true, wide, high, trade: f.trade, deep: Math.min(1.35, deep) }); shows(s, from, bay.seed, look); return; }
  s.pane({ at: [-wide / 2, 0, -.28], wide, tall: high, room: look.room, lit: 1 }); shows(s, from, bay.seed, look); s.box([-wide / 2, 0, -.26], [wide * .22, .92, -.02], SELLS[f.trade].counter, { skip: 'zxy' });
});

hangs('cage', (b, it, _, { level }) => { cage(b.walls, { seed: it.seed, wide: Math.max(.6, it.wide - .1), tall: it.high - .1, far: level === 1, ...(level === 0 && { leaves: b.leaves }) }); });
hangs('hood', (b, it, _, { level }) => { b.walls.at([0, it.high, 0], 0, () => { leanTo(b.walls, { seed: it.seed, wide: it.wide, out: it.out, far: level === 1 }); }); });
hangs('airbox', (b, it, _, { level }) => { airBox(b.walls, { seed: it.seed, far: level === 1 }); });
hangs('pipe', (b, it, _, { level }) => { if (level === 0) pipes(b.walls, { from: 0, to: it.high, count: 1 + it.seed % 2, radius: .05 }); else b.walls.box([-.05, 0, .02], [.05, it.high, .12], STEEL, { skip: 'zyY' }); });
hangs('washing', (b, it, _, { level }) => {
  // (the same clothes from near and far: bright patches that turned into pale shirts were seen)
  b.at([0, it.high * .6, 0], 0, () => { poles(b.washing, b.walls, { seed: it.seed, wide: it.wide, out: it.out, near: level === 0 ? 1 : 0, rows: 1 }); });
});
hangs('board', (b, it, _, { level }) => {
  if (it.high < .24) return; const id = it.word ?? SELLS[it.trade ?? 'tea'].word, s = b.walls, from = s.boards.length; if (level === 0) shopBoard(s, id, { wide: it.wide, seed: it.seed, tall: it.high, lit: !!it.lit && !it.selfLit });
  else { const W = Math.min(it.wide - .3, (it.high - .14) * signShape(id)), H = W / signShape(id); s.box([-it.wide / 2, 0, 0], [it.wide / 2, it.high, .1], p('wood-dark', [1.2, .5, .35], { grime: .5 }), { skip: 'zxXy' }); s.board({ id, at: [-W / 2, (it.high - H) / 2, .105], wide: W, tall: H, glow: 0 }); }
  if (it.lit) for (let i = from; i < s.boards.length; i++) s.boards[i] = { ...s.boards[i]!, glow: .6 };
});
hangs('awning', (b, it, _, { level }) => { b.walls.at([0, it.high, 0], 0, () => { leanTo(b.walls, { seed: it.seed, wide: it.wide, out: it.out, far: level === 1 }); }); });
