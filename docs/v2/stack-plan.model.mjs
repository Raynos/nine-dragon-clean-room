// One source for the game, the walk graph and the drawings. All coordinates here
// use local metres. Only the reservation map applies FRAME.offset and START.
import { CANYON, LEGS, PLACES, RAIL, ROOMS, SPOTS, WAYS } from './stack-plan.data.mjs';

export const DISTRICTS = Object.keys(PLACES).filter((id) => id !== 'roofs' && id !== 'bridges');
const order = (district) => DISTRICTS.indexOf(district);
export function districtOf(v) {
  if (v.district) return v.district;
  if (v.place === 'roofs') {
    if (['r1', 'r2', 'r3', 'r8a'].includes(v.id)) return 'square';
    if (['r6', 'r7', 'r8'].includes(v.id)) return 'station';
    return 'market';
  }
  if (v.place === 'bridges') {
    if (/^(a[1-4]|b[1-4])(?![0-9])/.test(v.id)) return 'market';
    if (/^(b5|c[0-4])/.test(v.id)) return 'steps';
    if (/^(c5|a8|d1)(?![0-9])/.test(v.id)) return 'ward';
    return 'vein';
  }
  return v.place;
}

// Split at every change of grade. Both heights belong to the lower and upper
// coordinate on the stated axis, including stairs that run towards -x or -z.
function rectangles(v) {
  const { id, place, kind, name, h, mark, inside } = v;
  const common = { id, place, district: districtOf(v), kind, name, h, roof: !!v.roof, mark, inside };
  if (v.at) return [{ ...common, axis: 'x', floor: v.at, y: [v.y, v.y] }];
  const [x, y, z] = v.a, [bx, by, bz] = v.b, w = v.w / 2;
  const axis = bx === x ? 'z' : 'x', delta = bx - x + bz - z;
  const up = v.up ?? [[0, y], [Math.abs(delta), by]];
  return up.slice(1).map(([end, high], i) => {
    const [start, low] = up[i], base = axis === 'x' ? x : z;
    const a = base + start * Math.sign(delta), b = base + end * Math.sign(delta);
    const lo = Math.min(a, b), hi = Math.max(a, b);
    const floor = axis === 'x' ? [lo, hi, z - w, z + w] : [x - w, x + w, lo, hi];
    return { ...common, axis, floor, y: delta < 0 ? [high, low] : [low, high] };
  });
}
export function floorY(v, x, z) {
  const k = v.axis === 'x' ? 0 : 2;
  const t = ((k ? z : x) - v.floor[k]) / (v.floor[k + 1] - v.floor[k]);
  return v.y[0] + (v.y[1] - v.y[0]) * t;
}

// A gate joins touching floors along a shared edge at the same elevation.
// For an inset stair its foot lies inside the host room. A sloping side
// cannot provide a door, even if a sample near one corner has a small step.
function portal(from, to) {
  const [a, b] = [from.floor, to.floor];
  for (const k of [0, 2]) {
    const axis = k ? 'z' : 'x', j = 2 - k;
    const lo = Math.max(a[j], b[j]), hi = Math.min(a[j + 1], b[j + 1]);
    if (hi - lo < 1) continue;
    let u;
    if (Math.abs(a[k + 1] - b[k]) < 1e-6) u = b[k];
    else if (Math.abs(a[k] - b[k + 1]) < 1e-6) u = a[k];
    else if (from.inside === to.id || to.inside === from.id) {
      const stair = from.inside === to.id ? from : to;
      if (stair.axis !== axis || stair.y[0] === stair.y[1]) continue;
      u = stair.floor[k + (stair.y[0] < stair.y[1] ? 0 : 1)];
      if (u < Math.max(a[k], b[k]) || u > Math.min(a[k + 1], b[k + 1])) continue;
    } else continue;
    const at = (v, across) => k ? [across, floorY(v, across, u), u] : [u, floorY(v, u, across), across];
    if ([lo, hi].some((t) => Math.abs(at(from, t)[1] - at(to, t)[1]) > 0.01)) continue;
    return { from: from.id, to: to.id, district: to.district, at: at(from, (lo + hi) / 2), axis, width: hi - lo };
  }
}

const floors = [...LEGS, ...ROOMS, ...WAYS].flatMap(rectangles);
const gates = [];
for (const [i, a] of floors.entries()) for (const b of floors.slice(i + 1)) {
  if (a.id === b.id) continue;
  const gate = order(a.district) <= order(b.district) ? portal(a, b) : portal(b, a);
  if (gate) gates.push(gate);
}
const locations = new Map();
const anchors = SPOTS.map(([district, kind, name, x, y, z, key]) => {
  const prefix = `${district}-${kind}`;
  const index = (locations.get(prefix) ?? 0) + 1;
  locations.set(prefix, index);
  const id = key ?? (kind === 'rare' ? `${prefix}-${index}` : prefix);
  const v = floors.find((f) => {
    const [x0, x1, z0, z1] = f.floor;
    return x > x0 && x < x1 && z > z0 && z < z1 && district === f.district && Math.abs(y - floorY(f, x, z)) < 0.01;
  });
  return { id, district, name, kind, at: [x, y, z], floor: v?.id };
});
for (const district of DISTRICTS) {
  let number = 0;
  for (const v of floors.filter((q) => q.district === district && (q.kind === 'camp' || q.kind === 'elite'))) {
    const kind = v.kind === 'camp' ? 'den' : 'elite';
    const id = district + (kind === 'den' ? `-den-${++number}` : '-elite');
    const [x0, x1, z0, z1] = v.floor;
    anchors.push({ id, district, kind, name: v.name, at: [(x0 + x1) / 2, v.y[0], (z0 + z1) / 2], floor: v.id });
  }
}
const rail = { ...RAIL, names: RAIL.stops.map(([id]) => PLACES[id].name) };
export const SLICE = { floors, gates, anchors, rail, canyon: CANYON };
