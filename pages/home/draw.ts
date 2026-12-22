// The lane and its five rooms, drawn and solid: walls, doorways, the parts helper's dressed rooms, and the things that can be taken.
import * as THREE from 'three/webgpu';
import type { BoxCol } from '../../src/core/physics';
import { out } from '../../src/enter/folk';
import type { Owned } from '../../src/enter/homes';
import { doorway, sway } from '../../src/look/doors/doors';
import { wallWith, type Hole } from '../../src/look/parts/parts';
import { Shape, type V3 } from '../../src/look/parts/shape';
import { p, plain } from '../../src/look/things/make';
import { dressRoom } from '../../src/look/things/room';
import { way } from '../../src/plan/rooms/sheet';
import type { Mover, Place } from '../parts/stage';
import { before, ENDS, moved, PLOTS, THICK, WIDE, type Plot } from '../../tests/enter/lane';

type Box = readonly [V3, V3];
const HIGH = 7.5, col = ([a, b]: Box): BoxCol => ({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, hx: Math.max(.01, (b[0] - a[0]) / 2), hy: Math.max(.01, (b[1] - a[1]) / 2), hz: Math.max(.01, (b[2] - a[2]) / 2) });

/** each thing of theirs, on its own, so that it is gone when he has it: its middle at 0, its foot on what it stands on */
const LOOKS: Readonly<Record<string, (s: Shape) => void>> = {
  tin: (s) => { const c = plain([.42, .07, .04]); s.box([-.12, 0, -.08], [.12, .11, .08], c, { bevel: .01 }); s.box([-.125, .11, -.085], [.125, .135, .085], plain([.5, .36, .1]), { bevel: .008 }); s.box([-.03, .135, -.01], [.03, .15, .01], plain([.5, .36, .1])); },
  cleaver: (s) => { s.box([-.11, 0, -.05], [.1, .012, .05], plain([.6, .62, .64])); s.box([.1, 0, -.018], [.23, .026, .018], plain([.16, .07, .03]), { bevel: .006 }); },
  umbrella: (s) => { s.tube([[0, -.35, 0], [0, .42, 0]], .014, plain([.2, .1, .04]), 6); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; s.tube([[0, .4, 0], [Math.cos(a) * .05, .05, Math.sin(a) * .05], [Math.cos(a) * .025, -.25, Math.sin(a) * .025]], .024, plain([.55, .42, .16]), 5); } },
  radio: (s) => { s.box([-.15, 0, -.07], [.15, .2, .07], plain([.3, .14, .05]), { bevel: .012 }); s.box([-.13, .03, .07], [.02, .17, .076], plain([.55, .44, .25])); s.box([.04, .1, .07], [.13, .17, .078], plain([1, .75, .3], { glow: .5 })); s.tube([[.085, .05, .07], [.085, .05, .09]], .022, plain([.05, .05, .05]), 8); },
  box: (s) => { s.box([-.13, 0, -.09], [.13, .09, .09], plain([.36, .26, .14]), { bevel: .006 }); s.box([-.13, .09, -.03], [.13, .093, .03], plain([.6, .55, .4])); },
  jar: (s) => { s.tube([[0, 0, 0], [0, .12, 0]], .065, plain([.75, .5, .1]), 12); s.tube([[0, .12, 0], [0, .19, 0]], .068, plain([.3, .36, .36]), 12); s.tube([[0, .19, 0], [0, .215, 0]], .072, plain([.4, .06, .04]), 12); },
  drill: (s) => { s.box([-.1, 0, -.05], [.1, .02, .05], plain([.08, .08, .08])); s.tube([[0, .02, 0], [0, .2, 0]], .022, plain([.62, .42, .12]), 8); s.tube([[0, .18, 0], [.12, .16, .02]], .018, plain([.62, .42, .12]), 8); s.tube([[.12, .16, .02], [.17, .12, .03]], .006, plain([.6, .6, .62]), 6); },
};
/** what hangs or stands out before each door, so that he knows it again */
const DOOR: Readonly<Record<string, { seed: number; high: number }>> = { 'noodle shop': { seed: 31, high: 2.45 }, 'umbrella mender': { seed: 12, high: 2.4 }, dentist: { seed: 43, high: 2.45 }, 'mah-jong den': { seed: 24, high: 2.5 }, 'radio girl': { seed: 55, high: 2.4 } };

/** a room's own hole in the lane's wall, as wallWith wants it: x along the lane as seen from it */
const hole = (q: Plot, at: string): Hole | null => { const w = way({ at, to: 'window' })!, a = w.ax === 'x' ? out(q.frame, w.line, w.lo) : out(q.frame, w.lo, w.line), b = w.ax === 'x' ? out(q.frame, w.line, w.hi) : out(q.frame, w.hi, w.line); if (Math.abs(a.z - b.z) > .1 || Math.min(Math.abs(a.z + THICK), Math.abs(a.z - WIDE - THICK)) > .1) return null; const x = [a.x, b.x].sort((c, d) => c - d) as [number, number]; return [x[0], .95, x[1], 2.05]; };

export interface Built { place: Place; solids: BoxCol[]; /** the same without the two unseen walls that keep him in the lane: guards come round its ends */ open: BoxCol[]; triangles: number }
export function build(taken: (home: string, thing: Owned) => boolean, homes: Readonly<Record<string, { owned: readonly Owned[] }>>, hour: number): Built {
  /** what the room would have drawn itself */ const pieces = new Map<Owned, ReturnType<typeof dressRoom>['takes'][number]>();
  const lane = new Shape(), wet = new Shape(), shapes: Record<string, Shape> = { lane }, stops: Box[] = [], hard: Box[] = [], movers: Mover[] = [], [x0, x1] = ENDS;
  for (const q of PLOTS) {
    const s = (shapes[q.id] = new Shape()), { small, frame } = q;
    s.at([frame.x, 0, frame.z], frame.turn, () => {
      const d = dressRoom(s, small.sheet, { windows: small.windows, high: small.high, view: small.view, without: homes[q.id].owned.flatMap((x) => x.mark ?? []) });
      for (const x of homes[q.id].owned) { const own = d.takes.find((t) => t.mark === x.mark); if (own) pieces.set(x, own); }
      for (const b of d.solids) { stops.push(moved(frame, b)); hard.push(moved(frame, b)); } for (const b of d.over) hard.push(moved(frame, b));
      for (const { thing: t } of d.placed) hard.push(moved(frame, [[t.x - t.hx, 0, t.z - t.hz], [t.x + t.hx, t.high, t.z + t.hz]]));
      for (const at of small.windows ?? []) { const w = way({ at, to: 'window' })!, a = w.line < .3 ? -.05 : w.line, b = w.line < .3 ? 0 : w.line + .05; hard.push(moved(frame, w.ax === 'x' ? [[a, 0, w.lo], [b, small.high, w.hi]] : [[w.lo, 0, a], [w.hi, small.high, b]])); }
      // (a second door leads to a stair that is not here: it is shut)
      for (const e of small.sheet.doors.slice(1)) { const w = way(e)!; s.at([w.line, 0, (w.lo + w.hi) / 2], 90, () => doorway(s, { seed: 77, open: false, wide: w.hi - w.lo, high: 2.4, thick: .1 })); hard.push(moved(frame, [[w.line - .1, 0, w.lo], [w.line, 2.6, w.hi]])); stops.push(moved(frame, [[w.line - .1, 0, w.lo], [w.line, 2.6, w.hi]])); }
    });
    const lid = moved(frame, [[-.1, small.high, -.1], [q.wide + .1, small.high + .25, q.deep + .1]]); stops.push(lid); hard.push(lid);
    for (const x of homes[q.id].owned) { const shape = new Shape(), own = pieces.get(x), [px, py, pz] = own?.at ?? x.at, at = out(frame, px, pz, py), here = new THREE.Matrix4().makeRotationY((frame.turn + (own ? own.turn : q.id === 'radio girl' || q.id === 'umbrella mender' ? 90 : 0)) * Math.PI / 180).setPosition(at.x, at.y, at.z); if (own) own.draw(shape); else LOOKS[x.look](shape); movers.push({ shape, at: (_s, m) => { if (taken(q.id, x)) m.makeScale(0, 0, 0); else m.copy(here); } }); }
  }
  // the lane's two walls, with a hole for each door and each window on to it
  for (const south of [false, true]) {
    const mine = PLOTS.filter((q) => q.door.south === south), flip = (h: Hole): Hole => (south ? [-h[2], h[1], -h[0], h[3]] : h), holes: Hole[] = mine.flatMap((q): Hole[] => [[q.door.x - q.door.half, 0, q.door.x + q.door.half, DOOR[q.id].high] as Hole, ...(q.small.windows ?? []).map((w) => hole(q, w)).filter((h): h is Hole => !!h)]);
    lane.at([0, 0, south ? WIDE : 0], south ? 180 : 0, () => {
      wallWith(lane, south ? [-x1, 0, -x0, HIGH] : [x0, 0, x1, HIGH], holes.map(flip), p(south ? 'concrete-stained' : 'plaster-mossy', [.85, .86, .88], { wet: .5, grime: 1 }), THICK);
      for (const q of mine) lane.at([south ? -q.door.x : q.door.x, 0, 0], 0, () => { for (const w of doorway(lane, { seed: DOOR[q.id].seed, open: true, wide: q.door.half * 2, high: DOOR[q.id].high, thick: THICK, plan: { veil: 'none' } })) { const shape = new Shape(); w.draw(shape); const world = new THREE.Matrix4().makeRotationY(south ? Math.PI : 0).setPosition(q.door.x, 0, south ? WIDE : 0); movers.push({ shape, at: (t, m) => { sway(w, t, m, world); } }); } });
      for (let i = 0; i < 7; i++) { const X = (south ? -x1 : x0) + 1.4 + i * 2.6; lane.pane({ at: [X, 3.9 + (i % 3) * .25, .01], wide: 1.1, tall: 1.3, lit: (i * 7 + (south ? 3 : 0)) % 5 < 3 ? .75 : 0, room: (i * 3 + (south ? 1 : 0)) % 8 }); lane.box([X - .1, 3.72 + (i % 3) * .25, 0], [X + 1.2, 3.8 + (i % 3) * .25, .22], p('concrete-plain', [.7, .7, .72], { wet: .6, grime: 1 }), { bevel: .02 }); }
    });
    // (solid all along, but for the doors)
    const z0 = south ? WIDE : -THICK, z1 = z0 + THICK; let x = x0 as number; for (const q of [...mine].sort((a, b) => a.door.x - b.door.x)) { hard.push([[x, 0, z0], [q.door.x - q.door.half, HIGH, z1]]); hard.push([[q.door.x - q.door.half, DOOR[q.id].high, z0], [q.door.x + q.door.half, HIGH, z1]]); x = q.door.x + q.door.half; } hard.push([[x, 0, z0], [x1, HIGH, z1]]);
  }
  stops.push(...hard.filter((b) => b[1][1] === HIGH));
  const ends: Box[] = [];
  // its ends: a turn, and a lit wall beyond it
  for (const [x, side] of [[x0, -1], [x1, 1]] as const) {
    lane.at([x + side * 2.4, 0, WIDE / 2], side < 0 ? 90 : -90, () => { wallWith(lane, [-6, 0, 6, HIGH], [], p('concrete-boards', [.6, .64, .7], { wet: .6, grime: 1 }), .3); for (const [X, Y] of [[-1.2, 1.4], [.4, 4], [-1.6, 4.4]] as const) lane.pane({ at: [X, Y, .02], wide: 1.1, tall: 1.3, lit: .8, room: 3 }); });
    stops.push([[x + side * 2.4 - .2, 0, -4], [x + side * 2.4 + .2, HIGH, WIDE + 4]]); const end: Box = [[x + (side < 0 ? -.3 : 0), 0, -1], [x + (side < 0 ? 0 : .3), 4, WIDE + 1]]; ends.push(end); hard.push(end);
    lane.lamp({ at: [x + side * 1.2, 2.9, WIDE / 2], colour: [1, .42, .3], power: 40, reach: 9, kind: 'sign' });
  }
  for (let i = 0; i < 3; i++) lane.lamp({ at: [-5.4 + i * 5.2, 3.3, i % 2 ? .5 : WIDE - .5], colour: i % 2 ? [.55, .85, 1] : [1, .66, .36], power: 46, reach: 8, kind: 'lamp' });
  wet.quad([x0 - 4, 0, WIDE], [x1 + 4, 0, WIDE], [x1 + 4, 0, 0], [x0 - 4, 0, 0], p('paving-slabs', [.6, .65, .75], { wet: 1 }));
  for (const q of PLOTS) { const z = q.door.south ? WIDE : -THICK; lane.quad([q.door.x - q.door.half, .001, z + THICK], [q.door.x + q.door.half, .001, z + THICK], [q.door.x + q.door.half, .001, z], [q.door.x - q.door.half, .001, z], p('paving-slabs', [.9, .85, .8], { wet: .4 })); }
  const floor: Box = [[-60, -1, -60], [60, 0, 60]], b = before(PLOTS[1]);
  return {
    place: { shapes, movers, wet, solids: [[[-60, -1, -60], [60, -.02, 60]], ...stops], hour, exposure: 1.5, sky: .35, spots: { lane: { eye: [b.x - 5, 1.7, WIDE / 2], at: [b.x, 1.4, WIDE / 2], fov: 70 } } },
    solids: [floor, ...hard].map(col), open: [floor, ...hard.filter((b) => !ends.includes(b)), ...stops.filter((b) => !hard.includes(b))].map(col), triangles: Object.values(shapes).reduce((n, s) => n + s.triangles, 0),
  };
}
