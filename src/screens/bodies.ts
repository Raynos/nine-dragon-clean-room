// What a screen sits in: the steel frame of a wall of lamps with its hood and catwalk, the box of an old set, the rim of a flat
// one. Drawn into the street's own mesh, so it adds no draws. Triangles: a wall about 1,400, a set about 400, a flat one 170.
import type { Paint, Shape } from '../look/parts/shape';
import { rail } from '../look/parts/parts';
import { leanOf, type Screen } from './screens';

const STEEL: Paint = { scan: 'metal-flaking', tint: [0.42, 0.44, 0.48], wet: 0.9, grime: 0.8 }, SHEET: Paint = { scan: 'metal-sheet', tint: [0.3, 0.31, 0.34], wet: 0.9, grime: 1 }, BLACK: Paint = { scan: 'plain', tint: [0.012, 0.012, 0.014], wet: 0.5 };

/** `shelf`: an old set stands on two brackets; without, on whatever is there */
export function body(s: Shape, q: Screen, o: { shelf?: boolean; aerial?: boolean; wood?: boolean } = {}): void {
  const w = q.wide / 2, h = q.tall / 2;
  s.at(q.at, q.turn, () => {
    if (q.kind === 'lamps') {
      const r = Math.min(0.2, q.wide * 0.03), deep = Math.min(0.5, q.wide * 0.08);
      for (const [a, b] of [[[-w - r, -h - r], [w + r, -h]], [[-w - r, h], [w + r, h + r]], [[-w - r, -h], [-w, h]], [[w, -h], [w + r, h]]] as const) s.box([a[0], a[1], -deep], [b[0], b[1], 0.07], STEEL, { bevel: 0.012 });
      s.box([-w, -h, -deep], [w, h, -0.03], SHEET, { skip: 'Z' });
      if (q.wide < 4) return;
      // its hood against the rain, a walk under it for whoever mends it, struts, and cables that run off to one side
      s.quad([-w - r, h + r, 1.0], [w + r, h + r, 1.0], [w + r, h + r + 0.35, -deep], [-w - r, h + r + 0.35, -deep], { ...SHEET, scan: 'roof-tin' }); s.quad([w + r, h + r - 0.02, 1.0], [-w - r, h + r - 0.02, 1.0], [-w - r, h + r + 0.3, -deep], [w + r, h + r + 0.3, -deep], SHEET);
      const y = -h - r - 0.75; s.box([-w - r, y - 0.06, -deep], [w + r, y, 0.75], SHEET); rail(s, [[-w - r, y, 0.7], [w + r, y, 0.7]], { high: 0.95, every: 1.6, paint: STEEL });
      for (let x = -w; x <= w + 0.01; x += q.wide / 6) { s.tube([[x, y - 0.05, 0.66], [x, y - 0.8, -deep]], 0.03, STEEL, 5); s.tube([[x, h + r, 0.95], [x, h + r + 0.9, -deep]], 0.022, STEEL, 5); }
      for (const [k, d] of [[0, 0], [0.09, 0.05], [0.17, 0.02]] as const) s.tube([[w + r + 0.1 + k, h, -deep + 0.1 + d], [w + r + 0.14 + k, 0, -deep + 0.1 + d], [w + r + 0.1 + k, y - 1.6, -deep + 0.1 + d], [w + r + 0.7 + k, y - 2.1, -deep + 0.1]], 0.022, BLACK, 5);
    } else if (q.kind === 'set') {
      const r = q.wide * 0.07, side = q.wide * 0.2, d = q.wide * 0.62, coat: Paint = o.wood ? { scan: 'wood-dark', tint: [1.1, 0.8, 0.6], wet: 0.4, grime: 0.6 } : { scan: 'plaster-mossy', tint: [0.16, 0.16, 0.16], wet: 0.6, grime: 0.7 }, lip = q.wide * 0.05;
      s.at([0, 0, 0], 0, () => {
        for (const [a, b] of [[[-w - r, -h - r], [w + side, -h]], [[-w - r, h], [w + side, h + r]], [[-w - r, -h], [-w, h]], [[w, -h], [w + side, h]]] as const) s.box([a[0], a[1], -d * 0.5], [b[0], b[1], lip], coat, { bevel: r * 0.18 });
        s.box([-w, -h, -d], [w, h, -d * 0.45], BLACK); s.box([-w * 0.98, -h * 0.98, -d * 0.46], [w * 0.98, h * 0.98, -0.02 * q.wide - 0.01], BLACK, { skip: 'z' });
        for (const y of [h * 0.62, h * 0.22]) s.tube([[w + side * 0.5, y, lip], [w + side * 0.5, y, lip + q.wide * 0.05]], q.wide * 0.045, { scan: 'metal-flaking', tint: [0.8, 0.78, 0.7], wet: 0.4 }, 10, true);
        for (let i = 0; i < 5; i++) s.box([w + side * 0.2, -h * 0.85 + i * h * 0.13, lip], [w + side * 0.8, -h * 0.85 + i * h * 0.13 + h * 0.05, lip + 0.004], BLACK, { skip: 'z' });
        if (o.aerial) for (const x of [-1, 1]) s.tube([[0, h + r, -d * 0.4], [x * q.wide * 0.55, h + r + q.wide * 0.8, -d * 0.45]], Math.max(0.004, q.wide * 0.006), STEEL, 4);
        if (o.shelf) { s.box([-w - r - 0.05, -h - r - 0.04, -d - 0.1], [w + side + 0.05, -h - r, lip + 0.04], STEEL); for (const x of [-w * 0.7, w * 0.8]) s.tube([[x, -h - r - 0.04, lip], [x, -h - r - d * 0.8, -d - 0.08]], 0.016, STEEL, 5); }
      });
    } else {
      const r = Math.max(0.014, q.wide * 0.018);
      for (const [a, b] of [[[-w - r, -h - r * 1.7], [w + r, -h]], [[-w - r, h], [w + r, h + r]], [[-w - r, -h], [-w, h]], [[w, -h], [w + r, h]]] as const) s.box([a[0], a[1], -0.06], [b[0], b[1], 0.012], { ...BLACK, tint: [0.03, 0.03, 0.034] }, { bevel: 0.004 });
      s.box([-w, -h, -0.06], [w, h, -0.006], BLACK, { skip: 'Z' });
      if (o.shelf) for (const x of [-w * 0.5, w * 0.5]) s.box([x - 0.02, -0.03, -0.4], [x + 0.02, 0.03, -0.05], STEEL);
    }
  }, leanOf(q.lean));
}
