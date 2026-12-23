// The village's washing: on canes out over the drop under the upper rows, and on one line from great rope to great rope. It hangs above everybody's head.
import { Green } from '../../look/green/green';
import { line, poles } from '../../look/green/washing';
import type { Shape } from '../../look/parts/shape';
import { luck } from './houses';
import { HOUSES, floorOf, ropeAt } from './where';

export function washing(s: Shape, c = new Green()): Green {
  for (const [i, h] of HOUSES.entries()) if (h.row && luck(h.id, 300) < .8) {
    const t = h.turn * Math.PI / 180, y = floorOf(h.row) - .42, at = [h.x + Math.sin(t) * 2.72, y, h.z + Math.cos(t) * 2.72] as const, o = { seed: 40 + i, near: h.row === 1 ? 1 : 0, wide: h.wide - 1.9, out: 1.1, rows: 1, only: luck(h.id, 301) < .5 ? 'whites' : undefined } as const;
    c.at(at, h.turn, () => s.at(at, h.turn, () => poles(c, s, o)));
  }
  const a = ropeAt(0, 339.1), b = ropeAt(1, 339.3); line(c, s, [a[0] + .1, a[1], a[2] + .3], [b[0] + .1, b[1], b[2] - .3], { seed: 77, near: 1, size: 1 });
  return c;
}
