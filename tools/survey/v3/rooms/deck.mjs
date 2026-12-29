// An edge is eligible only with a real top surface under the landing. A building
// placed on a broad deck may not take away a connection between any old neighbours.
import { flags } from '../foot.mjs';
import { sides } from './walls.mjs';

export function rim(b, floor, profiles, offer) {
  const y = b.y + b.hy;
  if (y <= 0 || y > 496) return;
  // Reuse the exact side axes for horizontal slabs too.
  for (const f of sides({ ...b, hy: 1.08 })) {
    if (f.along < 1.76) continue;
    const seen = new Set();
    floor.each(f.x, f.z, f.along + 1.5, (i, x, h, z) => {
      if (!floor.clear[i] || Math.abs(h - y) > .08) return;
      const u = (x - f.x) * f.c - (z - f.z) * f.s;
      const v = (x - f.x) * f.s + (z - f.z) * f.c;
      if (v > -.4 || v < -1.27 || f.along - Math.abs(u) < 1.76) return;
      const bucket = Math.round(u * 1.5);
      if (seen.has(bucket)) return;
      seen.add(bucket);
      for (const p of profiles) {
        if (p.wide / 2 + .16 > f.along - Math.abs(u)) continue;
        const foot = [f.x + u * f.c - .08 * f.s, y, f.z - u * f.s - .08 * f.c];
        offer({ foot, kind: 'rim', a: f.a + Math.PI, profile: p });
      }
    });
  }
}

// Some districts have wide, empty, level roofs surrounded by rails. Look on
// the slab itself as well as at its edge. Do not infer an unmeasured platform.
export function courtyard(b, floor, profiles, offer) {
  const y = b.y + b.hy;
  if (y <= 0 || y > 496 || Math.min(b.hx, b.hz) < 1.86) return;
  for (const f of sides({ ...b, hy: 1.08 })) for (const p of profiles) {
    const margin = f.along - p.wide / 2 - .23, d = p.deep + .42, end = 2 * f.depth - 1.6 - d;
    if (margin < 0 || end < .2) continue;
    const nx = Math.max(1, Math.ceil(2 * margin / 1.8)), nz = Math.max(1, Math.ceil((end - .2) / 1.8));
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
      const u = margin * (2 * i / nx - 1), v = .2 + d + (end - .2) * j / nz;
      const x = f.x + u * f.c - v * f.s, z = f.z - u * f.s - v * f.c;
      if (floor.snap(x + f.s * d / 2, y, z + f.c * d / 2, .4) < 0) continue;
      offer({ foot: [x, y, z], kind: 'court', a: f.a + Math.PI, profile: p });
    }
  }
}

export function levelPad(floor, room, a) {
  const { x, y, z, hx, hy, hz } = room, c = Math.cos(a), s = Math.sin(a), foot = y - hy - .02;
  const lost = [], reject = flags.stair | flags.transition | flags.oneWay | flags.landing | flags.noReturn |
    flags.resident | flags.centre | flags.outside | flags.noDeck;
  const wrong = floor.each(x, z, Math.hypot(hx, hz) + .65, (i, u, v, w) => {
    if (v < foot - 2.05 || v > y + hy + .25) return false;
    if (Math.abs((u - x) * c - (w - z) * s) > hx + .4 || Math.abs((u - x) * s + (w - z) * c) > hz + .4) return false;
    if (Math.abs(v - foot) > .12 || !(floor.mask(i) & flags.marked) || floor.mask(i) & reject) return true;
    lost.push(i);
  });
  if (wrong || !lost.length) return;
  // Require a complete, level foundation, not isolated supports on two sides of a gap.
  for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) {
    const u = (hx - .48) * i / 2, v = (hz - .48) * k / 2;
    if (floor.snap(x + u * c + v * s, foot, z - u * s + v * c, .45) < 0) return;
  }
  return lost;
}

/** After covering the old slab, the entire remaining border must still be
 * strongly connected within six metres of this room, in the old directed nav.
 * Previously selected rooms are already absent for this test. */
export function bypass(graph, lost, accepted, room) {
  const inside = new Set(lost), border = new Set();
  const { points, from, to, outgoing, incoming } = graph;
  for (const i of inside) {
    if (accepted.has(i)) return false;
    for (let j = from[i]; j < from[i + 1]; j++) {
      const v = outgoing[j]; if (!inside.has(v) && !accepted.has(v)) border.add(v);
    }
    for (let j = to[i]; j < to[i + 1]; j++) {
      const v = incoming[j]; if (!inside.has(v) && !accepted.has(v)) border.add(v);
    }
  }
  if (border.size < 2) return false;
  const radius = Math.hypot(room.hx, room.hz) + 6, height = room.y - room.hy;
  function visit(starts, edges) {
    const first = border.values().next().value, stack = [first], seen = new Set(stack);
    let left = border.size - 1;
    for (let k = 0; left && k < stack.length; k++) {
      const v = stack[k];
      for (let i = starts[v]; i < starts[v + 1]; i++) {
        const u = edges[i];
        if (seen.has(u) || inside.has(u) || accepted.has(u)) continue;
        const [x, y, z] = points[u];
        if (Math.abs(y - height) > .35 || Math.abs(x - room.x) > radius || Math.abs(z - room.z) > radius) continue;
        seen.add(u); stack.push(u);
        if (border.has(u)) left--;
      }
    }
    return !left;
  }
  return visit(from, outgoing) && visit(to, incoming);
}
