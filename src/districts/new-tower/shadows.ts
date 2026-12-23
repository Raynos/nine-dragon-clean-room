// What shows through the frosted panes of Mak's doors: shelves with jars, or somebody who waits. A shadow on frosted glass is wide and soft while its owner
// stands back, and small and sharp when he comes up to the pane. Whoever waits does that once, when he first comes near. Then he stands still.
import * as THREE from 'three/webgpu';
import { Fn, abs, float, length, max, min, smoothstep, uniform, uv, vec2, vec3 } from '../../look/tsl';
import { BEHIND, LEAVES, leafTurn, turned, type Behind } from './mak';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** the pane: from its leaf's edge, its middle and half its height over the floor, and how far before the leaf the shadow lies (m) */
const EDGE = .13, MIDDLE = 1.46, HALF = .4, OUT = .0135;
/** whoever waits steps up to the pane when the lens is so near: it hangs some 4 m behind the hero, so he is then two steps before that door. (Nearer than the first, the lens has its back to it, and nobody would see it.) And the seconds it takes */
export const COMES = [2.4, 5.9] as const, SECS = 2.6;
/** how soft the edge is (m), how large the shadow, how far to one side: standing back, and at the pane */
export const BACK = { soft: .075, size: 1.28, side: .07 }, AT = { soft: .013, size: 1, side: -.02 };
const between = (m: number): boolean => m > COMES[0] && m < COMES[1];
/** 0 standing back, 1 at the pane: slowly off, slowly there */
export const step = (secs: number): number => { const t = Math.min(1, Math.max(0, secs / SECS)); return t * t * (3 - 2 * t); };

const box = (p: N, x: number, y: number, hx: number, hy: number, r: number): N => { const q: N = abs(p.sub(vec2(x, y))).sub(vec2(hx - r, hy - r)); return length(max(q, vec2(0, 0))).add(min(max(q.x, q.y), 0)).sub(r); };
/** two shapes run into one another over `k` metres, as a neck runs into shoulders */
const melt = (a: N, b: N, k: number): N => { const h: N = max(float(k).sub(abs(a.sub(b))), 0).div(k); return min(a, b).sub(h.mul(h).mul(k / 4)); };
/** metres from the shadow's edge at `p`, less than 0 inside it */
function edge(p: N, is: Behind, wide: number): N {
  if (is === 'who') { // (short neck, broad head: a bottle is what it was before)
    const round = (y: number, a: number, b: number): N => length(p.sub(vec2(0, y)).div(vec2(a, b))).sub(1).mul(Math.min(a, b)), head = melt(round(.152, .108, .105), round(.09, .084, .088), .04);
    return melt(melt(head, box(p, 0, -.02, .07, .1, .02), .03), melt(box(p, 0, -.44, .22, .4, .12), round(-.055, .15, .07), .07), .04); }
  let d: N = float(1); for (const [k, y] of [-.35, -.09, .17].entries()) { d = min(d, box(p, 0, y, wide / 2, .012, .004)); for (let j = 0; j < 4; j++) if ((j + k * 3) % 4) { const h = .045 + (j * 7 + k * 5) % 5 * .012; d = min(d, box(p, -wide / 2 + wide * (j + .5) / 4 + (k - 1) * .012, y + .012 + h, .04, h, .022)); } } return d;
}
export class Shadows {
  readonly group = new THREE.Group(); private readonly all: { leaf: number; who: boolean; mesh: THREE.Mesh; soft: N; size: N; side: N; secs: number }[] = [];
  private readonly m = new THREE.Matrix4(); private readonly on = new THREE.Matrix4();
  constructor() {
    this.group.name = 'shadows behind the panes';
    LEAVES.forEach((l, i) => {
      const is = BEHIND[i]!; if (is !== 'who' && is !== 'shelves') return; const w = l.wide - .006, wide = w - EDGE * 2, who = is === 'who', soft: N = uniform(who ? BACK.soft : .02), size: N = uniform(who ? BACK.size : 1), side: N = uniform(who ? BACK.side : 0);
      const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); mat.name = 'Shadow on frosted glass'; mat.colorNode = vec3(.035, .02, .012);
      mat.opacityNode = Fn(() => { const p: N = uv().sub(.5).mul(vec2(wide, HALF * 2)).sub(vec2(side, 0)).div(size); return float(1).sub(smoothstep(soft.negate(), soft, edge(p, is, wide).mul(size))).mul(.9); })();
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wide, HALF * 2), mat); mesh.matrixAutoUpdate = false; mesh.renderOrder = 1; mesh.name = `${is} at door ${l.door}`; this.group.add(mesh); this.all.push({ leaf: i, who, mesh, soft, size, side, secs: 0 });
    });
    this.see(0, null);
  }
  /** once a picture: the panes go with their leaves, and whoever waits comes up when somebody is near */
  see(dt: number, eye: { x: number; z: number } | null): void {
    for (const q of this.all) {
      const l = LEAVES[q.leaf]!, w = l.wide - .006; q.mesh.matrix.copy(this.m.makeRotationY(leafTurn(l, turned[q.leaf]!) * Math.PI / 180).setPosition(...l.hinge).multiply(this.on.makeTranslation(l.side * w / 2, MIDDLE, OUT))); q.mesh.matrixWorldNeedsUpdate = true;
      if (!q.who || !eye || (!q.secs && !between(Math.hypot(eye.x - l.hinge[0], eye.z - l.hinge[2]))) || q.secs >= SECS) continue;
      q.secs = Math.min(SECS, q.secs + dt); const t = step(q.secs); for (const k of ['soft', 'size', 'side'] as const) q[k].value = BACK[k] + (AT[k] - BACK[k]) * t;
    }
  }
}
