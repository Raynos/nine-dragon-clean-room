// What stands round a front: is there a neighbour right before it, and does a floor run along it that one can walk on? Asked of the boxes the city is made of, for a whole city at once.
import type { BoxCol } from '../core/physics';
import type { Paint } from '../core/place';

export type Box = BoxCol & { paint?: Paint };
/** m: the cells the boxes are sorted into, and the cube they lie in */
const CELL = 4, N = 130, LOW = -260, LOWY = -10;
const cell = (v: number, low: number): number => Math.min(N - 1, Math.max(0, Math.floor((v - low) / CELL)));
/** m: so much of a head's height is free over a floor, and so far may a floor lie beside where one looks for it */
const FREE = [.35, 1.1, 1.8, 2.25] as const, SAME = .16;

export class Around {
  private readonly first: Int32Array; private readonly list: Int32Array; /** the ways of each box's own axes: x, y, z of each */ private readonly turn: Float64Array; private readonly flat: Uint8Array;
  /** `ground`: how high the bare ground is there */
  constructor(readonly boxes: readonly Box[], private readonly ground?: (x: number, z: number) => number) {
    const n = boxes.length, count = new Int32Array(N * N * N + 1), span = new Int16Array(n * 6), turn = (this.turn = new Float64Array(n * 9)); this.flat = new Uint8Array(n);
    boxes.forEach((b, i) => {
      const { x: qx, y: qy, z: qz, w: qw } = b.rot ?? { x: 0, y: 0, z: 0, w: 1 }, o = i * 9; this.flat[i] = Math.abs(qx) < 1e-4 && Math.abs(qz) < 1e-4 ? 1 : 0;
      turn.set([1 - 2 * (qy * qy + qz * qz), 2 * (qx * qy + qw * qz), 2 * (qx * qz - qw * qy), 2 * (qx * qy - qw * qz), 1 - 2 * (qx * qx + qz * qz), 2 * (qy * qz + qw * qx), 2 * (qx * qz + qw * qy), 2 * (qy * qz - qw * qx), 1 - 2 * (qx * qx + qy * qy)], o);
      const reach = (c: number): number => Math.abs(turn[o + c]!) * b.hx + Math.abs(turn[o + 3 + c]!) * b.hy + Math.abs(turn[o + 6 + c]!) * b.hz, rx = reach(0), ry = reach(1), rz = reach(2);
      span.set([cell(b.x - rx, LOW), cell(b.x + rx, LOW), cell(b.y - ry, LOWY), cell(b.y + ry, LOWY), cell(b.z - rz, LOW), cell(b.z + rz, LOW)], i * 6);
    });
    const each = (i: number, on: (c: number) => void): void => { const s = i * 6; for (let k = span[s + 2]!; k <= span[s + 3]!; k++) for (let j = span[s + 4]!; j <= span[s + 5]!; j++) for (let l = span[s]!; l <= span[s + 1]!; l++) on((k * N + j) * N + l); };
    for (let i = 0; i < n; i++) each(i, (c) => { count[c + 1]!++; });
    for (let c = 0; c < N * N * N; c++) count[c + 1]! += count[c]!;
    this.first = count.slice(); this.list = new Int32Array(count[N * N * N]!);
    for (let i = 0; i < n; i++) each(i, (c) => { this.list[count[c]!++] = i; });
  }
  private holds(i: number, x: number, y: number, z: number): boolean {
    const b = this.boxes[i]!, t = this.turn, o = i * 9, u = x - b.x, v = y - b.y, w = z - b.z;
    return Math.abs(u * t[o]! + v * t[o + 1]! + w * t[o + 2]!) <= b.hx && Math.abs(u * t[o + 3]! + v * t[o + 4]! + w * t[o + 5]!) <= b.hy && Math.abs(u * t[o + 6]! + v * t[o + 7]! + w * t[o + 8]!) <= b.hz;
  }
  /** the first box this point lies in that `which` asks for, or null */
  at(x: number, y: number, z: number, which?: (b: Box) => boolean): Box | null {
    const c = (cell(y, LOWY) * N + cell(z, LOW)) * N + cell(x, LOW);
    for (let k = this.first[c]!; k < this.first[c + 1]!; k++) { const i = this.list[k]!; if (this.holds(i, x, y, z) && (!which || which(this.boxes[i]!))) return this.boxes[i]!; }
    return null;
  }
  /** every floor over or under this point, from `low` to `high`, with a man's height free above it, the lowest first. `on`: the box it is, or null for the ground */
  floors(x: number, z: number, low: number, high: number): { y: number; on: Box | null }[] {
    const out: { y: number; on: Box | null }[] = [], col = cell(z, LOW) * N + cell(x, LOW), free = (y: number): boolean => FREE.every((up) => !this.at(x, y + up, z));
    for (let k = cell(low, LOWY); k <= cell(high, LOWY); k++) {
      const c = k * N * N + col;
      for (let q = this.first[c]!; q < this.first[c + 1]!; q++) {
        const i = this.list[q]!, b = this.boxes[i]!, y = b.y + b.hy;
        if (!this.flat[i] || y < low || y > high || cell(y, LOWY) !== k || b.edge || Math.min(b.hx, b.hz) < .5 || !this.holds(i, x, y - Math.min(.01, b.hy), z)) continue;
        if (free(y)) out.push({ y, on: b });
      }
    }
    const g = this.ground?.(x, z); if (g !== undefined && g >= low && g <= high && free(g)) out.push({ y: g, on: null });
    out.sort((a, b) => a.y - b.y); return out.filter((f, i) => !i || f.y - out[i - 1]!.y > SAME);
  }
  /** does the floor go on here, at this height? */
  goesOn(x: number, z: number, y: number): boolean { return this.floors(x, z, y - SAME, y + SAME).length > 0; }
}
