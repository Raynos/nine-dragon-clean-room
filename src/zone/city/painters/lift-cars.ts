// The cars of the city's goods lifts. In the city's file each is a bare box of light, 1.9 m by 3 m, that hangs in the air: seven of them, mostly two to a shaft. Here each is a car of iron with ribbed panels, warm milk glass
// with the shadow of whoever stands in it, a folding grille towards the open side, its rails, its cable and a red lamp. They stand still, and one bumps into the plain box as ever. All in one draw.
// One more, that is not in the file, runs without end between two of the ring streets over The Well's drop, where one sees it from the stair: it has no body, pushes nobody, and waits while somebody is close to it.
import * as THREE from 'three/webgpu';
import { attribute, clamp, float, length, mix, smoothstep, step, vec2, vec3, vec4 } from '../../../look/tsl';
import { weathering } from '../../../look/weathering';
import * as TSL from 'three/tsl';
import { texture, normalWorldGeometry } from '../../../look/tsl';
import { hash2 } from '../../../core/rng';
import { paints, type Painter, type Part, type Site } from '../painted';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any; type V = readonly [number, number, number];
/** m from the lens at which the plain form takes over, and from which none is drawn */ const NEAR = 40, FAR = 260;
/** Where each hangs, whole metres in the city's axes, with the number its dice are thrown by (who stands in it); m that the rails go up and down from the car's middle, m that the cable goes up, and whether the rails end in a head of their own with the wheels (else they reach something that holds them) */
interface Shaft { no: number; up: number; down: number; cable: number; head: boolean }
const shaft = (no: number, up: number, down: number, cable: number, head: boolean): Shaft => ({ no, up, down, cable, head });
export const SHAFTS: Readonly<Record<string, Shaft>> = {
  '4,136,-28': shaft(121801, 19.6, 36.2, 44, true),
  '7,173,-27': shaft(121802, 14, 7.2, 14, true),
  '-4,162,-155': shaft(126102, 47, 95, 47.5, false),
  '0,246,-155': shaft(126103, 14, 12, 14, true),
  '-127,106,141': shaft(128162, 8.7, 33, 11, false),
  '-130,130,141': shaft(128163, 14, 9.4, 14, true),
  '116,174,162': shaft(131285, 14, 30, 14, true),
};
export const shaftAt = (x: number, y: number, z: number): Shaft => SHAFTS[[x, y, z].map(Math.round).join()] ?? shaft(Math.round(Math.abs(x * 7 + z * 13 + y)), 6, 6, 6, true);
/** The one that runs: where its middle is at the lower street and at the upper one, which way it is turned (its open side looks over the drop), and from where to where its rails go */
export const RUNS = { x: 23.25, z: -19.75, yaw: .841, low: 101.5, high: 121.5, foot: 100, top: 127.8, no: 7 } as const;
/** m/s at most, s it takes to come to that, s it waits at each street, and m from the lens at which it stands and waits */ const PACE = 1.5, EASE = 1.6, WAITS = 2.5, SHY = 5;
/** m over the lower street, so many seconds after it set out from there */
export function rides(t: number): number {
  const long = RUNS.high - RUNS.low, goes = long / PACE + EASE, turn = 2 * (goes + WAITS), u = ((t % turn) + turn) % turn, back = u >= turn / 2, q = Math.min(goes, u - (back ? turn / 2 : 0));
  const s = q < EASE ? PACE * q * q / (2 * EASE) : q > goes - EASE ? long - PACE * (goes - q) ** 2 / (2 * EASE) : PACE * (q - EASE / 2); return back ? long - s : s;
}
const IRON: V = [.05, .052, .058], PANEL: V = [.13, .2, .19], RUST: V = [.16, .08, .045], LID: V = [.085, .085, .09];

/** triangles with their colour; `pane`: for the glass, where on it a point lies as seen from whoever stands inside: m across from them, m over the car's middle, m between them and the glass, and 1 */
export class Form {
  readonly place: number[] = []; readonly out: number[] = []; readonly paint: number[] = []; readonly pane: number[] = [];
  constructor(private readonly turned: (x: number, y: number, z: number) => V, private readonly way: (x: number, y: number, z: number) => V) {}
  get many(): number { return this.place.length / 3; }
  quad(a: V, b: V, c: V, d: V, n: V, hue: V, glow = 0, panes?: readonly (readonly [number, number, number, number])[]): void { const N1 = this.way(...n), all = [a, b, c, d]; for (const i of [0, 1, 2, 0, 2, 3]) { this.place.push(...this.turned(...all[i]!)); this.out.push(...N1); this.paint.push(...hue, glow); this.pane.push(...(panes?.[i] ?? [0, 0, 0, 0])); } }
  /** a box by its middle and its half lengths; `sides`: which of them, for what lies against something needs no back */
  box([x, y, z]: V, [a, b, c]: V, hue: V, glow = 0, sides = 'xXyYzZ'): void {
    const p = (i: number, j: number, k: number): V => [x + i * a, y + j * b, z + k * c]; for (const s of sides) {
      if (s === 'X') this.quad(p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1), [1, 0, 0], hue, glow); if (s === 'x') this.quad(p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1), [-1, 0, 0], hue, glow);
      if (s === 'Y') this.quad(p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1), [0, 1, 0], hue, glow); if (s === 'y') this.quad(p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1), [0, -1, 0], hue, glow);
      if (s === 'Z') this.quad(p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1), [0, 0, 1], hue, glow); if (s === 'z') this.quad(p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1), [0, 0, -1], hue, glow);
    }
  }
}

/** one car. Its open side is its own -x, the rails stand at both its z sides. `fine`: from near by */
export function car(f: Form, { no, up, down, cable, head }: Shaft, fine: boolean, /** only the car, or only its rails and cable */ only?: 'car' | 'shaft'): void {
  const r = (k: number): number => hash2(no, k), /* whoever stands inside: by the grille, and beside the middle, for a rail runs before that */ him = [-.34 - r(3) * .12, (r(2) < .5 ? -1 : 1) * (.26 + r(4) * .16)] as const;
  if (only !== 'shaft') {
  // floor, roof, corners
  f.box([0, -1.45, 0], [.94, .05, .94], IRON); f.box([0, 1.42, 0], [.94, .04, .94], LID); f.box([0, 1.5, 0], [.5, .05, .1], IRON); for (const x of [-1, 1]) for (const z of [-1, 1]) f.box([x * .9, 0, z * .9], [.05, 1.4, .05], IRON, 0, 'xXzZ');
  for (let side = 0; side < 4; side++) {
    // (0 the open side at -x, 1 and 3 the rails' sides, 2 the back)
    const w = side * Math.PI / 2, c = Math.round(Math.cos(w)), s = Math.round(Math.sin(w)), at = (across: number, y: number, deep: number): V => [-deep * c + across * s, y, across * c + deep * s], n: V = [-c, 0, s], own = -him[0] * c + him[1] * s, side2 = him[0] * s + him[1] * c, gap = .86 - own;
    const flat = (a0: number, a1: number, y0: number, y1: number, deep: number, hue: V, glass = false): void => { const q = [[a0, y0], [a1, y0], [a1, y1], [a0, y1]] as const; f.quad(at(q[0][0], q[0][1], deep), at(q[1][0], q[1][1], deep), at(q[2][0], q[2][1], deep), at(q[3][0], q[3][1], deep), n, hue, 0, glass ? q.map(([a, y]) => [a - side2, y, gap, 1] as const) : undefined); };
    const bar = (a: number, y: number, half: number, high: number, deep: number, thick: number, hue: V): void => { const m = at(a, y, deep), h: V = c ? [thick, high, half] : [half, high, thick]; f.box(m, h, hue, 0, fine ? 'xXyYzZ' : c ? (c > 0 ? 'xzZ' : 'XzZ') : s > 0 ? 'ZxX' : 'zxX'); };
    const open = side === 0, low = open ? -1.4 : -.42; flat(-.85, .85, low, 1.38, .86, IRON, true); bar(0, 1.32, .86, .06, .89, .03, IRON);
    if (!open) { flat(-.85, .85, -1.4, -.42, .88, PANEL); bar(0, -.4, .86, .035, .9, .03, IRON); if (fine) for (let i = -3; i <= 3; i++) bar(i * .235, -.92, .028, .47, .895, .018, PANEL); for (const a of fine ? [-.29, .29] : [0]) bar(a, .47, fine ? .017 : .03, .85, .885, .02, IRON); /* the cage across the glass */ for (const y of fine ? [.02, .47, .92] : [.47]) bar(0, y, .84, fine ? .009 : .022, .89, .009, IRON); }
    // the folding grille: uprights, and between them the crossed bars
    else { const m = fine ? 8 : 3; for (let i = 0; i <= m; i++) bar(-.8 + 1.6 * i / m, -.04, fine ? .012 : .03, 1.32, .92, .012, IRON); if (fine) for (let i = 0; i < m; i++) for (let j = 0; j < 6; j++) for (const e of [-1, 1]) { const a = -.8 + 1.6 * i / m, b = a + 1.6 / m, y = -1.3 + j * .42, y0 = e > 0 ? y : y + .42, y1 = e > 0 ? y + .42 : y; f.quad(at(a, y0 - .009, .915), at(b, y1 - .009, .915), at(b, y1 + .009, .915), at(a, y0 + .009, .915), n, IRON); } bar(0, -.42, .84, .02, .925, .012, IRON); }
  }
  // the lamp on its roof, and the shoes it runs with
  f.box([.55, 1.52, .5], [.05, .06, .05], IRON); f.box([.55, 1.61, .5], [.045, .045, .045], [1, .05, .03], 5); for (const z of [-1, 1]) for (const y of [-1.2, 1.2]) f.box([.1, y, z * .99], [.09, .11, .07], IRON);
  }
  if (only === 'car') return;
  // its rails with what holds them together, and its cable
  const from = only ? -down : 1.5;
  for (const z of [-1, 1]) { f.box([.1, (up - down) / 2, z * 1.1], [.05, (up + down) / 2, .035], RUST, 0, 'xXzZ'); f.box([z * .12, (cable + from) / 2, 0], [.018, (cable - from) / 2, .018], IRON, 0, 'xXzZ'); }
  for (let y = -down + 1.5; y < up - 1; y += fine ? 4.5 : 9) if (only || Math.abs(y) > 2.4) f.box([.2, y, 0], [.035, .05, 1.1], RUST, 0, 'xXyY');
  if (head) { f.box([.1, up, 0], [.16, .14, 1.35], IRON); f.box([0, up + .34, 0], [.26, .24, .07], RUST); }
}

/** a place and a way out, turned by `yaw` and set down there */
const turns = (X: number, Y: number, Z: number, yaw: number): ConstructorParameters<typeof Form> => { const c = Math.cos(yaw), s = Math.sin(yaw); return [(x, y, z) => [X + x * c + z * s, Y + y, Z - x * s + z * c], (x, y, z) => [x * c + z * s, y, -x * s + z * c]]; };
const fills = (g: THREE.BufferGeometry, f: Form): void => { for (const [n, l, k] of [['position', f.place, 3], ['normal', f.out, 3], ['paint', f.paint, 4], ['pane', f.pane, 4]] as const) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(l), k)); };
const RUN = shaft(RUNS.no, RUNS.top - RUNS.low, RUNS.low - RUNS.foot, RUNS.top - RUNS.low, false);
class Cars implements Painter {
  private readonly mesh: THREE.Mesh; private readonly geometry = new THREE.BufferGeometry(); private all: { part: Part | undefined; no: number; at: THREE.Vector3; high: number; low: number; forms: readonly [near: readonly [number, number], far: readonly [number, number]]; far: boolean | null }[] = []; private index: THREE.BufferAttribute | null = null; private shown = ''; private readonly runs: THREE.Mesh; private readonly forms: readonly [THREE.BufferGeometry, THREE.BufferGeometry]; private t = 0;
  // Painted owns these seven fixed parts. A cover changes which indices are
  // visible. Rebuilding every shaft and its car took 8–14 ms for each cell.
  private readonly known = new Set<Part>();
  private readonly parts = new Map<string, readonly Part[]>(); private readonly view = new THREE.Frustum(); private readonly turned = new THREE.Matrix4(); private readonly ball = new THREE.Sphere();
  constructor(private readonly site: Site) { this.mesh = new THREE.Mesh(this.geometry, site.lit(material())); this.mesh.name = 'the cars of the lifts'; this.mesh.frustumCulled = false; this.mesh.visible = false; site.scene.add(this.mesh);
    this.forms = [true, false].map((fine) => { const f = new Form(...turns(0, 0, 0, RUNS.yaw)); car(f, RUN, fine, 'car'); const g = new THREE.BufferGeometry(); fills(g, f); g.computeBoundingSphere(); return g; }) as [THREE.BufferGeometry, THREE.BufferGeometry];
    this.runs = new THREE.Mesh(this.forms[1], this.mesh.material); this.runs.name = 'the lift that runs'; this.runs.position.set(RUNS.x, RUNS.low, RUNS.z); site.scene.add(this.runs); }
  stands(id: string | number, parts: readonly Part[]): void { this.parts.set(String(id), parts); for (const p of parts) this.known.add(p); }
  near(): void { /* (the plain box is never drawn from afar, so this one is there at every distance) */ }
  private makes(): void {
    this.all = []; const all = new Form((x, y, z) => [x, y, z], (x, y, z) => [x, y, z]); const adds = (at: THREE.Vector3, yaw: number, s: Shaft, part?: Part): void => {
      const forms = [true, false].map((fine) => { const f = new Form(...turns(at.x, at.y, at.z, yaw)); car(f, s, fine, part ? undefined : 'shaft'); const from = all.many; for (const k of ['place', 'out', 'paint', 'pane'] as const) for (const v of f[k]) all[k].push(v); return [from, f.many] as const; }); this.all.push({ part, no: s.no, at, high: s.up, low: s.down, forms: [forms[0]!, forms[1]!], far: null }); };
    for (const p of this.known) adds(new THREE.Vector3(p.x, p.y, p.z), p.yaw, shaftAt(p.x, p.y, p.z), p);
    adds(new THREE.Vector3(RUNS.x, RUNS.low, RUNS.z), RUNS.yaw, RUN);
    const g = this.geometry; g.dispose(); fills(g, all);
    this.index = new THREE.BufferAttribute(new Uint32Array(Math.max(3, this.all.reduce((n, a) => n + a.forms[0][1], 0))), 1); g.setIndex(this.index); this.shown = '';
  }
  draw(eye: THREE.Vector3, dt: number): void {
    if (this.all.length !== this.known.size + 1) this.makes();
    const { runs } = this, off = runs.position.distanceTo(eye); if (off > SHY) this.t += dt; runs.position.y = RUNS.low + rides(this.t); runs.visible = off < FAR; const form = this.forms[off > (runs.geometry === this.forms[0] ? NEAR + 3 : NEAR) ? 1 : 0]; if (runs.geometry !== form) runs.geometry = form;
    const { camera } = this.site; this.view.setFromProjectionMatrix(this.turned.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem); let now = '';
    const seen = this.all.filter((a) => {
      if (a.part && !this.parts.get(a.part.cell)?.includes(a.part)) return false;
      const d = a.at.distanceTo(eye), r = (a.high + a.low) / 2 + 2; if (d > FAR + r) return false; this.ball.center.copy(a.at).setY(a.at.y + (a.high - a.low) / 2); this.ball.radius = r; if (!this.view.intersectsSphere(this.ball)) return false; a.far = d > (a.far === false ? NEAR + 3 : NEAR); now += `${a.no}${a.far ? 'f' : 'n'} `; return true; });
    this.mesh.visible = seen.length > 0; if (now === this.shown || !this.index) return; this.shown = now; let n = 0; const l = this.index.array as Uint32Array; for (const a of seen) { const [from, many] = a.forms[a.far ? 1 : 0]; for (let i = 0; i < many; i++) l[n++] = from + i; } this.index.clearUpdateRanges(); this.index.addUpdateRange(0, n); this.index.needsUpdate = true; this.geometry.setDrawRange(0, n);
  }
  end(): void { this.mesh.removeFromParent(); this.runs.removeFromParent(); for (const g of this.forms) g.dispose(); this.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
/** iron that has stood in the rain, and milk glass with a lamp behind it, as bright as a lit window and no brighter */
function material(): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ metalness: 0 }); m.name = 'cars of the lifts'; const paint: N = attribute('paint', 'vec4'), pane: N = attribute('pane', 'vec4'), n: N = (normalWorldGeometry as N).abs(), /* (its own place and not the city's: the dirt goes up and down with the car) */ p: N = TSL.positionLocal, flat: N = mix(p.zy, p.xy, step(n.x, n.z));
  const dirt: N = (texture(weathering(), flat.mul(.37)) as N), glass: N = pane.w, soft: N = pane.z.mul(.13).add(.03), a: N = pane.x.abs(), y: N = pane.y;
  // (whoever stands inside: head, shoulders and what is below, softer the farther they stand from the glass)
  const head: N = smoothstep(soft.add(.115), float(.115).sub(soft), length(vec2(pane.x, y.sub(.2).mul(.82)))), slope: N = a.add(clamp(y.add(.12), 0, 1).mul(.9)), body: N = smoothstep(soft.add(.235), float(.235).sub(soft), slope).mul(smoothstep(soft.add(.05), float(.05).sub(soft), y)), shade: N = clamp(head.add(body), 0, 1).mul(smoothstep(1.7, .3, pane.z).mul(.35).add(.6));
  const lamp: N = mix(.22, .62, smoothstep(-1.2, 1.3, y)).mul(shade.oneMinus()).mul(dirt.r.mul(.5).add(.72)); m.colorNode = vec4(mix(paint.xyz.mul(dirt.r.mul(.9).add(.5)), vec3(.2, .18, .15), glass), 1); m.roughnessNode = mix(dirt.r.mul(.3).add(.45), .35, glass); m.emissiveNode = mix(paint.xyz.mul(paint.w), vec3(.86, .42, .135).mul(lamp), glass); return m;
}
export default paints({ kinds: ['lift car'], opens: (site) => new Cars(site) });
