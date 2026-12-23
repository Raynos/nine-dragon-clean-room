// Coffin Row (D8): the boards over the joints of its roads, and the homes of the climb where the city has room for them.
import { expect, it } from 'vitest';
import { HOMES } from '../../src/districts/coffin-row/climb';
import { boards, DEEP, HIGH, LOW, onPlate } from '../../src/districts/coffin-row/roads';
import { homeAt, REMARKS, Remarks } from '../../src/districts/coffin-row/remarks';
import { RACKS } from '../../src/districts/coffin-row/racks';
import { counters, STALLS } from '../../src/districts/coffin-row/stalls';
import { people } from '../../src/districts/coffin-row/people';
import { zone } from '../../src/districts/coffin-row/zone';
import { card } from '../../src/districts/coffin-row/card';
import { ACROSS, BEDS, BOARD, BOXES, ROWS } from '../../src/districts/coffin-row/letters';
import { COURSE } from '../../src/districts/coffin-row/race';
import { STAIRS, stairs } from '../../src/districts/coffin-row/stairs';
import { play } from '../../src/kit/room';
import { rooms } from '../../src/kit/rooms/homes';
import { balconyGuard, guards, railLines, railSolids, roofGuard } from '../../src/districts/coffin-row/way';
import { Shape } from '../../src/look/parts/shape';
import { rockAt } from '../../src/districts/coffin-row/face';
import { HIGH as TALL, linings, MOUTHS, WIDE } from '../../src/districts/coffin-row/mouths';
import { rock } from '../../src/districts/coffin-row/rock';
import { into, LOWER, on, out, UPPER } from '../../src/districts/coffin-row/where';

it('no joint between two plates of a road is open, and no step in it is higher than 16 cm', () => {
  const all = boards();
  for (const road of [LOW, HIGH]) for (const [i, b] of road.slice(1).entries()) {
    const a = road[i]!, from = onPlate(a, a[3] / 2 - .1), to = onPlate(b, .1 - b[3] / 2);
    for (let k = 0; k <= 40; k++) for (const side of [-1.2, 0, 1.2]) {
      const p = [0, 1, 2].map((n) => from[n]! + (to[n]! - from[n]!) * k / 40), t = a[4] * Math.PI / 180, x = p[0]! - side * Math.sin(t), z = p[2]! - side * Math.cos(t);
      const under = all.filter((q) => { const r = q.turn * Math.PI / 180, dx = x - q.at[0], dz = z - q.at[2]; return Math.abs(q.at[1] - a[2]) < 1 && Math.abs(dx * Math.cos(r) - dz * Math.sin(r)) <= q.long / 2 + .01 && Math.abs(dx * Math.sin(r) + dz * Math.cos(r)) <= DEEP / 2; });
      if (k > 3 && k < 37) expect(under.length, `plate ${i}, ${k}, ${side}`).toBeGreaterThan(0);
    }
    const tops = [a[2], ...all.filter((q) => Math.hypot(q.at[0] - to[0], q.at[2] - to[2]) < 1.6 && Math.abs(q.at[1] - a[2]) < 1).map((q) => q.at[1]), b[2]].sort((u, v) => u - v);
    tops.forEach((y, n) => { if (n) expect(y - tops[n - 1]!, `plate ${i}`).toBeLessThan(.16); });
  }
});
it('the bay lies between the two roads, and a place goes to the city and back', () => {
  expect(UPPER - LOWER).toBeCloseTo(8.54); const p = into(out(1.2, 3.4, 5.6)); expect([p.x, p.y, p.z].map((v) => +v.toFixed(6))).toEqual([1.2, 3.4, 5.6]);
  // the gorge is in the east, the way up through the homes ends under the upper road's outer edge
  expect(out(0, 0, 5).x).toBeGreaterThan(out(0, 0, 0).x); expect(HOMES[2]!.box.z[1]).toBeGreaterThan(4.6);
});
it('each home has its say when he comes into it, never the same twice running, and the way through them is found', () => {
  expect(homeAt(.4, .1, 2)).toBe(0); expect(homeAt(.5, 2.75, 2)).toBe(1); expect(homeAt(0, 5.35, 5)).toBe(2); expect(homeAt(.4, .1, 4.4)).toBeNull(); expect(homeAt(0, 8.6, 4)).toBeNull();
  const says = new Remarks(4), heard: string[] = []; for (let round = 0; round < 3; round++) { for (const home of [0, 1, 2]) for (let t = 0; t < 240; t++) { const text = says.at(home, 1 / 60); if (text) heard.push(text); } says.left(); }
  expect(heard).toHaveLength(9); expect(new Set(heard).size).toBe(9); for (const all of REMARKS) for (const text of all) expect(text.length).toBeLessThan(45);
});
it('a counter stands in a free gap between two racks, and nobody who serves there stands in one', () => {
  for (const { id, road, z, wide } of STALLS) { const y = on(road, z, 0).y; for (const r of RACKS) if (Math.abs(r.y - y) < 1.5) expect(Math.abs(r.z - z) - r.wide / 2 - wide / 2, `${id} beside the rack at ${r.z}`).toBeGreaterThan(-.02); for (const n of [id, `${id}-keeper`]) expect(card.spots[n], n).toBeDefined(); }
});
it('every bed has its letterbox on the landing, in a gap between two racks, and the four rows stand where the postman stops', () => {
  expect(BOXES).toBe(306); expect(BOXES - BEDS, 'the top line').toBe(ACROSS);
  for (const r of RACKS) if (Math.abs(r.y - UPPER) < 1.5) expect(Math.abs(r.z - BOARD.z) - r.wide / 2, `rack at ${r.z}`).toBeGreaterThan(1.44);
  ROWS.forEach(({ road, z }, i) => { const s = card.spots[`letterbox-${i + 1}`]!; expect(Math.hypot(s.at.x - on(road, z, 2.16).x, s.at.z - z)).toBeLessThan(1.1); });
});
it('each road is shut at both ends over its whole width, and so are the stairs in the rock', () => {
  expect(card.ways).toHaveLength(9); for (const [road, z] of [['low', -123.9], ['high', -123.9], ['low', -50.5], ['high', -50.5]] as const) for (const away of [-2.3, 2.3]) {
    const p = on(road, z, away); expect(card.ways!.some((w) => Math.abs(w.at.y - p.y) < .1 && Math.hypot(w.at.x - p.x, w.at.z - p.z) <= w.wide / 2 + .05), `${road} ${z} ${away}`).toBe(true);
  }
});
it('the railing runs along each road without a hole but the climb\'s and the bridge\'s, corners too, and leaves a way past every counter', () => {
  const lines = railLines(); for (const road of [LOW, HIGH]) {
    const own = lines.filter(([a]) => Math.abs(a[1] - road[0]![2]) < 1), holes = own.slice(1).map(([a], i) => Math.hypot(a[0] - own[i]![1][0], a[2] - own[i]![1][2])).filter((d) => d > .02);
    expect(holes.map((d) => +d.toFixed(1))).toEqual(road === HIGH ? [1.8, 2.4] : []); expect(own[0]![0][2]).toBeLessThan(-124); expect(Math.max(...own.map((q) => q[1][2]))).toBeGreaterThan(-50);
  }
  // (his body is 0.7 m wide; the narrowest place is at the noodles, 0.94 m, and he walked it both ways in the city's own solids)
  for (const c of counters()) { const yaw = 2 * Math.atan2(c.rot!.y, c.rot!.w); let free = 9;
    for (const [a, b] of lines) if (Math.abs(a[1] - c.y) < 2) for (let k = 0; k <= 40; k++) { const dx = a[0] + (b[0] - a[0]) * k / 40 - c.x, dz = a[2] + (b[2] - a[2]) * k / 40 - c.z, u = Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) - c.hx, v = Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) - c.hz; free = Math.min(free, Math.hypot(Math.max(0, u), Math.max(0, v))); }
    expect(free, `counter at ${c.z.toFixed(1)}`).toBeGreaterThan(.9); }
});
it('an unseen edge stands over every piece of railing, its drop to the gorge, and none cuts the climb', () => {
  const all = guards(); for (const g of all) expect(g.edge).toBe(-1);
  // every hand's breadth of railing has one over it: as high as everywhere, or right up to what hangs out over it in the bay, so that no leap fits between
  for (const r of railSolids()) for (let k = -r.hx + .05; k < r.hx; k += .1) {
    const turn = 2 * Math.atan2(r.rot!.y, r.rot!.w), p = { x: r.x + k * Math.cos(turn), y: r.y, z: r.z - k * Math.sin(turn) }, foot = r.y + r.hy;
    const over = all.filter((g) => g.rot === r.rot || (g.rot!.y === r.rot!.y && Math.abs(g.y - g.hy - foot) < .01)).filter((g) => Math.hypot(g.x - p.x, g.z - p.z) <= g.hx + .02), top = Math.max(...over.map((g) => g.y + g.hy));
    const x = into(p).x, low = foot < 155; expect(top, `${p.x.toFixed(1)} ${foot.toFixed(1)} ${p.z.toFixed(1)}`).toBeGreaterThan(low && x > -1.05 && x < 1.8 ? LOWER + 2.45 : low && x > -1.65 && x <= -1.05 ? LOWER + 5.1 : foot + 5.9);
    if (low && x > -.95 && x < 1.7) expect(top).toBeLessThan(LOWER + 2.54); if (low && x > -1.6 && x < 1.6) expect(top).toBeLessThan(LOWER + 5.24);
  }
});
it('the race to supper goes by the way that is climbed, its hoops fit into the homes, and nobody of the row stands in it', async () => {
  const gates = COURSE.gates.map((g) => ({ ...into(g.at), r: g.r, wide: g.wide! })), when = gates.map(() => 0);
  await play(rooms[0]!, { yaw: 0, secs: 40, each: (h, _g, s) => gates.forEach((g, i) => { if (!when[i] && (!i || when[i - 1]) && Math.hypot(h.pos.x - g.x, h.pos.y + .95 - g.y, h.pos.z - g.z) <= g.r) when[i] = s; }) });
  for (const i of [0, 1, 2, 3]) expect(when[i], `mark ${i + 1}`).toBeGreaterThan(0);
  // (a lantern's outer edge: .28 m beyond the ring)
  for (const i of [1, 2]) {
    const g = gates[i]!, { box } = HOMES[i]!, far = g.wide + .28; expect(g.y - far).toBeGreaterThanOrEqual(box.y[0]); expect(g.y + far).toBeLessThanOrEqual(box.y[1]); expect(g.x - far).toBeGreaterThan(box.x[0]); expect(g.x + far).toBeLessThan(box.x[1]);
  }
  for (const [what, p] of [['start', COURSE.start], ...COURSE.gates.slice(4).map((g, i) => [`mark ${i + 5}`, g.at] as const)] as const) {
    for (const q of people.stands ?? []) if (Math.abs(q.at.y - p.y) < 3) expect(Math.hypot(q.at.x - p.x, q.at.z - p.z), `${what} and ${q.id}`).toBeGreaterThan(1.2);
  }
}, 60000);
it('both stairs in the rock have a board on every step, from one landing to the next', () => {
  for (const { landings, flights } of STAIRS) for (const [steps, , x0, y0, x1, y1] of flights.slice(1, 6)) {
    const rise = (y1 - y0) / (steps - 1), from = landings.find(([x, y]) => Math.sign(x + 2.9) === Math.sign(x0 + 2.9) && Math.abs(y0 - y - rise) < .02), to = landings.find(([x, y]) => Math.sign(x + 2.9) === Math.sign(x1 + 2.9) && Math.abs(y - y1 - rise) < .02);
    expect(from, `a landing under the step at ${y0}`).toBeTruthy(); if (y1 < 12) expect(to, `a landing over the step at ${y1}`).toBeTruthy();
  }
  const s = new Shape(); stairs(s); expect(s.triangles).toBeLessThan(9000);
});
it('the balcony over the lower road holds him at its outer rail: from the road he leaps up through its floor', () => {
  const g = balconyGuard(), turn = 2 * Math.atan2(g.rot!.y, g.rot!.w), p = into(g), drop = { x: g.x + Math.sin(turn) * g.edge!, y: g.y, z: g.z + Math.cos(turn) * g.edge! };
  expect(into(drop).z).toBeGreaterThan(p.z + .9); expect(p.y + g.hy).toBeLessThan(5.24); expect(p.y - g.hy).toBeLessThan(2.7); expect(p.z).toBeGreaterThan(5.2);
});
it('each stair comes out through an opening in the painted rock, free of racks, and no piece of rock hangs in it', () => {
  expect(MOUTHS).toHaveLength(4); const g = rock(142.5, 173, -126.5, -49.5).build(), at = g.getAttribute('position'), index = g.getIndex()!;
  for (const m of MOUTHS) {
    expect(Math.abs(m.x - rockAt(m.y + 1, m.z))).toBeLessThan(.1); for (const r of RACKS) if (Math.abs(r.y - m.y) < 1.5) expect(Math.abs(r.z - m.z) - r.wide / 2, `${m.id}, rack at ${r.z}`).toBeGreaterThan(WIDE / 2 + .34);
    let inside = 0, round = 0; for (let i = 0; i < index.count; i += 3) { let y = 0, z = 0; for (let k = 0; k < 3; k++) { y += at.getY(index.getX(i + k)) / 3; z += at.getZ(index.getX(i + k)) / 3; } const u = Math.abs(z - m.z), v = y - m.y; if (u < WIDE / 2 && v > 0 && v < TALL) inside++; else if (u < WIDE / 2 + .7 && v > -.7 && v < TALL + .7) round++; }
    expect(inside, m.id).toBe(0); expect(round, m.id).toBeGreaterThan(40);
  }
});
it('from inside a passage and its shaft every side is there: walls, floor and ceiling look at him', () => {
  const s = new Shape(); linings(s); const tris: [number[], number[], number[]][] = []; s.each((a, b, c) => tris.push([[...a], [...b], [...c]]));
  // the nearest piece that a look from p along d meets with its front
  const meets = (p: readonly number[], d: readonly number[]): number => { let best = 99; for (const [a, b, c] of tris) { const e = [0, 1, 2].map((k) => b[k]! - a[k]!), f = [0, 1, 2].map((k) => c[k]! - a[k]!), n = [e[1]! * f[2]! - e[2]! * f[1]!, e[2]! * f[0]! - e[0]! * f[2]!, e[0]! * f[1]! - e[1]! * f[0]!], dn = n[0]! * d[0]! + n[1]! * d[1]! + n[2]! * d[2]!; if (dn > -1e-9) continue;
    const w = [0, 1, 2].map((k) => p[k]! - a[k]!), t = -(n[0]! * w[0]! + n[1]! * w[1]! + n[2]! * w[2]!) / dn; if (t < 0 || t > best) continue; const q = [0, 1, 2].map((k) => w[k]! + d[k]! * t), dot = (u: number[], v: number[]): number => u[0]! * v[0]! + u[1]! * v[1]! + u[2]! * v[2]!, ee = dot(e, e), ef = dot(e, f), ff = dot(f, f), qe = dot(q, e), qf = dot(q, f), det = ee * ff - ef * ef, u = (qe * ff - qf * ef) / det, v = (qf * ee - qe * ef) / det; if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) best = t; } return best; };
  for (const m of MOUTHS) { const a = m.turn * Math.PI / 180, out = [Math.sin(a), 0, Math.cos(a)], side = [Math.cos(a), 0, -Math.sin(a)], p = [m.x - out[0]! * 3, m.y + 1.2, m.z - out[2]! * 3]; for (const [d, most] of [[side, .75], [side.map((v) => -v), .75], [[0, 1, 0], 1.3], [[0, -1, 0], 1.3]] as const) expect(meets(p, d), `${m.id} ${d.map((v) => v.toFixed(1))}`).toBeLessThan(most); }
  for (const [x, z] of [[-100.2, -119.9], [-108.7, -58.2]] as const) for (const [d, most] of [[[1, 0, 0], 1.7], [[-1, 0, 0], 1.7], [[0, 0, 1], 5], [[0, 0, -1], 5]] as const) expect(meets([x, 157.2, z], d), `shaft ${x} ${d}`).toBeLessThan(most);
});
it('behind every counter somebody serves: the shops bring one for noodles and tea, and the mender is of the row', () => {
  for (const { id } of STALLS) if (!zone.keepers!.includes(id)) { const k = card.spots[`${id}-keeper`]!, p = people.stands!.find((q) => q.id === `${id}-keeper`)!; expect(p, id).toBeDefined(); expect(p.hours, id).toBeUndefined(); expect(Math.hypot(p.at.x - k.at.x, p.at.z - k.at.z)).toBeLessThan(.1); }
  expect(zone.keepers).not.toContain('bench');
});
it('whoever fights one crew does not wake another: far apart on a road, a whole stair between two roads, and no crew at a stair', () => {
  // a crew wakes when he steps into its box, a patrol when he is within `notices` of one of them besides (src/foes/dens.ts); a fight moves about by some metres
  const FIGHT = 5, stairs = [...new Set(MOUTHS.map((m) => m.z))], range = (c: (typeof zone.camps)[number]): number => FIGHT + (c.walks?.notices ?? 0), to = (c: (typeof zone.camps)[number], z: number): number => Math.max(0, c.box.min.z - z, z - c.box.max.z);
  for (const [i, a] of zone.camps.entries()) {
    for (const m of MOUTHS) if (Math.abs(m.y - a.box.min.y - 1.5) < 1) expect(to(a, m.z), `${a.id} at the stair ${m.id}`).toBeGreaterThan(1.5);
    for (const f of a.bands.flat()) expect(to(a, f.at.z), `${a.id} in its own box`).toBe(0);
    for (const b of zone.camps.slice(i + 1)) {
      const same = Math.abs(a.box.min.y - b.box.min.y) < 2, along = Math.max(b.box.min.z - a.box.max.z, a.box.min.z - b.box.max.z);
      // from one road to the other over a stair: through both passages and down four flights, about 40 m, here counted as 25
      const way = same ? along : Math.min(...stairs.map((z) => to(a, z) + 25 + to(b, z))); expect(way, `${a.id} and ${b.id}`).toBeGreaterThan(Math.max(range(a), range(b)));
      if (!same) expect(Math.max(b.box.min.y - a.box.max.y, a.box.min.y - b.box.max.y), `${a.id} under ${b.id}`).toBeGreaterThan(3);
    }
  }
});
it('holds him on the roof he comes out on: each side of it that lies over the gorge', () => {
  // (95 m down from there on 23 December: a leap out of the railing's gap went past the roof as well)
  for (const [x, z, ox, oz] of [[0, 5.6, 0, 1], [1.2, 5.6, 1, 0], [-1.2, 5.6, -1, 0]] as const) {
    const g = roofGuard().find((q) => { const p = into(q); return ox ? Math.sign(p.x) === ox && Math.abs(p.x) > 1 : p.z > 6; })!, p = into(g), turn = 2 * Math.atan2(g.rot!.y, g.rot!.w), drop = into({ x: g.x + Math.sin(turn) * g.edge!, y: g.y, z: g.z + Math.cos(turn) * g.edge! });
    expect((drop.x - p.x) * ox + (drop.z - p.z) * oz, `${ox}, ${oz}`).toBeGreaterThan(.99); expect(g.y - g.hy).toBeLessThan(157.7); expect(g.y + g.hy).toBeGreaterThan(165); expect(Math.abs(x) < 1.6 && z < 6.2).toBe(true);
  }
});
it('nobody stands in the way of the race: on the straight line from its start to the first curtain, and along the tea road', () => {
  // (the woman with the fan did: he ran against her for half a minute, 23 December)
  const [a, b, c] = [COURSE.start, COURSE.gates[0]!.at, COURSE.gates[4]!.at], d = COURSE.gates[5]!.at;
  for (const [p, q] of [[a, b], [c, d]] as const) for (const w of people.stands) { if (Math.abs(w.at.y - (p === a ? 150 : 158.5)) > 1) continue;
    const l = Math.hypot(q.x - p.x, q.z - p.z), t = Math.max(0, Math.min(1, ((w.at.x - p.x) * (q.x - p.x) + (w.at.z - p.z) * (q.z - p.z)) / l ** 2)), off = Math.hypot(p.x + (q.x - p.x) * t - w.at.x, p.z + (q.z - p.z) * t - w.at.z); expect(off, w.id).toBeGreaterThan(.8); }
});
it('three of the row have a day of their own: in three places over the day, never in two at once, and apart from the others and the gangs', () => {
  const names = [...new Set(people.stands.flatMap((s) => s.name ?? []))]; expect(names).toEqual(expect.arrayContaining(['Night hand', 'Bird keeper', 'Washerwoman']));
  const there = (h: number, [a, b]: readonly [number, number] = [0, 24]): boolean => (a < b ? h >= a && h < b : h >= a || h < b);
  for (const n of names) { const all = people.stands.filter((s) => s.name === n); expect(new Set(all.map((s) => `${s.at.y} ${s.at.z}`)).size, n).toBeGreaterThan(2); expect(new Set(all.map((s) => s.voice)).size, n).toBe(1); for (let h = .5; h < 24; h++) expect(all.filter((s) => there(h, s.hours)).length, `${n} at ${h}`).toBeLessThan(2); }
  for (let h = .5; h < 24; h++) { const now = people.stands.filter((s) => there(h, s.hours)); now.forEach((a, i) => { for (const b of now.slice(i + 1)) if (Math.abs(a.at.y - b.at.y) < 2) expect(Math.hypot(a.at.x - b.at.x, a.at.z - b.at.z), `${a.id} and ${b.id} at ${h}`).toBeGreaterThan(.8); }); }
  for (const { id, mark } of zone.camps) for (const s of people.stands) if (s.name && Math.abs(mark.y - s.at.y) < 2) expect(Math.hypot(mark.x - s.at.x, mark.z - s.at.z), `${s.id} in ${id}`).toBeGreaterThan(5);
});
