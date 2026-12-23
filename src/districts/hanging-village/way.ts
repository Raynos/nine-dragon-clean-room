// The way through the Hanging Village and what holds it: planks, steps, the stair, the great ropes, and the line one clips on to.
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { HEMP, IRON, lashing, luck, slack } from './houses';
import { rockAt } from './rock';
import { FLIGHTS, HOUSES, LANDINGS, LOW, PATH, PLATES, ROPES, ROW, TURNS, floorOf, ropeAt } from './where';

const RAD = Math.PI / 180, wood = (k: number): Paint => ({ scan: 'wood-planks', tint: [1.35 * k, 1.08 * k, .82 * k], wet: .35, grime: .45 }), OLD: Paint = { scan: 'wood-dark', tint: [1.15, .9, .7], wet: .3, grime: .45 }, STEEL: Paint = { scan: 'plain', tint: [.45, .46, .48], metal: 1, wet: .6 };

/** a rail of poles on posts, with rope where a pole is missing. The line runs along the drop */
export function poles(s: Shape, line: readonly V3[], id: string): void {
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i]!, b = line[i + 1]!, long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(long / 1.7)), at = (k: number, up: number): V3 => { const t = k / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + up, a[2] + (b[2] - a[2]) * t]; };
    for (let k = i ? 1 : 0; k <= n; k++) { s.tube([at(k, -.35), at(k, 1.12)], .048, wood(1.1), 7, true); lashing(s, at(k, .9), .064, 2); }
    for (let k = 0; k < n; k++) {
      const c = luck(id, i * 40 + k); if (c < .62) s.tube([at(k, .99), at(k + 1, .97)], .036, wood(.9 + c * .5), 6); else slack(s, at(k, 1), at(k + 1, 1), .07, .024);
      if (c < .8) s.tube([at(k, .5), at(k + 1, .52)], .024, OLD, 5); else slack(s, at(k, .55), at(k + 1, .55), .09, .018);
    }
  }
}
/** one plate of planks between two houses: boards across the way, on two beams, with brackets back to the rock */
function plate(s: Shape, { from, to, front, deep, row }: (typeof PLATES)[number], k: number): void {
  const y = floorOf(row), n = Math.round((to - from) / .235), w = (to - from) / n, back = front - deep;
  for (let i = 0; i < n; i++) { const c = luck('plate', k * 60 + i), z = from + i * w; s.box([back, y - .045, z + .006], [front + (luck('end', k * 60 + i) - .4) * .12, y + .028 + (c - .5) * .01, z + w - .006], wood(.78 + c * .55), { skip: 'x' }); }
  for (const x of [front - .22, front - 1.7]) s.box([x - .09, y - .27, from - .06], [x + .09, y - .05, to + .06], OLD, { bevel: .012 });
  for (let z = from + .5; z < to; z += 1.9) s.tube([[front - .25, y - .2, z], [rockAt(y - 1.6, z) + .1, y - 1.6, z]], .06, OLD, 6);
}
/** the path from the end of Gold Street: a board for each step, on two long poles, and the line along the rock with its iron eyes */
export function path(s: Shape): void {
  const { x: [x0, x1], z: [z0, z1], n, wide, rise, first } = PATH, h = wide / 2, at = (t: number, off: number, up: number): V3 => [x0 + (x1 - x0) * t + off, first + rise * (n - 1) * t + up, z0 + (z1 - z0) * t], tread = (z1 - z0) / (n - 1);
  for (let i = 0; i < n; i++) { const c = luck('step', i), [x, y, z] = at(i / (n - 1), 0, 0); s.box([x - h, y - .06, z - tread / 2 - .02], [x + h + (c - .4) * .1, y + .02, z + tread / 2 + .012], wood(.8 + c * .5), { bevel: .008, skip: 'x' }); }
  for (const o of [-h + .5, h - .16]) s.tube([at(-.01, o, -.2), at(1.01, o, -.2)], .1, OLD, 8, true);
  poles(s, [at(0, h - .1, 0), at(1, h - .1, 0)], 'path');
  const eyes = Array.from({ length: 12 }, (_, i): V3 => { const p = at(i / 11, 0, 1.25); return [rockAt(p[1], p[2]) + .52, p[1], p[2]]; }); s.tube(eyes, .012, STEEL, 5);
  for (const [x, y, z] of eyes) { s.tube([[x - .5, y + .05, z], [x, y, z]], .018, IRON, 5); s.tube(Array.from({ length: 8 }, (_, i): V3 => [x, y + Math.sin(i * .9) * .04, z + Math.cos(i * .9) * .04]), .011, IRON, 4); }
}
export function planks(s: Shape): void {
  PLATES.forEach((p, k) => plate(s, p, k));
  // rails where there is no house: before the stair, before the rope makers' place, and at the end
  poles(s, [[-174.42, ROW, -133], [-173.42, ROW, -133], [-173.42, ROW, -130.5]], 'before'); poles(s, [[-173.47, ROW, -123.2], [-173.47, ROW, -117.5]], 'after'); poles(s, [[-176.3, ROW, -92.4], [-176.35, ROW, -89.7]], 'end');
  for (const p of PLATES) if (p.row || (p.from > -117 && p.from < -93)) { const x = p.front - .12, y = floorOf(p.row); s.tube([[x, y + 1, p.from - .1], [x, y + .98, p.to + .1]], .04, wood(1.1), 6); slack(s, [x, y + .55, p.from - .1], [x, y + .55, p.to + .1], .06, .02); }
}
/** the stair from row to row: treads on two stringers, a rope for the hand, landings of planks */
export function stair(s: Shape): void {
  const { south, north, wide, rise, steps } = TURNS, h = wide / 2, run = (south - north) / steps;
  FLIGHTS.forEach(({ x, y }, k) => {
    const up = k % 2 === 0, at = (i: number, off: number, lift: number): V3 => [x + off, y + rise * i / steps + lift, up ? south - run * i : north + run * i];
    for (let i = 1; i <= steps; i++) { const [, py, pz] = at(i, 0, 0), back = pz + (up ? run : -run), c = luck('tread', k * 20 + i); s.box([x - h, py - .05, Math.min(pz, back) - .02], [x + h, py + .01, Math.max(pz, back) + .02], wood(.8 + c * .5), { bevel: .008 }); }
    for (const e of [-1, 1]) s.tube([at(0, e * (h - .08), -.12), at(steps, e * (h - .08), -.12)], .07, OLD, 6, true);
    for (const i of [1, steps / 2, steps - 1]) { const [px, py, pz] = at(i, h - .04, 0); s.tube([[px, py - .1, pz], [px, py + 1.05, pz]], .035, wood(1), 6); lashing(s, [px, py + .92, pz], .05, 2); }
    slack(s, at(1, h - .04, .98), at(steps / 2, h - .04, .98), .06, .026); slack(s, at(steps / 2, h - .04, .98), at(steps - 1, h - .04, .98), .06, .026);
  });
  LANDINGS.forEach(({ x, z, y, deep }, k) => {
    const n = 18, w = deep / n, e = k % 2 ? 1 : -1, out = x + deep / 2 - .1;
    for (let i = 0; i < n; i++) { const c = luck('land', k * 30 + i); s.box([x - deep / 2 + i * w + .005, y - .05, z - .75], [x - deep / 2 + (i + 1) * w - .005, y + .025, z + .75 + (c - .5) * .06], { ...wood(.8 + c * .5), turn: true }); }
    for (const q of [-.55, .55]) s.box([x - deep / 2, y - .3, z + q - .08], [x + deep / 2 + .1, y - .05, z + q + .08], OLD);
    // (the side away from the flights is open where a row of houses begins: every second landing)
    poles(s, k % 2 ? [[out, y, z - .68], [out, y, z + .68]] : [[out, y, z + .68], [out, y, z - .68], [x - deep / 2 + 1.1, y, z + e * .68]], `land${k}`);
    s.tube([[out - .2, y - .25, z], [rockAt(y - 2, z) + .1, y - 2, z]], .08, OLD, 7);
  });
}
/** A great rope: three strands as thick as an arm laid round each other, tarred where they rub, tied off below the first row round a log with stones on it */
export function greatRope(s: Shape, i: number, top: number): void {
  const step = .32, n = Math.round((top - LOW) / step), laid = (k: number): Paint => ({ scan: 'wood-planks', tint: [1.75 * k, 1.36 * k, .8 * k], wet: .05, grime: .5 }), tarred: Paint = { scan: 'wood-dark', tint: [.62, .48, .36], wet: .4 };
  for (let q = 0; q < 3; q++) {
    const line = Array.from({ length: n + 1 }, (_, k): V3 => { const y = LOW + (top - LOW) * k / n, [x, , z] = ropeAt(i, y), a = y * 1.55 + q * 2.0944; return [x + Math.cos(a) * .15, y, z + Math.sin(a) * .15]; });
    // (loose yarns, so that it is hemp from near by as well)
    for (let k = q; k + 2 < n; k += 5) { const [px, py, pz] = line[k]!, a = py * 1.55 + q * 2.0944, o = luck('yarn', i * 300 + k * 3 + q) - .5; s.tube([[px + Math.cos(a) * .15, py, pz + Math.sin(a) * .15], [px + Math.cos(a + .5 + o) * .185, py + .24, pz + Math.sin(a + .5 + o) * .185], [px + Math.cos(a + o) * .24, py + .33 + o * .2, pz + Math.sin(a + o) * .24]], .008, HEMP, 3); }
    for (let k = 0; k < n; k += 12) { const y = line[k]![1], rubs = HOUSES.some((h) => Math.abs(y - floorOf(h.row) + .7) < 1.6) && luck('tar', i * 90 + k) < .5; s.tube(line.slice(k, k + 13), .158, rubs ? tarred : laid(.82 + luck('laid', i * 90 + k + q * 7) * .3), 8, k === 0); }
  }
  const [x, , z] = ropeAt(i, LOW); s.tube([[x, LOW + .55, z - 1.3], [x, LOW + .55, z + 1.3]], .2, OLD, 10, true);
  for (const e of [-1, 1]) { s.at([x, LOW - .35, z + e * .95], e * 20, () => s.box([-.3, -.45, -.27], [.3, .4, .27], { scan: 'rock-dark', tint: [1.4, 1.35, 1.25], wet: .4 }, { bevel: .11 })); lashing(s, [x, LOW + .1, z + e * .95], .3, 2); }
  for (let k = 0; k < 5; k++) lashing(s, [x, LOW + .75 + k * .12, z], .33, 1);
}
/** from every leg's head a line to the nearest great rope, and round it */
export function ties(s: Shape): void {
  for (const h of HOUSES) {
    const y = floorOf(h.row) - .7, i = ROPES.map((r, k) => [Math.abs(r.z[0] - h.z), k] as const).sort((a, b) => a[0] - b[0])[0]![1], to = ropeAt(i, y - .5), t = h.turn * RAD;
    for (const e of [-1, 1]) { const u = e * (h.wide / 2 - .7), from: V3 = [h.x + Math.cos(t) * u + Math.sin(t) * 2.3, y, h.z - Math.sin(t) * u + Math.cos(t) * 2.3]; slack(s, from, [to[0], to[1] + e * .12, to[2]], .32, .045, HEMP, 9); }
    lashing(s, [to[0], to[1] - .2, to[2]], .34, 5);
  }
}
/** The rope makers' place, on the wide planks between stair and first house: hanks of combed hemp on a rack, three strands on their hooks, a wheel to twist them, coils ready to go */
export function ropeWork(s: Shape): void {
  const y = ROW + .03, x = -175.6, gold: Paint = { scan: 'plain', tint: [.62, .46, .22], wet: .02, grime: .3 }, r = .46;
  for (const z of [-121.9, -118.6]) { s.tube([[x, y, z], [x, y + 2.15, z]], .05, wood(1.1), 7); s.tube([[x - .3, y, z], [x, y + 1.1, z]], .03, OLD, 5); }
  s.tube([[x, y + 2.08, -122.2], [x, y + 2.08, -118.3]], .045, wood(1.2), 7, true);
  for (let i = 0; i < 9; i++) { const z = -121.6 + i * .34, long = .95 + luck('hank', i) * .35; for (let k = 0; k < 9; k++) { const o = (k - 4) * .017 + (luck('yarn', i * 11 + k) - .5) * .02, d = luck('yarn', i * 11 + k + 200) * .07; s.tube([[x + .05, y + 2.1, z + o * .3], [x + .07 + d * .5, y + 1.8, z + o * .55], [x + .06 + d, y + 1.45, z + o * 1.5], [x + .07 + d, y + 2.1 - long * (.82 + luck('yarn', i * 11 + k + 400) * .3), z + o * 2]], .012, k % 3 ? gold : HEMP, 4, true); } lashing(s, [x + .08, y + 1.86, z], .075, 1); }
  // the wheel, and the strands from it to a post at the first house
  s.at([-173.78, y, -122.6], 180, () => {
    for (const e of [-1, 1]) s.tube([[e * .3, 0, -.3], [e * .06, 1.15, 0], [e * .3, 0, .3]], .035, OLD, 6);
    s.tube(Array.from({ length: 19 }, (_, i): V3 => [0, 1.05 + Math.sin(i / 9 * Math.PI) * r, Math.cos(i / 9 * Math.PI) * r]), .032, wood(1.1), 6); for (let i = 0; i < 6; i++) s.tube([[0, 1.05, 0], [0, 1.05 + Math.sin(i * 1.047) * r, Math.cos(i * 1.047) * r]], .017, OLD, 5);
    s.tube([[0, 1.05, 0], [.3, 1.05, 0], [.3, 1.3, 0], [.45, 1.3, 0]], .016, IRON, 5);
  });
  s.tube([[-173.75, y, -117.75], [-173.75, y + 1.2, -117.75]], .055, wood(1.1), 7, true); for (const o of [-.1, 0, .1]) slack(s, [-173.78 + o, y + 1.05, -122.55], [-173.75, y + 1.05 + o * .3, -117.8], .08, .02, gold, 9);
  // coils against the rock
  for (const [cz, n, w] of [[-122.75, 6, .34], [-117.95, 4, .3], [-131.6, 7, .36]] as const) { const cx = rockAt(y + .3, cz) + .8; for (let k = 0; k < n; k++) s.tube(Array.from({ length: 15 }, (_, i): V3 => [cx + Math.cos(i / 7 * Math.PI) * (w - k % 2 * .04), y + .05 + k * .078, cz + Math.sin(i / 7 * Math.PI) * (w - k % 2 * .04)]), .042, HEMP, 6); }
}
