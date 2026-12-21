// The map as a drawing: the city cut open and looked at from the north and above, so that what is lower in the city is
// lower on the sheet. From there the Eighteen Steps run down the page into Taiping Ward, that into the Dragon Vein, and
// the Well's stair climbs back to the Market: no floor of the slice hides another. Pure drawing: what is asked of it is
// in a `View`; the screen round it is map.ts, the small map is mini.ts.
import type { P3 } from '../places/build';
import type { Atlas, Ward } from './atlas';

/** a metre to the south is this much up the sheet, and a metre of height this much */
const SOUTH = 0.62, UP = 0.95;
/** the parts of the city stand further apart on the sheet than they do: [height, how much further up (m)] */
const APART: readonly (readonly [number, number])[] = [[0, -150], [45, -150], [60, -90], [110, -90], [118, -70], [150, -70], [180, 0], [290, 0], [325, 130], [400, 150], [500, 150]];
export const STREET = 262;
const ramp = <T,>(list: readonly (readonly [number, T])[], y: number): [T, T, number] => {
  let i = 0;
  while (i < list.length - 2 && y > list[i + 1][0]) i++;
  return [list[i][1], list[i + 1][1], Math.max(0, Math.min(1, (y - list[i][0]) / (list[i + 1][0] - list[i][0])))];
};
export const heightOn = (y: number): number => { const [a, b, t] = ramp(APART, y); return -(y - STREET) * UP - a - (b - a) * t; };
/** where a point of the city is on the sheet (m) */
export const place = (x: number, y: number, z: number): [number, number] => [-x, -z * SOUTH + heightOn(y)];

type RGB = readonly [number, number, number];
const mix = (list: readonly (readonly [number, RGB])[], y: number): string => { const [a, b, t] = ramp(list, y); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(' ')})`; };
/** what is high is in the sun, what is low in the violet of the undercity */
const TOP: readonly (readonly [number, RGB])[] = [[0, [150, 72, 52]], [60, [108, 96, 92]], [120, [150, 112, 84]], [186, [150, 120, 196]], [194, [196, 128, 186]], [212, [236, 140, 132]], [235, [247, 170, 104]], [256, [250, 208, 128]], [262, [253, 232, 182]], [276, [255, 247, 224]], [400, [246, 250, 250]]];
const EDGE: readonly (readonly [number, RGB])[] = [[0, [70, 26, 22]], [186, [70, 46, 116]], [194, [104, 50, 108]], [212, [142, 58, 62]], [235, [158, 84, 40]], [262, [176, 122, 62]], [276, [196, 150, 92]], [400, [120, 150, 160]]];
/** the air behind it: night glass, a little lighter at the top of the sheet, and warm down at the furnaces */
const AIR: readonly (readonly [number, string])[] = [[460, '#2a3b44'], [330, '#22313a'], [270, '#1b2830'], [215, '#152028'], [180, '#121a22'], [110, '#10151d'], [50, '#12111a'], [0, '#22131a']];
export const topOf = (y: number): string => mix(TOP, y);
export const edgeOf = (y: number): string => mix(EDGE, y);
export const INK = '#0a0f12', PAPER = '#f1ece0', GOLD = '#ffc65c', RED = '#e0432c', BRASS = '#c99a44';
const FACE = 'system-ui, sans-serif', HAN = '"Nine Dragon Song", "Songti TC", STSong, serif';

/** `k`: pixels to a metre; `u`, `v`: the point of the sheet in the middle */
export interface View { w: number; h: number; k: number; u: number; v: number }
export interface Here { at: P3; /** which way they look: atan2(dx, dz) */ look: number }
export interface Shown {
  me: Here | null;
  goal: P3 | null;
  walk: readonly P3[];
  ride: readonly P3[];
  /** only what is between these heights is in full colour */
  band: readonly [number, number] | null;
  picked: string | null;
}

interface Slab { y: number; zone: number; step: boolean; top: Path2D; wall: Path2D; box: [number, number, number, number] }
export interface Sheet { atlas: Atlas; slabs: Slab[]; tags: Map<string, [number, number]>; tagged: number }

const THICK = 3.4, TREAD = 1.5;
export function sheetOf(atlas: Atlas): Sheet {
  const slabs = atlas.pieces.map((p): Slab => {
    const top = new Path2D(), wall = new Path2D(), deep = p.step ? TREAD : THICK, box: Slab['box'] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const r of p.rings) {
      const n = r.length / 2, at = Array.from({ length: n }, (_, i) => place(r[i * 2], p.y, r[i * 2 + 1]));
      at.forEach(([u, v], i) => {
        if (i) top.lineTo(u, v); else top.moveTo(u, v);
        box[0] = Math.min(box[0], u); box[1] = Math.min(box[1], v); box[2] = Math.max(box[2], u); box[3] = Math.max(box[3], v + deep);
        // (the sides that look at us: the outline goes round one way, and the holes the other)
        const [a, b] = at[(i + 1) % n];
        if (a < u) { wall.moveTo(u, v); wall.lineTo(a, b); wall.lineTo(a, b + deep); wall.lineTo(u, v + deep); wall.closePath(); }
      });
      top.closePath();
    }
    return { y: p.y, zone: p.zone, step: p.step, top, wall, box };
  });
  return { atlas, slabs, tags: new Map(), tagged: 0 };
}

const onto = (g: CanvasRenderingContext2D, s: View, d: number): void => g.setTransform(s.k * d, 0, 0, s.k * d, (s.w / 2 - s.u * s.k) * d, (s.h / 2 - s.v * s.k) * d);
export const toScreen = (s: View, p: P3): [number, number] => { const [u, v] = place(...p); return [(u - s.u) * s.k + s.w / 2, (v - s.v) * s.k + s.h / 2]; };
const trace = (g: CanvasRenderingContext2D, path: readonly P3[]): void => { g.beginPath(); path.forEach((p, i) => { const [u, v] = place(...p); if (i) g.lineTo(u, v); else g.moveTo(u, v); }); };
/** the floor of a shut District, as the plan has it */
const footprint = (w: Ward): P3[] => { const { min, max } = w.box, y = w.at[1]; return [[min[0], y, min[2]], [max[0], y, min[2]], [max[0], y, max[2]], [min[0], y, max[2]]]; };
const within = (y: number, band: Shown['band']): boolean => !band || (y >= band[0] && y < band[1]);

export function drawMap(g: CanvasRenderingContext2D, sheet: Sheet, s: View, what: Shown, d: number): void {
  const { atlas } = sheet, { band } = what, px = 1 / s.k;
  onto(g, s, d);
  g.lineJoin = g.lineCap = 'round';
  // the air
  const high = heightOn(AIR[0][0]), low = heightOn(0) + 60, air = g.createLinearGradient(0, high, 0, low), w = s.w * px, h = s.h * px;
  for (const [y, c] of AIR) air.addColorStop(Math.max(0, Math.min(1, (heightOn(y) - high) / (low - high))), c);
  g.fillStyle = air; g.fillRect(s.u - w, s.v - h, w * 2, h * 2);

  // what is still shut: a dim sheet with a broken line round it
  for (const q of atlas.wards) if (!q.open) {
    const on = within(q.at[1], band), picked = q.id === what.picked;
    trace(g, footprint(q)); g.closePath();
    g.globalAlpha = band && on ? 0.5 : picked ? 0.45 : 0.16; g.fillStyle = topOf(q.at[1]); g.fill();
    g.globalAlpha = band && !on ? 0.2 : 0.75; g.strokeStyle = picked ? GOLD : PAPER; g.lineWidth = (picked ? 2.5 : 1.4) * px; g.setLineDash([6 * px, 5 * px]); g.stroke(); g.setLineDash([]);
  }
  // the floors, the lowest first
  const seen = ([a, b, c, e]: Slab['box']): boolean => c > s.u - w / 2 && a < s.u + w / 2 && e > s.v - h / 2 && b < s.v + h / 2;
  for (const p of sheet.slabs) if (seen(p.box)) {
    g.globalAlpha = within(p.y, band) ? 1 : 0.22;
    g.fillStyle = edgeOf(p.y); g.fill(p.wall);
    g.fillStyle = topOf(p.y); g.fill(p.top, 'evenodd');
    g.strokeStyle = INK; g.lineWidth = (p.step ? 0.55 : 1.15) * px; g.stroke(p.top);
  }
  // the shut ones that lie under an open floor are seen through it
  for (const q of atlas.wards) if (!q.open && (q.id === what.picked || !band)) { trace(g, footprint(q)); g.closePath(); g.globalAlpha = 0.3; g.strokeStyle = PAPER; g.lineWidth = px; g.setLineDash([6 * px, 5 * px]); g.stroke(); g.setLineDash([]); }

  g.globalAlpha = within(STREET + 5, band) ? 1 : 0.3;
  trace(g, atlas.rail); g.strokeStyle = INK; g.lineWidth = Math.max(4.6 * px, 1.7); g.stroke(); g.strokeStyle = RED; g.lineWidth = Math.max(2.8 * px, 1.1); g.stroke();
  g.globalAlpha = 1;

  g.setTransform(d, 0, 0, d, 0, 0);
  if (s.k > 1.1) for (const q of atlas.sights) if (within(q.at[1], band)) sight(g, q.kind, toScreen(s, q.at), Math.min(1.7, 0.55 + s.k * 0.28));
  if (s.k > 1.9) streets(g, sheet, s, band);
  way(g, s, what);
  for (const q of atlas.stops) stop(g, toScreen(s, q.at), Math.min(1.25, 0.6 + s.k * 0.3));
  names(g, sheet, s, what);
  if (what.goal) mark(g, toScreen(s, what.goal));
  if (what.me) hero(g, s, what.me);
  compass(g, 34, 38);
}
/** the map is looked at from the north: south is up the sheet */
function compass(g: CanvasRenderingContext2D, x: number, y: number): void {
  g.save(); g.translate(x, y); g.lineJoin = 'round';
  g.beginPath(); g.arc(0, 0, 23, 0, 7); g.fillStyle = '#0d1316e6'; g.fill(); g.strokeStyle = BRASS; g.lineWidth = 1.5; g.stroke();
  g.beginPath(); g.moveTo(0, -16); g.lineTo(5, -5); g.lineTo(-5, -5); g.closePath(); g.fillStyle = PAPER; g.fill();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = BRASS; g.font = `700 16px ${HAN}`; g.fillText('南', 0, 4.5); g.font = `700 10px ${FACE}`; g.fillStyle = PAPER; g.fillText('S', 0, 16.5);
  g.restore();
}

/** a line on the sheet with a dark side, so that it is read on any floor */
function cased(g: CanvasRenderingContext2D, at: readonly (readonly [number, number])[], wide: number, colour: string, dash: number[] = []): void {
  g.beginPath(); at.forEach(([x, y], i) => { if (i) g.lineTo(x, y); else g.moveTo(x, y); });
  g.strokeStyle = INK; g.lineWidth = wide + 4; g.stroke();
  g.strokeStyle = colour; g.lineWidth = wide; g.setLineDash(dash); g.stroke(); g.setLineDash([]);
}
/** The way there: gold on foot, gold and red by train; and by every stair of it how far it goes up or down */
function way(g: CanvasRenderingContext2D, s: View, { walk, ride }: Shown): void {
  if (ride.length > 1) { const at = ride.map((p) => toScreen(s, p)); cased(g, at, 5, RED); g.beginPath(); at.forEach(([x, y], i) => { if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.strokeStyle = GOLD; g.lineWidth = 5; g.setLineDash([9, 9]); g.stroke(); g.setLineDash([]); }
  if (walk.length < 2) return;
  cased(g, walk.map((p) => toScreen(s, p)), 5, GOLD);
  for (const c of climbs(walk)) {
    const [x, y] = toScreen(s, c.at), word = `${Math.round(Math.abs(c.up))} m`;
    g.font = `700 13px ${FACE}`;
    const wide = g.measureText(word).width + 27, left = x + 12;
    chip(g, left, y - 12, wide, 24, INK, GOLD);
    g.fillStyle = GOLD; g.beginPath(); const m = left + 13, t = c.up > 0 ? -1 : 1; g.moveTo(m, y + 5 * t); g.lineTo(m - 5.5, y - 4 * t); g.lineTo(m + 5.5, y - 4 * t); g.fill();
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(word, left + 22, y + 0.5);
  }
}
/** every stretch of a way that goes one way up or down by more than a few metres, landings and all, and the middle of it */
export function climbs(walk: readonly P3[], most = 6): { at: P3; up: number }[] {
  const out: { at: P3; up: number }[] = [];
  let from = 0, top = 0, dir = 0;
  const done = (): void => { const up = walk[top][1] - walk[from][1]; if (Math.abs(up) >= most) { const half = walk[from][1] + up / 2; let i = from; while (i < top && (walk[i][1] - half) * Math.sign(up) < 0) i++; out.push({ at: walk[i], up }); } };
  for (let i = 1; i < walk.length; i++) {
    const on = walk[i][1] - walk[top][1];
    if (!dir) { if (Math.abs(walk[i][1] - walk[from][1]) > 1) { dir = Math.sign(walk[i][1] - walk[from][1]); top = i; } else if (Math.abs(on) < 0.05) from = top = i; } else if (on * dir > 0) top = i; else if (on * dir < -1.5) { done(); from = top; dir = -dir; top = i; }
  }
  if (dir) done();
  return out;
}

function chip(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, line: string): void {
  g.beginPath(); g.roundRect(x, y, w, h, 4); g.fillStyle = fill; g.fill(); g.strokeStyle = line; g.lineWidth = 1.4; g.stroke();
}
function stop(g: CanvasRenderingContext2D, [x, y]: [number, number], k: number): void {
  g.save(); g.translate(x, y); g.scale(k, k);
  g.beginPath(); g.arc(0, 0, 10, 0, 7); g.fillStyle = RED; g.fill(); g.strokeStyle = PAPER; g.lineWidth = 2; g.stroke();
  g.fillStyle = PAPER; g.beginPath(); g.roundRect(-5, -5.5, 10, 9, 2); g.fill(); g.fillStyle = RED; g.fillRect(-3.4, -3.6, 2.8, 3); g.fillRect(0.6, -3.6, 2.8, 3);
  g.strokeStyle = PAPER; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-3, 4); g.lineTo(-4.6, 6.4); g.moveTo(3, 4); g.lineTo(4.6, 6.4); g.stroke();
  g.restore();
}
function mark(g: CanvasRenderingContext2D, [x, y]: [number, number]): void {
  g.save(); g.translate(x, y - 17);
  g.fillStyle = INK; g.beginPath(); g.moveTo(0, 17); g.lineTo(-5, 7); g.lineTo(5, 7); g.fill();
  g.rotate(Math.PI / 4); g.fillStyle = GOLD; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.rect(-8, -8, 16, 16); g.fill(); g.stroke();
  g.restore();
}
/** who looks at the map: a red arrow the way they look, as it lies on the floor of the drawing */
function hero(g: CanvasRenderingContext2D, s: View, { at, look }: Here): void {
  const [x, y] = toScreen(s, at);
  g.save(); g.translate(x, y); const size = Math.max(0.68, Math.min(1, 0.4 + s.k * 0.3)); g.scale(size, size);
  g.beginPath(); g.ellipse(0, 0, 21, 21 * 0.72, 0, 0, 7); g.fillStyle = '#b02a1c40'; g.fill(); g.strokeStyle = PAPER; g.lineWidth = 2; g.stroke();
  g.scale(1, 0.8); g.rotate(Math.atan2(-Math.cos(look), -Math.sin(look)) + Math.PI / 2);
  g.beginPath(); g.moveTo(0, -17); g.lineTo(11, 11); g.lineTo(0, 5); g.lineTo(-11, 11); g.closePath(); g.lineJoin = 'round'; g.strokeStyle = PAPER; g.lineWidth = 5; g.stroke(); g.fillStyle = RED; g.fill();
  g.restore();
}

/** a street's name along it, where it is long enough on the sheet for the words */
function streets(g: CanvasRenderingContext2D, { atlas }: Sheet, s: View, band: Shown['band']): void {
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `italic 600 13px ${FACE}`;
  const said = new Set<string>();
  for (const r of atlas.roads) {
    let best = 0, at: [number, number, number] | null = null;
    for (let i = 0; i + 1 < r.path.length; i++) {
      const a = toScreen(s, r.path[i]), b = toScreen(s, r.path[i + 1]), l = Math.hypot(b[0] - a[0], b[1] - a[1]), y = (r.path[i][1] + r.path[i + 1][1]) / 2;
      if (l > best && within(y, band)) { best = l; at = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0])]; }
    }
    if (!at || said.has(r.name) || best < g.measureText(r.name).width + 12) continue;
    said.add(r.name);
    let turn = at[2];
    if (turn > Math.PI / 2 + 0.01) turn -= Math.PI; else if (turn <= -Math.PI / 2 + 0.01) turn += Math.PI;
    g.save(); g.translate(at[0], at[1]); g.rotate(turn); g.lineWidth = 3.5; g.strokeStyle = '#fff3d8cc'; g.strokeText(r.name, 0, 0); g.fillStyle = INK; g.fillText(r.name, 0, 0); g.restore();
  }
}

/** A name stands where it hides least: beside its District, off the floors and off the other names. Looked for again only when the scale changes */
function tagsAt(sheet: Sheet, k: number, size: (w: Ward) => [number, number]): void {
  if (Math.abs(sheet.tagged / k - 1) < 0.12) return;
  sheet.tagged = k; sheet.tags.clear();
  const put: [number, number, number, number][] = [], over = (a: readonly number[], b: readonly number[]): number => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const shut = sheet.atlas.wards.filter((w) => !w.open).map((w) => { const f = footprint(w).map((p) => place(...p)); return [Math.min(...f.map((q) => q[0])), Math.min(...f.map((q) => q[1])), Math.max(...f.map((q) => q[0])), Math.max(...f.map((q) => q[1]))] as const; });
  sheet.atlas.wards.forEach((w, zone) => {
    const own = sheet.slabs.filter((p) => p.zone === zone && !p.step), box = w.open ? own.reduce((a, p) => [Math.min(a[0], p.box[0]), Math.min(a[1], p.box[1]), Math.max(a[2], p.box[2]), Math.max(a[3], p.box[3])], [Infinity, Infinity, -Infinity, -Infinity]) : [...shut[zone - sheet.atlas.wards.filter((q) => q.open).length]];
    const [sw, sh] = size(w), tw = (sw + 8) / k, th = (sh + 8) / k, [a, b, c, e] = box, mu = (a + c) / 2, mv = (b + e) / 2;
    const spots = w.open ? [[mu, b - th / 2], [mu, e + th / 2], [a - tw / 2, mv], [c + tw / 2, mv], [a + tw / 2, b - th / 2], [c - tw / 2, b - th / 2], [a + tw / 2, e + th / 2], [c - tw / 2, e + th / 2], [a - tw / 2, b + th / 2], [c + tw / 2, b + th / 2], [a - tw / 2, e - th / 2], [c + tw / 2, e - th / 2], [mu, mv]] : [[mu, mv], [mu, b + th / 2], [mu, e - th / 2], [mu, e + th / 2], [mu, b - th / 2], [c + tw / 2, mv], [a - tw / 2, mv]];
    // (and not far from the middle of it: by its floors, since a road may run a long way out of it)
    const [fu, fv, fa] = w.open ? sheet.atlas.pieces.reduce((t, p) => { if (p.zone !== zone || p.step) return t; const [x, y] = place((p.box[0] + p.box[2]) / 2, p.y, (p.box[1] + p.box[3]) / 2); return [t[0] + x * p.area, t[1] + y * p.area, t[2] + p.area]; }, [0, 0, 0]) : [mu, mv, 1];
    if (w.open) for (let i = 0; i < 25; i++) spots.push([a - tw / 2 + ((c - a + tw) * (i % 5)) / 4, b - th / 2 + ((e - b + th) * Math.floor(i / 5)) / 4]);
    let best = Infinity, at: [number, number] = [mu, mv];
    spots.forEach(([u, v], i) => {
      const r: [number, number, number, number] = [u - tw / 2, v - th / 2, u + tw / 2, v + th / 2], cost = Math.min(i, 13) * 0.01 + Math.hypot(u - fu / fa, v - fv / fa) / 78 + (sheet.slabs.reduce((t, p) => t + over(r, p.box) * (p.zone === zone ? 0.9 : 1.6), 0) + 4 * put.reduce((t, p) => t + over(r, p), 0) + 0.7 * shut.reduce((t, p, n) => t + (sheet.atlas.wards.length - shut.length + n === zone ? 0 : over(r, p)), 0)) / (tw * th);
      if (cost < best) { best = cost; at = [u, v]; }
    });
    put.push([at[0] - tw / 2, at[1] - th / 2, at[0] + tw / 2, at[1] + th / 2]);
    sheet.tags.set(w.id, at);
  });
}
function names(g: CanvasRenderingContext2D, sheet: Sheet, s: View, what: Shown): void {
  const small = s.k < 0.95, en = small ? 12 : 15, zh = small ? 13 : 17, size = (w: Ward): [number, number] => { g.font = `700 ${en}px ${FACE}`; const a = g.measureText(w.name).width; g.font = `700 ${zh}px ${HAN}`; return [Math.max(a, g.measureText(w.zh).width) + (w.open ? 18 : 8), en + zh + (w.open ? 13 : 7)]; };
  tagsAt(sheet, s.k, size);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  // (a name that would lie under the hero or the goal lets them through)
  const clear = [what.me?.at, what.goal].flatMap((p) => (p ? [toScreen(s, p)] : []));
  for (const w of sheet.atlas.wards) {
    const [u, v] = sheet.tags.get(w.id)!, x = (u - s.u) * s.k + s.w / 2, y = (v - s.v) * s.k + s.h / 2, [tw, th] = size(w), on = within(w.at[1], what.band), top = y - th / 2 + (w.open ? 6 : 3) + en / 2;
    if (x < -tw || y < -th || x > s.w + tw || y > s.h + th) continue;
    g.globalAlpha = !on ? 0.35 : clear.some(([a, b]) => Math.abs(a - x) < tw / 2 + 12 && Math.abs(b - y) < th / 2 + 12) ? 0.5 : 1;
    if (w.open) { chip(g, x - tw / 2, y - th / 2, tw, th, w.id === what.picked ? '#d23a26' : '#8e1f16', BRASS); }
    g.font = `700 ${en}px ${FACE}`; g.fillStyle = PAPER;
    if (!w.open) { g.strokeStyle = '#16213acc'; g.lineWidth = 4; g.strokeText(w.name, x, top); }
    g.fillText(w.name, x, top);
    g.font = `700 ${zh}px ${HAN}`; g.fillStyle = w.open ? BRASS : '#e8d9b8';
    if (!w.open) g.strokeText(w.zh, x, top + en / 2 + zh / 2 + 2);
    g.fillText(w.zh, x, top + en / 2 + zh / 2 + 2);
  }
  g.globalAlpha = 1;
}

/** small drawings of what stands out, each on its own foot */
function sight(g: CanvasRenderingContext2D, kind: string, [x, y]: [number, number], k: number): void {
  g.save(); g.translate(x, y); g.scale(k, k); g.lineWidth = 1.4; g.strokeStyle = INK;
  const shape = (fill: string, draw: () => void): void => { g.beginPath(); draw(); g.fillStyle = fill; g.fill(); g.stroke(); };
  const poly = (...p: number[]): void => { for (let i = 0; i < p.length; i += 2) if (i) g.lineTo(p[i], p[i + 1]); else g.moveTo(p[0], p[1]); g.closePath(); };
  if (kind === 'grove') { g.lineWidth = 0.9; shape('#4f9a4a', () => g.arc(0, -4, 4.6, 0, 7)); } else if (kind === 'temple') {
    shape('#a52a1c', () => g.rect(-12, -9, 24, 9)); shape('#2d7d5b', () => poly(-18, -8, -10, -15, 10, -15, 18, -8)); shape('#2d7d5b', () => poly(-11, -15, -5, -22, 5, -22, 11, -15)); g.fillStyle = GOLD; g.fillRect(-2.5, -7, 5, 7);
  } else if (kind === 'station-mouth') { shape('#e8c35a', () => poly(-11, 0, -11, -30, 11, -30, 11, 0)); shape('#3a1712', () => g.rect(-6, -13, 12, 10)); } else if (kind === 'turning-sign') { shape(RED, () => g.rect(-1.5, -14, 3, 14)); shape('#2aa07c', () => g.roundRect(-7, -29, 14, 16, 2)); } else if (kind === 'giant-tooth') {
    shape('#fffbea', () => { g.moveTo(-8, -16); g.quadraticCurveTo(-4, -21, 0, -18); g.quadraticCurveTo(4, -21, 8, -16); g.lineTo(5.5, 0); g.lineTo(2, -8); g.lineTo(-2, -8); g.lineTo(-5.5, 0); g.closePath(); });
  } else if (kind === 'big-goldfish') { shape('#ff9232', () => { g.ellipse(-1, -10, 9, 6, 0, 0, 7); }); shape('#ff9232', () => poly(7, -10, 14, -16, 13, -4)); } else if (kind === 'noodle-stall') {
    shape('#c8321f', () => { g.moveTo(-11, -12); g.lineTo(11, -12); g.quadraticCurveTo(9, 0, 0, 0); g.quadraticCurveTo(-9, 0, -11, -12); g.closePath(); }); g.beginPath(); for (const u of [-4, 1, 6]) { g.moveTo(u, -14); g.quadraticCurveTo(u - 3, -18, u, -22); } g.stroke();
  } else { shape(kind === 'dial' ? '#fff3d0' : '#f6e9c9', () => g.arc(0, -10, kind === 'dial' ? 10 : 6, 0, 7)); g.strokeStyle = kind === 'dial' ? RED : INK; g.beginPath(); g.moveTo(0, -10); g.lineTo(kind === 'dial' ? 5 : 2.6, kind === 'dial' ? -16 : -12.6); g.stroke(); }
  g.restore();
}
