// Two sides can meet a curved or oblique kerb at different distances.
// At the outer end the bottom plate laps the kerb. A body approaching at
// an angle never needs a corrective jump to clear the gap.
import type { Frame, Finishes } from './build';
import type { Flight } from './gallery';
import { BRASS, STEEL } from '../../../look/things/make';
import { place } from './plan';

export interface Crossway {
  start: number;
  ends: readonly { x: number; z: number }[];
  bottom: number;
  rise: number;
  run: number;
  steps: number;
  lap?: number;
}
export function crossway(f: Frame, span: Crossway, style: Finishes): Flight | undefined {
  const { start, ends: [a, b], bottom, rise, run, steps } = span;
  if (!a || !b || b.x - a.x < 1.8 || Math.min(a.z, b.z) < start + run ||
    !Number.isInteger(steps) || steps < 0 || (steps ? run / steps < .26 || rise / steps > .19 : run || rise))
    throw new Error('Unwalkable bridge at ' + f.at);
  const stop = start + run, lip = Math.max(a.z, b.z) + (span.lap ?? .11);
  f.block([a.x, bottom - .2, stop], [b.x, bottom, lip], style.body, true, true, style.paving);
  for (const [side, x, z] of [[-1, a.x, a.z], [1, b.x, b.z]] as const) {
    // Leave the last post on solid ground. The existing kerb takes over.
    f.rail([x - .05, bottom, stop], [x + .05, bottom + 1.1, z + .043], style.rim, side > 0 ? 'X' : 'x');
    if (!steps) continue;
    const [i, j, k] = place(f.at, f.turn, [x, bottom + 4.55, start + run / 2]);
    const yaw = (f.turn + 90) * Math.PI / 360;
    f.street.bodies.push({ x: i, y: j, z: k, hx: run / 2 + .055, hy: 3.45, hz: .053,
      rot: { x: 0, y: Math.sin(yaw), z: 0, w: Math.cos(yaw) }, tone: 'wall', edge: side });
  }
  if (!steps) return;
  const centre = (a.x + b.x) / 2, width = b.x - a.x;
  const climb: Flight = { low: [centre, bottom, stop], high: [centre, bottom + rise, start], steps, width };
  for (let i = 0; i < steps; i++) {
    const end = stop - run * i / steps, begin = stop - run * (i + 1) / steps, h = bottom + rise * (i + 1) / steps;
    f.block([a.x, h - .214, begin], [b.x, h, end], style.body, true, false, style.paving);
    f.s.box([a.x + .125, h, end - .047], [b.x - .125, h + .004, end], i % 5 ? STEEL : BRASS);
    for (const x of [a.x, b.x]) f.solid([x - .057, h, begin], [x + .057, h + 1.11, end]);
  }
  f.handrail(climb, style.rim);
  return climb;
}
