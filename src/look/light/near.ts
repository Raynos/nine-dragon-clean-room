// The nearest 128 lamps as real lights (row L5): sharp pools, shine on wet stone, and shade behind whatever stands in their way.
//
// They are 256 numbers of four, not lights of three.js, so they cost no draws and nothing is ever compiled again. A second
// small texture says which of them touch each 4 m of the space round the eye. A third holds what each one can see (round.ts).
// A lamp keeps its place while it is among the nearest and fades in and out by distance, so that none pops; the grid's own
// lamp light fades the other way, so that the sum stays the same.
import { common, commonList } from '../common';
import * as THREE from 'three/webgpu';
import { Break, If, Loop, int, ivec2, textureLoad } from 'three/tsl';
import { abs, clamp, dot, float, length, max, mix, normalize, smoothstep, step, texture, vec2, vec3 } from '../tsl';
import { LAMP } from './bake';
import { reaches, SIDE, TEXELS } from './round';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
export const NEAREST = 128;
/** no nearer than this does a lamp grow brighter (m²): at a hand's breadth it had 25 times its strength, and leaves, awnings and the wall beside the lens burnt out to white */
const CLOSE = 1.3;
const ACROSS = 16;
/** Of lamps that hang in a long row, one or more before every shop, so many burn as real ones: 51 pairs of bulbs round The Well drew the circle of the 128 in to 40 m (counted 25 December 2026). The others have
 *  their glowing glass and what the grids carry on from them. m: so much nearer than the first one left out, and one is there in full. As he goes along the row that is half as long a way, and none ever jumps:
 *  where two change places both are at nothing */
export const FEW = 4, SOFT = 5;
/** how much of each of them burns, the nearest first: `d` their ways to the lens, in order */
export const shares = (d: readonly number[]): number[] => d.map((v, i) => (d.length <= FEW ? 1 : i >= FEW ? 0 : Math.min(1, (d[FEW]! - v) / SOFT)));
/** cells of the list, m, and how many lamps one can name */
const CELL = 4, NX = 28, NY = 18, NZ = 28, NAMES = 24, WIDE = 224;

/** m a carried lamp goes before what it sees is worked out again, by how far it is from the lens: 0.2 up to 8 m, 0.5 at 20, 1 at 40 */
export const stepAt = (far: number): number => Math.max(0.2, far / 40);

export class Near {
  private readonly data = Array.from({ length: NEAREST * 2 }, () => new THREE.Vector4()); private readonly numbers: N = commonList(this.data, 'vec4');
  private readonly names = new Uint8Array(WIDE * Math.ceil((NX * NY * NZ * (NAMES / 4)) / WIDE) * 4);
  private readonly list = new THREE.DataTexture(this.names, WIDE, this.names.length / 4 / WIDE, THREE.RGBAFormat, THREE.UnsignedByteType);
  private readonly seen = new Uint16Array(ACROSS * SIDE * (NEAREST / ACROSS) * SIDE);
  dispose(): void { this.list.dispose(); this.round.dispose(); }
  private readonly round = new THREE.DataTexture(this.seen, ACROSS * SIDE, (NEAREST / ACROSS) * SIDE, THREE.RedFormat, THREE.HalfFloatType);
  /** the lowest cell of the list, and how far the 128 reach */
  private readonly low = common(new THREE.Vector3()); readonly edge = common(40); private readonly eye = common(new THREE.Vector3());
  private readonly slots: ({ lamp: number; map: Float32Array | null; on: number } | null)[]; private readonly place = new Map<number, number>();
  private order: { n: number; d: number }[] = []; private readonly from = new THREE.Vector3(1e9, 0, 0); private radius = 0;
  /** only for the check that must fail: the lamps then come and go at once */
  sudden = false;
  /** the lamps of long rows (FEW), by their places in the list; and how much of each burns in this picture */ few: readonly number[] = []; private readonly share = new Map<number, number>(); private readonly told = new THREE.Vector3(1e9, 0, 0); private toldOf: readonly number[] = [];
  private rows(eye: THREE.Vector3): void {
    /* (while he stands still nothing is reckoned) */ if (this.toldOf === this.few && eye.distanceToSquared(this.told) < 0.0025) return; this.told.copy(eye); this.toldOf = this.few;
    this.share.clear(); if (!this.few.length) return; const l = this.lamps, all = this.few.map((n) => ({ n, d: Math.hypot(l[n * LAMP]! - eye.x, l[n * LAMP + 1]! - eye.y, l[n * LAMP + 2]! - eye.z) })).sort((a, b) => a.d - b.d), much = shares(all.map((q) => q.d));
    /* (two more have their place already, with nothing: what they see is known before they are wanted) */ all.forEach(({ n }, i) => { this.share.set(n, i < FEW + 2 ? much[i]! : -1); });
  }
  /** lamps a cell had no room for, at the last look: 0 is well */
  dropped = 0;
  /** lamps whose colour changes as they burn, such as a screen's: linear colour times power, as in the list */
  private readonly live = new Map<number, [number, number, number]>();
  /** lamps that somebody carries: where each was when its place was last told to the worker, and when the nearest were last picked */
  private readonly carried = new Map<number, { told: THREE.Vector3; picked: THREE.Vector3; /** a question is out: the next one waits for its answer, so that they never pile up */ asked: boolean }>(); private stir = false;
  constructor(private list8: Float32Array, private readonly ask: (lamps: number[]) => void, readonly most = NEAREST) {
    this.slots = Array.from({ length: most }, () => null);
    for (const t of [this.list]) { t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; }
    this.round.minFilter = this.round.magFilter = THREE.LinearFilter; this.round.needsUpdate = true; this.list.name = 'Light • who is where'; this.round.name = 'Light • what they see';
  }
  /** The list is another one: a district of the city came or went. A lamp that hangs in both, in the same spot, burns on in its place, with the shade it had until the new one is worked out. (All of them went
   *  out here once and came back one by one: for a second everything he saw by lamplight was dark, 22 December 2026) */
  set(lamps: Float32Array, carried?: ReadonlyMap<number, number>): void {
    // Only a lamp with a live slot can keep its shade. Index these few
    // instead of formatting four numbers for every lamp in the city.
    // The sum finds candidates. Both the position and reach must match.
    const old = this.lamps, candidates = new Map<number, number[]>(), now = new Map<number, number>();
    const sum = (a: Float32Array, i: number): number => a[i]! + a[i + 1]! + a[i + 2]! + a[i + 3]!;
    for (const slot of this.slots) if (slot && !this.carried.has(slot.lamp)) {
      const k = sum(old, slot.lamp * LAMP), row = candidates.get(k);
      if (row) row.push(slot.lamp);
      else candidates.set(k, [slot.lamp]);
    }
    const reserved = carried?.size ? new Set(carried.values()) : undefined;
    if (candidates.size) for (let n = 0; n < lamps.length / LAMP; n++) {
      if (reserved?.has(n)) continue;
      const i = n * LAMP, row = candidates.get(sum(lamps, i));
      if (!row) continue;
      for (const lamp of row) {
        const j = lamp * LAMP;
        if (lamps[i] === old[j] && lamps[i + 1] === old[j + 1] && lamps[i + 2] === old[j + 2] && lamps[i + 3] === old[j + 3] && !now.has(lamp)) now.set(lamp, n);
      }
    }
    this.place.clear(); this.kept.length = 0;
    this.slots.forEach((s, i) => {
      if (!s) return;
      const n = this.carried.has(s.lamp) ? carried?.get(s.lamp) : now.get(s.lamp);
      if (n === undefined || this.place.has(n)) { this.slots[i] = null; return; }
      s.lamp = n; this.place.set(n, i); this.kept.push(n);
    });
    this.list8 = lamps; this.live.clear(); this.carried.clear(); this.own.clear(); this.from.setScalar(1e9); /* (the rows' shares go by places in the old list) */ this.share.clear(); this.told.setScalar(1e9);
  }
  /** those that burn on: what stands round them may be new, so they are asked for again */ private readonly kept: number[] = [];
  /** The colour a lamp burns with from now on. Its place in the list still goes by the colour it was listed with, and so do the grids: list it with its usual one. */
  tint(lamp: number, r: number, g: number, b: number): void { const c = this.live.get(lamp); if (c) { c[0] = r; c[1] = g; c[2] = b; } else this.live.set(lamp, [r, g, b]); }
  /** all it picks from, as `pack` lays them out: for whoever looks for lamps too (wet-shine.ts) */ get lamps(): Float32Array { return this.list8; }
  /** where a lamp is now */
  at(lamp: number): [number, number, number] { const o = lamp * LAMP; return [this.lamps[o], this.lamps[o + 1], this.lamps[o + 2]]; }
  /** A lamp in somebody's hand is here now. Its light is there at once; its shade follows in steps (`stepAt`), one question at a time. The grids don't know where it went: CityLight.carry keeps it out of them */
  move(lamp: number, x: number, y: number, z: number): void {
    const l = this.lamps, o = lamp * LAMP; let c = this.carried.get(lamp); if (!c) this.carried.set(lamp, (c = { told: new THREE.Vector3(1e9, 0, 0), picked: new THREE.Vector3(l[o], l[o + 1], l[o + 2]), asked: false })); l[o] = x; l[o + 1] = y; l[o + 2] = z;
    if (Math.hypot(x - c.picked.x, y - c.picked.y, z - c.picked.z) > 1) this.stir = true;
    if (!c.asked && this.place.has(lamp) && !this.own.has(lamp) && Math.hypot(x - c.told.x, y - c.told.y, z - c.told.z) > stepAt(Math.hypot(x - this.eye.value.x, y - this.eye.value.y, z - this.eye.value.z))) { c.told.set(x, y, z); c.asked = true; this.ask([lamp]); }
  }
  /** It was put down where it is now: a lamp like any other again, with the shade of that place */
  putDown(lamp: number): void { if (this.carried.delete(lamp) && this.place.has(lamp) && !this.own.has(lamp)) this.ask([lamp]); }
  /** forget what these see: something near them moved */
  forget(where: readonly number[]): void { const l = this.lamps, again: number[] = []; for (const s of this.slots) if (s && !this.own.has(s.lamp)) { const o = s.lamp * LAMP, r = l[o + 3]; if ([0, 1, 2].every((a) => l[o + a] + r >= where[a] && l[o + a] - r <= where[a + 3])) again.push(s.lamp); } if (again.length) this.ask(again); }

  /** Lamps whose shade somebody else reckons: one in a room of a house hangs inside a solid of the city, and a turned solid is cut into many boxes here, each of which stops it (round.ts, roundOf) */
  private readonly own = new Map<number, { map: Float32Array; faded: boolean }>();
  /** what this lamp sees from now on, wherever it is carried; null: what stands round it in the city again. Another list of lamps (`set`) forgets it */
  shade(lamp: number, map: Float32Array | null, /** the owner already fades its power */ faded = false): void {
    const old = this.own.get(lamp);
    if (map && old?.map === map && old.faded === faded) return;
    if (map) { this.own.set(lamp, { map, faded }); this.saw(lamp, map); }
    else if (this.own.delete(lamp) && this.place.has(lamp)) this.ask([lamp]);
  }
  /** what a lamp sees has been worked out */
  saw(lamp: number, reckoned: Float32Array): void {
    const own = this.own.get(lamp), map = own?.map ?? reckoned;
    const c = this.carried.get(lamp), at = this.place.get(lamp); if (c) c.asked = false; if (at === undefined) return; const s = this.slots[at]!, x = (at % ACROSS) * SIDE, y = Math.floor(at / ACROSS) * SIDE, H = THREE.DataUtils.toHalfFloat;
    for (let i = 0; i < TEXELS; i++) this.seen[(y + Math.floor(i / SIDE)) * ACROSS * SIDE + x + (i % SIDE)] = H(map[i]);
    s.map = map;
    // A talk fades its own lamp continuously across districts. Restarting this
    // second fade on every new list made the face go black for half a second.
    if (own?.faded) s.on = 1;
    this.round.needsUpdate = true;
  }

  /** Once a frame. About 0.1 ms, and 0.5 when he has gone a metre and the nearest are picked again. */
  follow(eye: THREE.Vector3, dt: number, power: Float32Array, flicker?: (lamp: number) => number): void {
    const l = this.lamps, { slots, place, data } = this; (this.eye.value as THREE.Vector3).copy(eye);
    let moved = false; const first = this.from.x === 1e9; this.rows(eye);
    if (this.stir || eye.distanceToSquared(this.from) > 1) {
      moved = true; this.stir = false; for (const [n, c] of this.carried) c.picked.fromArray(l, n * LAMP); this.from.copy(eye); this.order.length = 0;
      for (let n = 0; n < l.length / LAMP; n++) { const o = n * LAMP, d = Math.hypot(l[o] - eye.x, l[o + 1] - eye.y, l[o + 2] - eye.z); if (d < 72 && !(this.share.get(n)! < 0)) this.order.push({ n, d }); }
      this.order.sort((a, b) => a.d - b.d);
      this.radius = Math.min(56, this.order[this.most]?.d ?? 56); this.order.length = Math.min(this.order.length, this.most);
      // A carrier may have asked for its new position in move() above.
      const now = new Set(this.order.map((q) => q.n)), want = this.kept.splice(0).filter((n) => now.has(n) && !this.carried.get(n)?.asked);
      slots.forEach((s, i) => { if (s && !now.has(s.lamp)) { place.delete(s.lamp); slots[i] = null; } });
      let free = 0; for (const { n } of this.order) if (!place.has(n)) { while (slots[free]) free++; slots[free] = { lamp: n, map: null, on: 0 }; place.set(n, free); want.push(n); }
      // A moving room's own shadow is ready now. Asking the worker for
      // street occlusion at every new position only uploads it twice.
      let missing = 0;
      for (const n of want) {
        const own = this.own.get(n);
        if (own) { this.saw(n, own.map); continue; }
        const c = this.carried.get(n); if (c) { c.asked = true; c.told.fromArray(l, n * LAMP); }
        want[missing++] = n;
      }
      if (missing) { want.length = missing; this.ask(want); }
    }
    // (a metre and a half to spare: he may go one before they are picked again, and the edge may glide both ways)
    const e = this.edge.value as number, to = this.radius - 1.5; this.edge.value = first ? to : e + Math.max(-dt * 14, Math.min(dt * 14, to - e)); const far = this.edge.value as number;
    slots.forEach((s, i) => {
      if (!s) { data[NEAREST + i].set(0, 0, 0, i); return; }
      const q = s.lamp * LAMP, d = Math.hypot(l[q] - eye.x, l[q + 1] - eye.y, l[q + 2] - eye.z); if (s.map) s.on = this.sudden ? 1 : Math.min(1, s.on + dt * 2);
      const k = s.on * (this.sudden ? 1 : fade(d, far)) * (power[l[q + 7]] ?? 1) * (flicker?.(s.lamp) ?? 1) * Math.max(0, this.share.get(s.lamp) ?? 1);
      data[i].set(l[q], l[q + 1], l[q + 2], l[q + 3]); const c = this.live.get(s.lamp); data[NEAREST + i].set((c ? c[0] : l[q + 4]) * k, (c ? c[1] : l[q + 5]) * k, (c ? c[2] : l[q + 6]) * k, i);
    });
    if (moved) this.write(eye);
  }
  /** how much each named lamp does for its cell, while the list is written */
  private readonly worth = new Float32Array(NX * NY * NZ * NAMES); private readonly count = new Uint8Array(NX * NY * NZ);
  private write(eye: THREE.Vector3): void {
    const l = this.lamps, low = [Math.floor(eye.x / CELL) - NX / 2, Math.floor(eye.y / CELL) - NY / 2, Math.floor(eye.z / CELL) - NZ / 2], { count, worth, names } = this, edge = this.edge.value as number; count.fill(0); (this.low.value as THREE.Vector3).set(low[0], low[1], low[2]);
    names.fill(0); this.dropped = 0;
    // a full cell gives up the lamp that does least for it, counted at the cell's nearest point
    this.slots.forEach((s, i) => {
      if (!s) return; const o = s.lamp * LAMP, r = l[o + 3], bright = (l[o + 4] + l[o + 5] + l[o + 6]) * (fade(Math.hypot(l[o] - eye.x, l[o + 1] - eye.y, l[o + 2] - eye.z) - 1.5, edge) + 1e-4);
      const cx = l[o] / CELL - low[0], cy = l[o + 1] / CELL - low[1], cz = l[o + 2] / CELL - low[2], g = r / CELL, from = (c: number): number => Math.max(0, Math.floor(c - g)), to = (c: number, n: number): number => Math.min(n - 1, Math.floor(c + g)), off = (c: number, q: number): number => (c < q ? q - c : c > q + 1 ? c - q - 1 : 0);
      for (let z = from(cz), z1 = to(cz, NZ), y1 = to(cy, NY), x1 = to(cx, NX); z <= z1; z++) for (let y = from(cy); y <= y1; y++) for (let x = from(cx); x <= x1; x++) {
        const u = off(cx, x), v = off(cy, y), w = off(cz, z), dd = (u * u + v * v + w * w) / (g * g); if (dd >= 1) continue;
        const cell = (z * NY + y) * NX + x, first = cell * NAMES, k = 1 - dd * dd, does = bright * k * k / Math.max(dd * r * r, CLOSE); let at = count[cell];
        if (at === NAMES) { this.dropped++; at = 0; for (let q = 1; q < NAMES; q++) if (worth[first + q] < worth[first + at]) at = q; if (worth[first + at] >= does) continue; } else count[cell]++;
        names[first + at] = i + 1; worth[first + at] = does;
      }
    });
    this.list.needsUpdate = true;
  }

  /** TSL: how much of the grid's own lamp light a place still needs: 0 near the eye, where the 128 do it */
  rest(p: N): N { const d: N = length(p.sub(this.eye)); return smoothstep(this.edge.mul(0.7), this.edge, d); }

  /** The same cell, power and visibility as each() below, for shadows beneath
   * moving feet. Horizontal offset from the lamp, height over the floor and
   * incident luminance on that floor. No walk over the city's light list. */
  onFloor(x: number, y: number, z: number, light: (dx: number, h: number, dz: number, e: number) => void): void {
    const low = this.low.value as THREE.Vector3;
    const a = Math.floor(x / CELL) - low.x, b = Math.floor(y / CELL) - low.y, c = Math.floor(z / CELL) - low.z;
    if (a < 0 || b < 0 || c < 0 || a >= NX || b >= NY || c >= NZ) return;
    const cell = (c * NY + b) * NX + a, start = cell * NAMES;
    for (let j = 0; j < this.count[cell]; j++) {
      const i = this.names[start + j] - 1, map = this.slots[i]?.map;
      if (!map) continue;
      const p = this.data[i], h = p.y - y;
      if (h <= 0) continue;
      const dx = x - p.x, dz = z - p.z, dd = dx * dx + h * h + dz * dz, rr = p.w * p.w;
      if (dd >= rr) continue;
      const rgb = this.data[NEAREST + i], power = rgb.x * .2126 + rgb.y * .7152 + rgb.z * .0722;
      if (power <= 0) continue;
      const w = dd / rr, fall = 1 - w * w;
      const e = power * fall * fall / Math.max(dd, CLOSE) * h / Math.sqrt(dd) * reaches(map, dx, -h, dz);
      if (e > 0) light(dx, h, dz, e);
    }
  }

  /** TSL: every near lamp that reaches this place, given to `light(way, colour)`: the way to it and what arrives */
  each(p: N, light: (way: N, colour: N) => void): void {
    const at: N = p.div(CELL).floor().sub(this.low), n: N = vec3(NX, NY, NZ), ok: N = at.x.greaterThanEqual(0).and(at.y.greaterThanEqual(0)).and(at.z.greaterThanEqual(0)).and(at.x.lessThan(n.x)).and(at.y.lessThan(n.y)).and(at.z.lessThan(n.z));
    If(ok, () => {
      const cell: N = int(at.z.mul(NY).add(at.y).mul(NX).add(at.x)).mul(NAMES / 4).toVar();
      Loop(NAMES, ({ i }: { i: N }) => {
        const t: N = cell.add(int(i).div(4)), four: N = textureLoad(this.list, ivec2(t.mod(WIDE), t.div(WIDE)) as N), who: N = int(four.element(int(i).mod(4)).mul(255).add(0.5)).toVar();
        If(who.equal(0), () => { Break(); });
        const A: N = this.numbers.element(who.sub(1)).toVar(), to: N = A.xyz.sub(p).toVar(), dd: N = dot(to, to).toVar(), rr: N = A.w.mul(A.w);
        If(dd.lessThan(rr), () => {
          const B: N = this.numbers.element(who.add(NEAREST - 1)).toVar(), w: N = dd.div(rr), fall: N = float(1).sub(w.mul(w)), lit: N = this.sees(to.negate(), B.w, dd);
          light(normalize(to), B.rgb.mul(fall.mul(fall).div(max(dd, CLOSE))).mul(lit));
        });
      });
    });
  }
  /** the same sum as `reaches` in round.ts */
  private sees(from: N, slot: N, dd: N): N {
    const s: N = from.div(abs(from.x).add(abs(from.y)).add(abs(from.z)).add(1e-5)), sign = (v: N): N => step(0, v).mul(2).sub(1), fold: N = vec2(float(1).sub(abs(s.y)).mul(sign(s.x)), float(1).sub(abs(s.x)).mul(sign(s.y)));
    const o: N = mix(s.xy, fold, step(s.z, 0)).mul(0.5).add(0.5).mul(SIDE - 1).add(0.5), row: N = slot.div(ACROSS).floor(), at: N = o.add(vec2(slot.sub(row.mul(ACROSS)), row).mul(SIDE)).div(vec2(ACROSS * SIDE, (NEAREST / ACROSS) * SIDE));
    const far: N = (texture(this.round, at) as N).level(0).r, d: N = dd.sqrt(), slack: N = d.mul(0.07).add(0.12);
    return clamp(float(1).sub(d.sub(far).sub(slack).div(slack.add(0.1))), 0, 1);
  }
}
/** how strong a real light is, by how far it is and how far the 128 reach */
export const fade = (d: number, edge: number): number => { const t = Math.min(1, Math.max(0, (d / edge - 0.7) / 0.3)); return 1 - t * t * (3 - 2 * t); };
