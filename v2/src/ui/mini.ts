// The small map in the corner, always on: the floors round the hero from straight above, what they look at at the top, with the
// way ahead on it and an arrow when the goal is on another level. It is drawn on one canvas a little wider than what is
// seen of it, again only every few metres; between those the browser only turns and shifts it, which costs no drawing.
import type { P3 } from '../places/build';
import { citySheet, wayOf, type Ahead } from './map';
import type { Sheet } from './map-draw';
import { openScreen } from './screen';

/** the glass at night: worn steel floors, the way in brass, the line in cinnabar */
const NIGHT = '#0d1519', FLOOR = '#51616a', RIM = '#93a4aa', LOW = '#26333a', OVER = '#b9c6c9', GOLD = '#ffc65c', INK = '#0a0f12', RED = '#e0432c';
const DOT = { foe: '#ff5a42', elite: '#ffc65c', ask: '#ffd98a', shop: '#5ef2d6', errand: '#80eaff', board: '#ead0a2', trial: '#ffb46a', radio: '#a8ff9f' } as const;
/** the dots are drawn again so often (ms) */
const OFTEN = 100;
/** this much is drawn past what is seen, and after so many metres it is drawn again */
const SPARE = 14, MOVED = 7, LIFTED = 2;
/** floors this far from the hero's own height are another level (m) */
const LEVEL = 4.5;
/** a stair belongs to the level it leaves from for this much of its height (m) */
const STAIR = 13;

export class MiniMap {
  readonly root = document.createElement('button');
  private readonly canvas = document.createElement('canvas');
  /** whoever is about: a sheet of its own over the floors, which turns and shifts with them */
  private readonly over = document.createElement('canvas');
  private readonly north: HTMLElement;
  private readonly place: HTMLElement;
  private dotted = 0;
  private zone = '';
  private readonly arrow: HTMLElement;
  private readonly goal: HTMLElement;
  private readonly lift: HTMLElement;
  private tops: { y: number; reach: number; box: readonly number[]; path: Path2D }[] | null = null;
  private drawn: { x: number; y: number; z: number; to: P3 | null; size: number; way: boolean } | null = null;
  private walk: P3[] = [];
  private to: P3 | null = null;
  private asked = 0;
  private said = '';

  constructor(parent: HTMLElement, private readonly from: Ahead) {
    this.root.className = 'mini';
    this.root.setAttribute('aria-label', 'Map');
    this.root.innerHTML = '<span class="glass"></span><i class="north">N</i><i class="aim"></i><svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="M0-9L6.5 7 0 3.4-6.5 7z"/></svg><b class="lift"></b><span class="zone"></span>';
    this.root.querySelector('.glass')!.append(this.canvas, this.over);
    this.north = this.root.querySelector('.north')!; this.place = this.root.querySelector('.zone')!;
    this.arrow = this.root.querySelector('svg') as unknown as HTMLElement; this.goal = this.root.querySelector('.aim')!; this.lift = this.root.querySelector('.lift')!;
    this.root.addEventListener('click', () => { this.root.blur(); openScreen('map'); });
    parent.append(this.root);
  }

  /** `view`: the bearing the lens looks on (atan2(dx, dz)). Called every frame; most of them only turn the glass */
  draw(view: number, now = performance.now()): void {
    const sheet = this.root.offsetParent === null ? null : citySheet(this.from);
    if (!sheet) return;
    const me = this.from.me(), [x, y, z] = me.at, size = this.root.clientWidth, seen = size > 130 ? 58 : 42, k = size / 2 / seen, { drawn } = this;
    if (now - this.asked > 300) { this.asked = now; const w = wayOf(sheet, this.from); this.to = w.walk.length ? w.walk[w.walk.length - 1] : w.goal; this.walk = w.walk; }
    const same = drawn && drawn.size === size && drawn.way === this.walk.length > 1 && (drawn.to === this.to || (!!drawn.to && !!this.to && Math.hypot(drawn.to[0] - this.to[0], drawn.to[1] - this.to[1], drawn.to[2] - this.to[2]) < 2));
    if (!same || Math.hypot(drawn!.x - x, drawn!.z - z) > MOVED || Math.abs(drawn!.y - y) > LIFTED) this.paint(sheet, x, y, z, size, seen, k);
    const at = this.drawn!, turn = view - Math.PI;
    if (now - this.dotted > OFTEN) { this.dotted = now; this.dots(k, y, view); this.named(); }
    this.over.style.transform = this.canvas.style.transform = `translate(-50%, -50%) rotate(${turn.toFixed(4)}rad) translate(${((at.x - x) * k).toFixed(2)}px, ${((at.z - z) * k).toFixed(2)}px)`;
    const rim = size / 2;
    this.north.style.transform = `translate(${(Math.sin(turn) * rim).toFixed(1)}px, ${(-Math.cos(turn) * rim).toFixed(1)}px)`;
    this.arrow.style.transform = `translate(-50%, -50%) rotate(${(view - me.look).toFixed(3)}rad)`;

    // the goal: where it is, or where the way to it leaves the glass
    let p = this.to;
    this.goal.style.display = p ? '' : 'none';
    if (!p) { this.say(''); return; }
    const up = this.from.up(), off = (q: P3): number => Math.hypot(q[0] - x, q[2] - z);
    if (off(p) > seen - 5) p = this.walk.find((q) => off(q) > seen - 5) ?? p;
    const dx = p[0] - x, dz = p[2] - z, l = Math.hypot(dx, dz), m = Math.min(1, (seen - 5) / (l || 1)) * k, c = Math.cos(turn), s = Math.sin(turn);
    this.goal.style.transform = `translate(${((dx * c - dz * s) * m).toFixed(1)}px, ${((dx * s + dz * c) * m).toFixed(1)}px) rotate(45deg)`;
    this.say(Math.abs(up) > LEVEL ? `${up > 0 ? '▲' : '▼'} ${Math.round(Math.abs(up))} m` : '');
  }
  private say(word: string): void { if (word === this.said) return; this.said = word; this.lift.textContent = word; this.lift.style.display = word ? '' : 'none'; }

  private named(): void {
    const z = this.from.zone?.(), word = z ? `<b>${z.name}</b><small>${z.levels}</small>` : '';
    if (word !== this.zone) { this.zone = word; this.place.innerHTML = word; }
  }
  private marked = 0;
  private dots(k: number, y: number, view: number): void {
    const list = this.from.dots?.() ?? [];
    if (!list.length && !this.marked) return;
    this.marked = list.length;
    const { width } = this.canvas, d = Math.min(2, devicePixelRatio || 1), at = this.drawn!, g = this.over.getContext('2d')!;
    if (this.over.width !== width) { this.over.width = this.over.height = width; this.over.style.width = this.over.style.height = this.canvas.style.width; }
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, width, width);
    for (const p of list) {
      const far = Math.abs(p.at.y - y) > LEVEL, r = p.kind === 'foe' ? 3.5 : 5;
      g.setTransform(d, 0, 0, d, width / 2 + (p.at.x - at.x) * k * d, width / 2 + (p.at.z - at.z) * k * d);
      // (what has an upright stays upright on the glass, which turns under it)
      g.rotate(Math.PI - view);
      g.globalAlpha = far ? 0.45 : 1; g.fillStyle = DOT[p.kind]; g.strokeStyle = INK; g.lineWidth = 1.5;
      g.beginPath();
      if (p.kind === 'foe') g.arc(0, 0, p.awake ? r + 1 : r, 0, 7);
      else if (p.kind === 'elite') { g.moveTo(0, -r - 2); g.lineTo(r + 1, r); g.lineTo(-r - 1, r); g.closePath(); }
      else if (p.kind === 'errand') {
        g.rotate(Math.PI / 4); g.rect(-4.8, -4.8, 9.6, 9.6); g.rect(-2, -2, 4, 4);
      }
      else if (p.kind === 'trial') {
        g.rect(-2, -8, 4, 2.5);
        g.moveTo(5.4, .5); g.arc(0, .5, 5.4, 0, 2 * Math.PI); g.fill(); g.stroke();
        g.beginPath(); g.moveTo(0, -3.3); g.lineTo(0, .5); g.lineTo(2.7, 1.8); g.stroke();
        continue;
      }
      else if (p.kind === 'board') {
        g.rect(-4.5, -5.5, 9, 11); g.moveTo(-2.5,-2); g.lineTo(2.5,-2); g.moveTo(-2.5,1); g.lineTo(1,1);
      }
      else if (p.kind === 'radio') {
        g.arc(0, 0, 2.7, 0, Math.PI * 2);
        for (const a of [0, Math.PI]) { g.moveTo(5 * Math.cos(a - .83), 5 * Math.sin(a - .83)); g.arc(0,0,5,a-.83,a+.83); }
      }
      else if (p.kind === 'shop') g.rect(1 - r, 1 - r, 2 * r - 2, 2 * r - 2);
      else { g.moveTo(-2, -r - 2); g.lineTo(2, -r - 2); g.lineTo(1.2, 1.5); g.lineTo(-1.2, 1.5); g.closePath(); g.moveTo(1.8, 5); g.arc(0, 5, 1.8, 0, 7); }
      g.stroke(); g.fill();
      if (p.awake) { g.strokeStyle = DOT[p.kind]; g.beginPath(); g.arc(0, 0, r + 3.5, 0, 7); g.stroke(); }
    }
    g.globalAlpha = 1;
  }

  private paint(sheet: Sheet, x: number, y: number, z: number, size: number, seen: number, k: number): void {
    const { atlas } = sheet, d = Math.min(2, devicePixelRatio || 1), half = seen + SPARE, side = Math.round(half * 2 * k), g = this.canvas.getContext('2d')!;
    this.tops ??= atlas.pieces.map((p) => {
      const path = new Path2D();
      for (const r of p.rings) { for (let i = 0; i < r.length; i += 2) if (i) path.lineTo(r[i], r[i + 1]); else path.moveTo(r[i], r[i + 1]); path.closePath(); }
      return { y: p.y, reach: p.step ? STAIR : LEVEL, box: p.box, path };
    });
    if (this.canvas.width !== side * d) { this.canvas.width = this.canvas.height = side * d; this.canvas.style.width = this.canvas.style.height = `${side}px`; }
    this.drawn = { x, y, z, to: this.to, size, way: this.walk.length > 1 }; this.dotted = 0;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1; g.fillStyle = NIGHT; g.fillRect(0, 0, side * d, side * d);
    g.setTransform(k * d, 0, 0, k * d, (side / 2 - x * k) * d, (side / 2 - z * k) * d);
    g.lineJoin = g.lineCap = 'round';
    // what is under the hero's level is dim, what is over it only an outline
    for (const p of this.tops) if (p.box[2] > x - half && p.box[0] < x + half && p.box[3] > z - half && p.box[1] < z + half) {
      const off = p.y - y, on = Math.abs(off) < p.reach;
      g.globalAlpha = on ? 1 : off < 0 ? 0.8 : 0.07; g.fillStyle = on ? FLOOR : off < 0 ? LOW : OVER; g.fill(p.path, 'evenodd');
      g.globalAlpha = on ? 0.9 : 0.3; g.strokeStyle = on ? RIM : OVER; g.lineWidth = (on ? 1 : 0.8) / k; g.stroke(p.path);
    }
    g.globalAlpha = 1;
    const line = (path: readonly P3[], wide: number, colour: string): void => { g.beginPath(); path.forEach((p, i) => { if (i) g.lineTo(p[0], p[2]); else g.moveTo(p[0], p[2]); }); g.strokeStyle = colour; g.lineWidth = wide / k; g.stroke(); };
    line(atlas.rail, 4, INK); line(atlas.rail, 2.2, RED);
    if (this.walk.length > 1) { line(this.walk, 7, INK); line(this.walk, 4, GOLD); }
  }
}
