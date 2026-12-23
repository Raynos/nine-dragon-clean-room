// The whole city on one sheet: its four floors one over the other, each district by name with its levels, and a dotted line through his place on
// all of them, so that he sees what lies over him and under him. The floor he points at opens; the others are strips on a phone. What stands
// where is data: src/districts/<id>/chart.json, one for each district (tools/zone/charts.py works the outlines out). Who is open, where he is and
// where the story goes on is written on the board by src/zone/open/city-chart.ts.
import type { City, Mmo } from '../state';
import type { Paper } from './chart';
import { h } from './dom';

type XZ = readonly [number, number];
/** a small drawing that stands on the floor: metres to the side and up */
interface Drawn { at: XZ; lines: readonly (readonly XZ[])[]; red?: readonly (readonly XZ[])[] }
export interface Sheet {
  number: number; name: string; levels: XZ; /** 0 is the highest */ floor: number; /** the places in it that quests and missions name */ places: readonly string[];
  /** a travel stop that counts as found once that mission is done, for he was there in it: the spot's name, and the mission; true: from the start, as trains go there */ known?: Readonly<Record<string, string | true>>; /** other levels, once that quest is done */ later?: { after: string; levels: XZ };
  drawn?: readonly Drawn[]; /** the railway: along x, on legs, with a train on it */ rail?: { z: number; up: number; from: number; to: number; legs: readonly number[]; train: XZ };
  /** its lowest and its highest floor over the start square */ up: XZ; outline: readonly (readonly XZ[])[];
}
const files = import.meta.glob<Sheet>('../../districts/*/chart.json', { eager: true, import: 'default' });
/** every district of the city, by its folder */
export const SHEETS: Readonly<Record<string, Sheet>> = Object.fromEntries(Object.entries(files).map(([path, s]) => [path.split('/').at(-2)!, s] as const).sort((a, b) => a[1].number - b[1].number));
/** the district a place of a quest lies in */
export const districtOf = (place: string): string | null => Object.entries(SHEETS).find(([id, s]) => id === place || s.places.includes(place))?.[0] ?? null;
export const middle = (s: Sheet): { x: number; z: number } => { const ring = s.outline[0] ?? [[0, 0]], xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]); return { x: (Math.min(...xs) + Math.max(...xs)) / 2, z: (Math.min(...zs) + Math.max(...zs)) / 2 }; };
/** the floor of the map for whoever stands at that height, over the start square */
export const floorAt = (up: number): number => (up > 16 ? 0 : up > -14 ? 1 : up > -165 ? 2 : 3);

const FLOORS = [['Upper city', 'over the streets'], ['Street height', 'the start square'], ['Under city', 'below the streets'], ['The bottom', 'by the river']] as const;
/** half the city's side (m) */
const HALF = 250, FONT = 'system-ui, sans-serif';
const COLOURS = { open: '#6b4a22', edge: '#e9b95c', here: '#a0702c', hereEdge: '#ffe2a0', shut: '#1f1819', shutEdge: '#5d4c42', line: '#d8b67a', red: '#ff5a48', goal: '#ffcf5a', stop: '#63e6d2' };
type On = (x: number, z: number, up?: number) => [number, number];

export class CityMap {
  /** the card beside it, or under it on a phone */ readonly card = h('aside', 'mmo-city');
  private at = ''; private over = ''; private parts = [1, 1, 1, 1]; private readonly paths: { id: string; path: Path2D }[] = []; private strips: { floor: number; from: number; to: number }[] = []; private cardIs = ''; private hatch: CanvasPattern | null = null; private beat = 0;
  /** `leaving`: he sets off, and the map has to shut first: it holds the game, and the dark over a journey lifts only once the game goes on */
  constructor(private readonly mmo: Mmo, private readonly leaving: () => void = () => {}) {}
  private get city(): City { return this.mmo.city!; }
  private get floor(): number { return SHEETS[this.over || this.at]?.floor ?? 1; }
  /** it opens at the district he is in */
  opens(): void { this.at = this.city.him?.district ?? this.city.goal?.district ?? Object.keys(SHEETS)[0]!; this.over = ''; this.cardIs = ''; this.parts = [0, 1, 2, 3].map((i) => (i === this.floor ? 2 : 1)); this.fill(); }
  /** the district there, in the paper's own dots; a strip that is not open yet gives any district of its floor */
  private find(x: number, y: number): string | null { for (const { id, path } of [...this.paths].reverse()) if (this.g?.isPointInPath(path, x, y)) return id; return null; }
  private g: CanvasRenderingContext2D | null = null;
  points(x: number, y: number): void { this.over = this.find(x, y) ?? ''; }
  leaves(): void { this.over = ''; }
  press(x: number, y: number): void {
    const strip = this.strips.find((s) => y >= s.from && y < s.to), hit = this.find(x, y), open = strip && strip.floor === this.floor; let id = hit;
    // (a strip is too low to hit one district of it: it opens first, at the one that matters most there)
    if (strip && !open && (this.small || !hit)) { const on = Object.entries(SHEETS).filter(([, s]) => s.floor === strip.floor).map(([k]) => k), { him, goal, open: free } = this.city; id = on.find((k) => k === him?.district) ?? on.find((k) => k === goal?.district) ?? on.find((k) => free.includes(k)) ?? on[0]!; }
    if (id) { this.at = id; this.over = ''; this.fill(); }
  }
  /** up and down through the floors, left and right along one */
  step(dx: number, dy: number): void {
    const now = SHEETS[this.at]!, m = middle(now), all = Object.entries(SHEETS).map(([id, s]) => ({ id, s, ...middle(s) })), on = all.filter((q) => (dy ? q.s.floor === Math.max(0, Math.min(3, now.floor + dy)) : q.s.floor === now.floor && (q.x - m.x) * dx > 0));
    const next = on.sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z))[0]; if (next) { this.at = next.id; this.over = ''; this.fill(); }
  }
  private levels(id: string): string { const s = SHEETS[id]!, [a, b] = s.later && this.city.done(s.later.after) ? s.later.levels : s.levels; return `${a}–${b}`; }

  /** the card: what he has chosen, and where he can go from here */
  private fill(): void {
    const id = this.at, s = SHEETS[id]!, { open, goal, him, stops, go, not } = this.city, free = open.includes(id), mine = stops.filter((t) => t.district === id && t.found), lost = stops.filter((t) => t.district === id && !t.found).length, area = this.mmo.area;
    const is = JSON.stringify([id, free, goal, him?.district, mine, lost, not, area?.found]); if (is === this.cardIs) return; this.cardIs = is;
    this.card.replaceChildren(h('strong', '', s.name), h('span', '', `${FLOORS[s.floor]![0]}, level ${this.levels(id)}`),
      ...(him?.district === id ? [h('p', 'him', 'You are here')] : []), ...(goal?.district === id ? [h('p', 'goal', `Main quest: ${goal.name}`)] : []), ...(free ? [] : [h('p', 'dim', 'Still closed')]), ...(lost ? [h('p', 'dim', lost > 1 ? `${lost} travel stops not found yet` : 'Travel stop not found yet')] : []), ...(not && mine.some((t) => t.train && !t.here) ? [h('p', 'dim', 'By train from any stop you have found')] : []),
      ...(area?.id === id ? area.found.map((f) => h('p', 'dim', `${f.word} ${f.have}/${f.of}`)) : []),
      ...(go ? mine.filter((t) => !t.here).map((t) => { const b = h('button', '', not ?? `${t.train ? 'By train' : 'Travel'}: ${t.name}`); b.type = 'button'; b.disabled = !!not; b.addEventListener('click', (e) => { e.stopPropagation(); this.leaving(); go(t.id); }); return b; }) : []));
  }

  private small = false;
  draw(g: CanvasRenderingContext2D, { w, h: high, dpr }: Paper, dt: number): void {
    this.g = g; this.beat += dt; this.fill(); const small = (this.small = w / dpr < 620), chosen = this.over || this.at, floor = this.floor, { him, goal, open, stops } = this.city;
    const wants = [0, 1, 2, 3].map((i) => (i === floor ? (small ? 4.2 : 1.7) : 1)); this.parts = this.parts.map((p, i) => p + (wants[i]! - p) * Math.min(1, dt * 9));
    this.hatch ??= hatched(g); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, high); g.lineJoin = 'round'; g.lineCap = 'round'; this.paths.length = 0; this.strips = [];
    const left = small ? 4 * dpr : 150 * dpr, wide = w - left - (small ? 4 : 14) * dpr, lean = wide * (small ? 0.06 : 0.1), k = (wide - 2 * lean) / (2 * HALF), unit = high / this.parts.reduce((a, b) => a + b, 0), ons: On[] = []; let y0 = 0;
    const text = (t: string, x: number, y: number, size: number, fill: string, weight = 600, align: CanvasTextAlign = 'center'): void => { g.font = `${weight} ${size * dpr}px ${FONT}`; g.textAlign = align; g.textBaseline = 'alphabetic'; g.lineWidth = 3.4 * dpr; g.strokeStyle = '#0b0809'; g.strokeText(t, x, y); g.fillStyle = fill; g.fillText(t, x, y); };
    const labels: (() => void)[] = [];
    for (let f = 0; f < 4; f++) {
      const tall = unit * this.parts[f]!, on = f === floor, head = (small ? 17 : 6) * dpr, deep = Math.max(6 * dpr, tall - head - 12 * dpr), cx = left + wide / 2, cy = y0 + head + deep / 2, at: On = (x, z, up = 0) => [cx + x * k - (z / HALF) * lean, cy + (z * deep) / (2 * HALF) - up * k]; ons.push(at);
      this.strips.push({ floor: f, from: y0, to: y0 + tall }); y0 += tall;
      const c = [at(-HALF, -HALF), at(HALF, -HALF), at(HALF, HALF), at(-HALF, HALF)] as const, sheet = new Path2D(); c.forEach(([x, y], i) => (i ? sheet.lineTo(x, y) : sheet.moveTo(x, y))); sheet.closePath();
      g.fillStyle = '#050404'; g.fillRect(c[3][0], c[3][1], c[2][0] - c[3][0], 6 * dpr); g.fillStyle = '#171112'; g.fill(sheet); g.lineWidth = (on ? 1.8 : 1.1) * dpr; g.strokeStyle = on ? '#e9b95c' : '#54401f'; g.stroke(sheet);
      const [name, how] = FLOORS[f]!; if (small) text(`${name}, ${how}`, c[0][0] + 2 * dpr, c[0][1] - 5 * dpr, 12, on ? '#ffd98a' : '#b5a486', 600, 'left'); else { text(name, 4 * dpr, cy - 3 * dpr, 16, on ? '#ffd98a' : '#d9c8a6', 700, 'left'); text(how, 4 * dpr, cy + 15 * dpr, 13, '#a39376', 500, 'left'); }
      const here = Object.entries(SHEETS).filter(([, s]) => s.floor === f), said: [number, number, number, number][] = [];
      for (const [id, s] of here) {
        const path = new Path2D(); for (const ring of s.outline) { ring.forEach(([x, z], i) => { const p = at(x, z); if (i) path.lineTo(...p); else path.moveTo(...p); }); path.closePath(); } this.paths.push({ id, path });
        const free = open.includes(id), his = him?.district === id; g.fillStyle = his ? COLOURS.here : free ? COLOURS.open : this.hatch ?? COLOURS.shut; g.fill(path, 'evenodd'); g.lineWidth = (chosen === id ? 2.6 : 1.3) * dpr; g.strokeStyle = chosen === id ? '#fff1d6' : his ? COLOURS.hereEdge : free ? COLOURS.edge : COLOURS.shutEdge; g.stroke(path);
      }
      // (what stands on a floor is seen only when the floor is open enough)
      if (!small || on) for (const [, s] of here) this.stands(g, s, at, dpr, k);
      if (small && !on) continue;
      const size = small ? 12.5 : on ? 15 : 13.5;
      for (const t of stops) if (t.found && SHEETS[t.district]?.floor === f) { const [x, y] = at(t.at.x, t.at.z); said.push([x, y + 5 * dpr, 9 * dpr, 13 * dpr]); }
      if (him && SHEETS[him.district ?? '']?.floor === f) { const [x, y] = at(him.x, him.z); said.push([x, y + 6 * dpr, 9 * dpr, 16 * dpr]); }
      for (const [id, s] of [...here].sort((a, b) => Number(open.includes(b[0])) - Number(open.includes(a[0])))) {
        const m = middle(s), [x0, y] = at(m.x, m.z), free = open.includes(id), box = size * 2.1 * dpr; g.font = `700 ${size * dpr}px ${FONT}`; const half = g.measureText(s.name).width / 2, x = Math.max(left + half - (small ? 0 : 20 * dpr), Math.min(w - half - 3 * dpr, x0));
        // (`said`: middle, foot, half its width, height)
        const clear = (low: number): boolean => said.every(([a, b, wd, ht]) => Math.abs(a - x) > half + wd + 3 * dpr || low - box > b || b - ht > low), tries = Array.from({ length: 31 }, (_, i) => y + box / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 4 * dpr).filter((q) => q - box > c[0][1] - 14 * dpr && q < c[2][1] + 10 * dpr), low = tries.find(clear) ?? y + box / 2;
        said.push([x, low, half, box]); labels.push(() => { text(s.name, x, low - size * 1.05 * dpr, size, free ? '#fff1d6' : '#b9ab99', free ? 700 : 600); text(small ? this.levels(id) : `Level ${this.levels(id)}`, x, low - 2 * dpr, Math.max(12, size * 0.86), free ? '#ffcf7a' : '#978978'); });
      }
    }
    if (him) { g.setLineDash([3 * dpr, 5 * dpr]); g.lineWidth = 1.5 * dpr; g.strokeStyle = '#ffffffa0'; g.beginPath(); ons.forEach((at, i) => { const p = at(him.x, him.z); if (i) g.lineTo(...p); else g.moveTo(...p); }); g.stroke(); g.setLineDash([]); ons.forEach((at, i) => { if (i === him.floor) return; const [x, y] = at(him.x, him.z); g.beginPath(); g.ellipse(x, y, 6 * dpr, 3 * dpr, 0, 0, 7); g.strokeStyle = '#ffffffc0'; g.stroke(); }); }
    for (const say of labels) say();
    for (const t of stops) { const s = SHEETS[t.district]; if (!t.found || !s) continue; const [x, y] = ons[s.floor]!(t.at.x, t.at.z), r = (small && s.floor !== floor ? 4 : 7) * dpr; disc(g, x, y, r, '#0e2b2a', COLOURS.stop, 2 * dpr); disc(g, x, y, r * 0.34, COLOURS.stop); }
    if (goal && SHEETS[goal.district]) { const m = goal.at ?? middle(SHEETS[goal.district]!), [x, y0] = ons[SHEETS[goal.district]!.floor]!(m.x, m.z), r = (7.5 + Math.sin(this.beat * 4) * 0.8) * dpr, y = y0 - 14 * dpr; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); g.fillStyle = COLOURS.goal; g.fill(); g.lineWidth = 1.6 * dpr; g.strokeStyle = '#0b0809'; g.stroke(); }
    if (him) { const [x, y] = ons[him.floor]!(him.x, him.z), a = him.facing, r = 9 * dpr, sx = Math.sin(a), sy = Math.cos(a) * 0.75; g.beginPath(); g.moveTo(x + sx * r, y + sy * r); g.lineTo(x + -sx * r * 0.7 + sy * r * 0.8, y - sy * r * 0.7 - sx * r * 0.6); g.lineTo(x - sx * r * 0.25, y - sy * r * 0.25); g.lineTo(x - sx * r * 0.7 - sy * r * 0.8, y - sy * r * 0.7 + sx * r * 0.6); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.5 * dpr; g.strokeStyle = '#0b0809'; g.stroke(); }
  }
  /** its small drawings, and the railway */
  private stands(g: CanvasRenderingContext2D, s: Sheet, at: On, dpr: number, k: number): void {
    const lines = (all: readonly (readonly XZ[])[], [x0, z0]: XZ, colour: string): void => { const [x, y] = at(x0, z0); g.beginPath(); for (const l of all) l.forEach(([a, up], i) => (i ? g.lineTo(x + a * k, y - up * k) : g.moveTo(x + a * k, y - up * k))); g.lineWidth = 1.5 * dpr; g.strokeStyle = colour; g.stroke(); };
    for (const d of s.drawn ?? []) { lines(d.lines, d.at, COLOURS.line); if (d.red) lines(d.red, d.at, COLOURS.red); }
    if (!s.rail) return; const { z, up, from, to, legs, train } = s.rail, deck = 4;
    g.beginPath(); for (const x of legs) for (const q of [-3, 3]) { g.moveTo(...at(x + q, z)); g.lineTo(...at(x + q / 2, z, up)); } g.lineWidth = 1.2 * dpr; g.strokeStyle = '#8d7750'; g.stroke();
    g.beginPath(); for (const u of [up, up + deck]) { g.moveTo(...at(from, z, u)); g.lineTo(...at(to, z, u)); } for (let x = from; x < to; x += 9) { g.moveTo(...at(x, z, up)); g.lineTo(...at(x + 4.5, z, up + deck)); g.lineTo(...at(Math.min(to, x + 9), z, up)); } g.lineWidth = 1.1 * dpr; g.strokeStyle = COLOURS.line; g.stroke();
    const cars = Math.round((train[1] - train[0]) / 14); for (let i = 0; i < cars; i++) { const [x, y] = at(train[0] + i * 14, z, up + deck + 8); g.fillStyle = '#2a1d16'; g.fillRect(x, y, 13 * k, 8 * k); g.lineWidth = 1.2 * dpr; g.strokeStyle = COLOURS.edge; g.strokeRect(x, y, 13 * k, 8 * k); g.fillStyle = '#ffe2a0'; for (let q = 0; q < 3; q++) g.fillRect(x + (2 + q * 3.6) * k, y + 2.2 * k, 2.2 * k, 2.4 * k); }
  }
}
const disc = (g: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, edge?: string, wide = 0): void => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fill; g.fill(); if (edge) { g.lineWidth = wide; g.strokeStyle = edge; g.stroke(); } };
/** closed as yet: dark, with fine lines across */
function hatched(g: CanvasRenderingContext2D): CanvasPattern | null {
  const c = document.createElement('canvas'), n = 12; c.width = c.height = n; const p = c.getContext('2d')!; p.fillStyle = COLOURS.shut; p.fillRect(0, 0, n, n); p.strokeStyle = '#342829'; p.lineWidth = 2.4; p.beginPath(); for (const o of [-n, 0, n]) { p.moveTo(o - 2, n + 2); p.lineTo(o + n + 2, -2); } p.stroke(); return g.createPattern(c, 'repeat');
}
