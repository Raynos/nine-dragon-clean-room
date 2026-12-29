// Look for nearby floor with the original subject and bearings. A clear
// return here is a suggestion for a walk in the game. It cannot establish
// that the landmark is visible in the streamed city.
import { approach } from './approach.mjs';

const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const stands = p => ({ x: p.x, y: p.y + .75, z: p.z, hx: .2, hy: .75, hz: .2 });
export const blocked = s => s.touches || s.chest || s.head || (s.centre && s.centre.distance < 4);

export function suggest({ Hands, place, nav, solid, scopeAt, sweep, drawings }, view, others, radius) {
  const { phys } = place, { p, from, to } = view, out = (from + to) / 2;
  const goals = [], tested = { level: 0, reachable: 0, scope: 0, clear: 0 };
  const at = nav.nearest(p, 1.5);
  const tryFloor = (x, z) => {
    const h = phys.below(x, p.y + .45, z, .95);
    if (!h || h.ny < .94 || Math.abs(.50 - h.t) > .28) return;
    const q = { x, y: p.y + .5 - h.t, z };
    if (goals.some(o => flat(o.p, q) < .12) || [.35, .9, 1.5].some(dy => phys.holds(.34, { ...q, y: q.y + dy }))) return;
    tested.level++;
    const floor = nav.nearest(q, .48);
    if (at && (!floor || !nav.path(at, floor, 1000, true) || !nav.path(floor, at, 1000, true))) return;
    tested.reachable++;
    const post = scopeAt(phys, { at: q, out }, others);
    if (!post) return;
    tested.scope++;
    goals.push({ p: q, post, distance: flat(p, q) });
  };
  for (let i = -radius * 2; i <= radius * 2; i++) for (let j = -radius * 2; j <= radius * 2; j++) {
    const r = Math.hypot(i, j);
    if (r > 0 && r <= 2 * radius) tryFloor(p.x + i / 2, p.z + j / 2);
  }
  const rows = [];
  for (const row of goals.sort((a, b) => a.distance - b.distance)) {
    const { p, post } = row;
    if (sweep(solid, view, p, 3).some(blocked)) continue;
    if (drawings.some(drawing => sweep(drawing, view, p, 6).some(blocked))) continue;
    const body = phys.addStatic([stands(post)]);
    try {
      phys.refreshQueries();
      const checks = [solid, ...drawings].map(drawing => sweep(drawing, view, p, 30));
      if (checks.some(shots => shots.some(blocked))) continue;
      tested.clear++;
      const access = approach({ Hands, place, nav }, { ...view, p });
      if (!access.start && view.access.start) continue;
      const lengths = checks.map(shots => shots.map(s => s.centre?.distance ?? 12).sort((a, b) => a - b));
      const air = lengths.map(a => [a[0], a[Math.floor(a.length / 2)], a.at(-1)]);
      rows.push({ ...row, access, air });
    } finally { phys.removeBody(body); phys.refreshQueries(); }
    if (rows.length >= 10) break;
  }
  return { save: view.save, name: view.name, p, radius, tested, rows };
}
