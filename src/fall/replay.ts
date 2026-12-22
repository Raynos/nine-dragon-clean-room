// Plays a fall that a tool has written down (recorder.ts), for whoever draws it (dressed.ts): the same pieces at the same places each time, on every device,
// with no sum and no physics. It says what collapse.ts would say, and nothing more.
import type { Collapse, Loose, Stage, Stood } from './collapse';
import type { Mound, Step } from './mound';

/** ticks of a sixtieth between two places written down */ export const EVERY = 4;
export type PartRow = [of: number, x: number, y: number, z: number, hx: number, hy: number, hz: number, qx: number, qy: number, qz: number, qw: number];
export type Said = [tick: number, what: 'come', id: number, stage: number, landed: number, parts: PartRow[]] | [tick: number, what: 'go' | 'clear', id: number] | [tick: number, what: 'gone', blown: number, ids: number[]] | [tick: number, what: 'mound', grown: number];
export interface Take {
  /** the house: names of its pieces, the piece of each block, and each block's middle, half sizes and turn */ pieces: (string | null)[]; pc: number[]; blocks: number[][]; solid: number[];
  /** gone before it begins */ gone: number[]; said: Said[]; /** ticks in all */ ticks: number; /** for each piece that moves: its number, its first row, how many rows follow, and in which tick the first was written */ tracks: [id: number, from: number, n: number, tick: number][]; /** x y z in hundredths of a metre from `middle`, a turn in 32,767ths, seven a row, base64 of int16 */ rows: string; middle: [number, number, number];
}

const STAGES: readonly Stage[] = ['lump', 'bit', 'heap'];
type Told = Pick<Collapse, 'onBody' | 'onMove' | 'onClear' | 'onGone' | 'onMound'>;

export class Replay implements Told {
  onBody: Collapse['onBody'] = () => {}; onMove: Collapse['onMove'] = () => {}; onClear: Collapse['onClear'] = () => {}; onGone: Collapse['onGone'] = () => {}; onMound: Collapse['onMound'] = () => {};
  readonly stood: Stood; private readonly rows: Int16Array; private readonly tracks: Map<number, Take['tracks'][number]>; private readonly here = new Map<number, Loose>(); private t = 0; private next = 0;
  constructor(readonly of: string, private readonly take: Take, private readonly heap?: { mound: Mound; way: readonly Step[] }) {
    this.stood = { blocks: take.blocks.map(([x, y, z, hx, hy, hz, qx, qy, qz, qw]) => ({ x: x!, y: y!, z: z!, hx: hx!, hy: hy!, hz: hz!, q: { x: qx!, y: qy!, z: qz!, w: qw! }, mass: 1 })), joins: [], solid: Uint8Array.from(take.solid) };
    const text = atob(take.rows), bytes = new Uint8Array(text.length); for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i); this.rows = new Int16Array(bytes.buffer); this.tracks = new Map(take.tracks.map((k) => [k[0], k]));
  }
  /** what is gone and what lies there when it begins: once, when somebody listens */
  begin(): void { this.onGone(this.of, this.take.gone, false); this.say(); }
  get over(): boolean { return this.t >= this.take.ticks; }
  /** a sixtieth of a second */
  tick(): void { if (this.over) return; this.t++; this.say(); for (const l of this.here.values()) { const was = l.at.y; this.place(l); l.vy = (l.at.y - was) * 60; } }
  private say(): void {
    const { said } = this.take; for (; this.next < said.length && said[this.next]![0] <= this.t; this.next++) {
      const e = said[this.next]!; if (e[1] === 'gone') this.onGone(this.of, e[3], e[2] === 1); else if (e[1] === 'go' || e[1] === 'clear') { const l = this.here.get(e[2]); if (!l) continue; if (e[1] === 'clear') { this.onClear(l); continue; } this.here.delete(e[2]); this.onBody(l, false); } else if (e[1] === 'mound') { if (this.heap) this.onMound(this.of, e[2], this.heap.mound, this.heap.way); } else if (e[1] === 'come') { const l = this.make(e); this.here.set(l.id, l); this.onBody(l, true); }
    }
  }
  private make([, , id, stage, landed, parts]: Extract<Take['said'][number], { 1: 'come' }>): Loose {
    const at = { x: 0, y: 0, z: 0 }, turn = { x: 0, y: 0, z: 0, w: 1 }, l = { id, of: this.of, stage: STAGES[stage], landed: landed === 1, still: false, broken: false, age: 0, quiet: 0, mass: 1, cut: 0, vx: 0, vy: 0, vz: 0, at, turn, parts: parts.map(([of, x, y, z, hx, hy, hz, qx, qy, qz, qw]) => ({ of, x, y, z, hx, hy, hz, q: { x: qx, y: qy, z: qz, w: qw }, mass: 1 })), body: { translation: () => at, rotation: () => turn, linvel: () => ({ x: 0, y: l.vy, z: 0 }) } } as unknown as Loose & { turn: typeof turn }; this.place(l); return l;
  }
  private place(l: Loose): void {
    const [, from, n, born] = this.tracks.get(l.id)!, R = this.rows, first = Math.floor(born / EVERY), f = Math.min(n - 1, Math.max(0, this.t / EVERY - first)), i = Math.floor(f), k = f - i, a = (from + i) * 7, b = (from + Math.min(n - 1, i + 1)) * 7, m = this.take.middle, q = (l as unknown as { turn: { x: number; y: number; z: number; w: number } }).turn;
    l.at.x = m[0] + (R[a]! + (R[b]! - R[a]!) * k) / 100; l.at.y = m[1] + (R[a + 1]! + (R[b + 1]! - R[a + 1]!) * k) / 100; l.at.z = m[2] + (R[a + 2]! + (R[b + 2]! - R[a + 2]!) * k) / 100;
    const s = R[a + 3]! * R[b + 3]! + R[a + 4]! * R[b + 4]! + R[a + 5]! * R[b + 5]! + R[a + 6]! * R[b + 6]! < 0 ? -1 : 1, c = [3, 4, 5, 6].map((o) => R[a + o]! * (1 - k) + R[b + o]! * s * k), len = Math.hypot(...c) || 1; q.x = c[0]! / len; q.y = c[1]! / len; q.z = c[2]! / len; q.w = c[3]! / len; l.still = this.t / EVERY - first >= n;
  }
}
