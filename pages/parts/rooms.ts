// The five small rooms of the test page (tests/look/small-rooms.ts), dressed, with what stands outside their open windows.
import { Rough, LEAST, p, plain } from '../../src/look/things/make';
import { Shape, type V3 } from '../../src/look/parts/shape';
import { dressRoom, likeness, tasteOf } from '../../src/look/things/room';
import { dice } from '../../src/look/stand/street';
import { way } from '../../src/plan/rooms/sheet';
import { SMALL } from '../../tests/look/small-rooms';
import type { Shown } from './places';

/** walls across a crack of a lane, and towers behind them, with their lit windows. The window looks along -z from the origin */
function outside(s: Shape, x: number, z: number, turn: number, seed: number): void {
  const r = dice(seed);
  s.at([x, 0, z], turn, () => {
    for (const [d, w, n] of [[4.6, 4, 7], [15, 7, 7], [34, 11, 9]] as const) for (let i = 0; i < n; i++) {
      const X = (i - (n - 1) / 2) * w * 1.04, c = p(r() < .5 ? 'concrete-stained' : 'concrete-boards', [.7, .74, .8], { wet: .6, grime: 1 }), h = 14 + d * 1.6 * r() + d, back = d + r() * 2.4;
      s.box([X - w / 2, -12, -back - 3], [X + w / 2, h, -back], c, { skip: 'zyY' });
      for (let y = -9; y < h - 2; y += 2.9) for (let k = 0; k < Math.floor(w / 2.3); k++) {
        const q = X - w / 2 + 1.2 + k * 2.3; s.pane({ at: [q - .55, y + .7, -back + .02], wide: 1.1, tall: 1.35, lit: r() < .7 ? .6 + r() * .4 : 0, room: Math.floor(r() * 8) });
        if (r() < .45) s.box([q - .85, y + .45, -back], [q + .85, y + (r() < .5 ? .8 : 2.3), -back + .6], p('metal-flaking', [.6, .6, .62], { wet: .7, grime: 1 }), { skip: 'z' });
      }
    }
    for (const [X, Y, w, h, c] of [[-1.7, 2.5, .5, 1.9, [1, .16, .3]], [1.5, 3.1, 1.7, .5, [.15, .85, .8]]] as const) { s.box([X - w / 2, Y, -4.5], [X + w / 2, Y + h, -4.38], plain([.03, .03, .035])); s.box([X - w / 2 + .05, Y + .05, -4.38], [X + w / 2 - .05, Y + h - .05, -4.36], plain(c, { glow: .35 }), { skip: 'z' }); s.lamp({ at: [X, Y + h / 2, -3.7], colour: c, power: 95, reach: 11, kind: 'sign' }); }
  });
}

export function rooms(ask: URLSearchParams): Shown {
  const n = Math.max(0, Math.min(SMALL.length - 1, Number(ask.get('n') ?? 0))), q = SMALL[n]!, s = ask.has('far') ? new Rough(LEAST.street) : new Shape(), out = new Shape();
  const of = (v: typeof q): Parameters<typeof dressRoom>[2] => ({ windows: v.windows, high: v.high, view: v.view }), d = dressRoom(s, q.sheet, of(q)), rows = q.sheet.plan[0]!.split('\n'), W = rows[0]!.length, D = rows.length;
  out.quad([-8, -.01, 14], [12, -.01, 14], [12, -.01, D], [-8, -.01, D], p('paving-slabs', [.6, .65, .75], { wet: .8 })); // the lane outside its door
  if (q.view === 'open') {
    const w = /([xz])(\S+) (\S+)-(\S+)/.exec(q.windows![0]!)!, line = Number(w[2]), mid = (Number(w[3]) + Number(w[4])) / 2;
    if (w[1] === 'x') outside(out, line, mid, line < 1 ? 90 : -90, n + 3); else outside(out, mid, line, line < 1 ? 0 : 180, n + 3);
  }
  for (const g of q.sheet.doors) { const w = way(g)!, mid = (w.lo + w.hi) / 2; if (w.ax === 'x') outside(out, w.line, mid, w.line < 1 ? 90 : -90, n + 11); else outside(out, mid, w.line, w.line < 1 ? 0 : 180, n + 11); out.at(w.ax === 'x' ? [w.line, 0, mid] : [mid, 0, w.line], w.ax === 'x' ? (w.line < 1 ? 90 : -90) : w.line < 1 ? 0 : 180, () => out.quad([-7, -.012, 0], [7, -.012, 0], [7, -.012, -7.5], [-7, -.012, -7.5], p('paving-slabs', [.6, .65, .75], { wet: .9 }))); }
  const like = SMALL.map((v) => dressRoom(new Shape(), v.sheet, of(v))), most = Math.max(...like.flatMap((a, i) => like.slice(i + 1).map((b) => likeness(a, b))));
  const size = (s.build().getAttribute('position').count * 40 + s.triangles * 6) / 1024;
  return {
    title: q.sheet.id,
    words: `${q.sheet.who}\n${W} by ${D} m, ${q.high} m high. ${tasteOf(q.sheet)}; ${d.placed.length} things of its sheet and about ${d.small} small ones; ${s.lamps.length} lights\n${s.triangles.toLocaleString('en')} triangles, ${size.toFixed(0)} KB, one piece\nMost alike of the five: ${Math.round(most * 100)}%\n${d.names.join(', ')}`,
    next: Object.fromEntries(SMALL.map((v, i) => [v.sheet.id, `?show=rooms&n=${i}`])),
    place: {
      shapes: { room: s, out }, solids: [[[-40, -1, -40], [40, -.02, 40]], ...d.solids as [V3, V3][], [[-.2, q.high, -.2], [W + .2, q.high + .3, D + .2]]], exposure: 1.5, sky: .3,
      // (story: what the sheet says of this room, close by: the stool that stays empty, the glued tiles, the oiled silk, the nine radios, the gold teeth)
      spots: { story: { ...([{ eye: [2.35, 1.5, 4.7], at: [.45, .55, 4.05] }, { eye: [1.7, 1.6, 4.1], at: [1.15, 1.45, 6] }, { eye: [2.2, 1.5, 2.8], at: [.5, 1.55, 1.2] }, { eye: [1.75, 1.5, 1.3], at: [.2, 1.1, 1.9] }, { eye: [2.2, 1.6, 2.2], at: [1.8, 1.2, 0] }] as { eye: V3; at: V3 }[])[n]!, fov: 60 }, in: { eye: q.eye, at: q.at, fov: 74 }, back: { eye: [q.at[0], 1.6, Math.max(.5, q.at[2])], at: [q.eye[0], 1.0, q.eye[2]], fov: 74 } },
    },
  };
}
