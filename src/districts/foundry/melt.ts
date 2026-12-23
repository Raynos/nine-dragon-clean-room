// The melt in the channel, in its bed and in the moulds: one mesh whose every point knows how far down the channel it lies. Its heat is beat.ts's own
// reckoning, done once more on the graphics chip; over it goes a skin that breaks up into plates as it cools. And sparks, where the iron falls from the spout.
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { POUR, pour, since } from './beat';
import { BED, CHANNEL, FLOOR, FURNACE, spot } from './where';

/* eslint-disable @typescript-eslint/no-explicit-any */
const { attribute, clamp, exp, float, max, mix, mx_noise_float, positionWorld, select, smoothstep, uniform, vec3 } = TSL as unknown as Record<string, any>;
/** the moulds in the bed: rows along the street, and how many across */
const ROWS = 6, ACROSS = 3;
function pools(): THREE.BufferGeometry {
  const at: number[] = [], far: number[] = [], edge: number[] = [], index: number[] = [], { q, half, from, to, melt } = CHANNEL;
  const strip = (a: number, b: number, q0: number, q1: number, y: number, u: (s: number) => number): void => { const n = Math.max(1, Math.round((b - a) / .7)); for (let i = 0; i <= n; i++) { const s = a + (b - a) * i / n, k = at.length / 3; at.push(...spot(s, q0, y), ...spot(s, q1, y)); far.push(u(s), u(s)); edge.push(-1, 1); if (i < n) index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } };
  strip(from - .1, to + .15, q - half, q + half, melt, (s) => Math.max(0, s - from));
  // out of the furnace's mouth, down the spout (shapes.ts), which comes in at a slant
  { const ds = from - FURNACE.s, dq = q - FURNACE.q, l = Math.hypot(ds, dq), a = ds / l, b = dq / l, k = at.length / 3; for (const [d, y] of [[FURNACE.r + .24, .42], [l - .08, .37], [l + .14, melt + .01]] as const) for (const w of [-.29, .29]) at.push(...spot(FURNACE.s + a * d - b * w, FURNACE.q + b * d + a * w, y)); for (const i of [k, k + 2]) index.push(i, i + 2, i + 1, i + 1, i + 2, i + 3); far.push(0, 0, 0, 0, 0, 0); edge.push(-1, 1, -1, 1, -1, 1); }
  const long = (BED.to - BED.from) / ROWS, wide = (BED.q1 - BED.q0) / ACROSS;
  // one runner down the middle of the bed, and the moulds it feeds
  strip(BED.from, BED.to - .3, q - .07, q + .07, .25, (s) => s - from);
  for (let i = 0; i < ROWS; i++) for (let j = 0; j < ACROSS; j++) { const s = BED.from + (i + .5) * long, c = BED.q0 + (j + .5) * wide, u = s - from + Math.abs(c - q) * 1.2; strip(s - long * .27, s + long * .27, c - wide * .3, c + wide * .3, .252, () => u); if (j !== 1) strip(s - .04, s + .04, Math.min(c, q), Math.max(c, q), .249, () => u - .5); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('far', new THREE.Float32BufferAttribute(far, 1)); g.setAttribute('edge', new THREE.Float32BufferAttribute(edge, 1)); g.setIndex(index); g.computeVertexNormals(); return g;
}
export class Melt {
  readonly group = new THREE.Group(); private readonly t = uniform(0); private readonly runs = uniform(POUR.runs); private readonly rested = uniform(POUR.every - POUR.runs); private readonly flows = uniform(0); private readonly sparks: THREE.InstancedMesh; private readonly gone: { dispose(): void }[] = [];
  constructor(count: number) {
    const u = attribute('far', 'float'), t = this.t, comes = u.div(POUR.speed), goes = comes.add(this.runs), before = exp(max(t.add(this.rested).sub(comes), 0).div(-POUR.cools)), now = clamp(t.sub(comes).div(.6), 0, 1), after = exp(t.sub(goes).div(-POUR.cools));
    const heat = select(t.lessThan(comes), before, select(t.lessThan(goes), max(now, before), after)), p = positionWorld, run = this.flows;
    // plates of skin, which drift along with it while it runs; between them it is hotter
    const n = mx_noise_float(vec3(p.x.mul(3.2), run, p.z.mul(2.1).sub(run))).mul(.6).add(mx_noise_float(vec3(p.x.mul(9), run.mul(1.7), p.z.mul(6).sub(run.mul(1.6)))).mul(.4)), crack = smoothstep(.16, 0, n.abs()), skin = clamp(float(1.3).sub(heat), 0, 1);
    const h = clamp(heat.mul(float(1).sub(skin.mul(.6))).add(crack.mul(heat).mul(skin).mul(.7)), 0, 1.1), hot = h.pow(1.9),
      // white in the middle, where it runs fastest, orange along the kerbs; and dark islands of crust that drift on it, their rims bright
      side = attribute('edge', 'float').abs().add(n.mul(.5)), white = smoothstep(.75, .1, side).mul(smoothstep(.72, 1, h)), isle = mx_noise_float(vec3(p.x.mul(1.9), run.mul(.25), p.z.mul(1.5).sub(run.mul(.9)))).add(n.mul(.35)), /* (in the bed it lies still and skins over sooner) */ crust = smoothstep(.3, .38, isle.add(smoothstep(BED.from - CHANNEL.from - .3, BED.from - CHANNEL.from + .4, u).mul(.2))), by = new THREE.MeshStandardNodeMaterial({ roughness: .72, metalness: .3 });
    by.colorNode = vec3(.035, .03, .03); by.emissiveNode = mix(mix(vec3(1, .03, .003), vec3(1, .17, .012), smoothstep(.3, 1.05, h)), vec3(1, .66, .24), white).mul(hot).mul(white.mul(5).add(4.2)).mul(crust.mul(-.93).add(1));
    const g = pools(), pool = new THREE.Mesh(g, by); pool.name = 'melt'; pool.receiveShadow = true; this.group.add(pool);
    const bead = new THREE.BoxGeometry(.012, .012, .06), glow = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(11, 4.2, .8) }); this.sparks = new THREE.InstancedMesh(bead, glow, count); this.sparks.name = 'sparks of the melt'; this.sparks.frustumCulled = false; this.sparks.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.group.add(this.sparks); this.gone.push(g, by, bead, glow);
  }
  private readonly m = new THREE.Matrix4(); private readonly a = new THREE.Vector3(); private readonly b = new THREE.Vector3(); private readonly one = new THREE.Vector3(1, 1, 1); private readonly q = new THREE.Quaternion(); private readonly z = new THREE.Vector3(0, 0, 1); private clock = 0;
  draw(dt: number): void {
    const t = since(); this.t.value = t; const now = pour(), runs = t < now.runs; this.runs.value = now.runs; this.rested.value = now.rested; if (runs) this.flows.value += dt * 1.4; this.clock += dt;
    // every spark flies its own short bow from under the spout, again and again while it runs
    const [x, , z] = spot(CHANNEL.from - .2, CHANNEL.q); this.sparks.visible = runs; if (!runs) return;
    for (let i = 0; i < this.sparks.count; i++) {
      const life = .5 + (i * 37 % 11) * .06, k = (this.clock / life + i * .618) % 1, turn = i * 2.399 + Math.floor(this.clock / life + i * .618) * 1.7, out = .5 + (i * 53 % 17) * .11, rise = 1.6 + (i * 29 % 13) * .16, s = k * life, y = rise * s - 4.9 * s * s;
      this.a.set(x + Math.sin(turn) * out * s, FLOOR + .3 + Math.max(-.25, y), z + Math.cos(turn) * out * s); this.b.set(Math.sin(turn) * out, rise - 9.8 * s, Math.cos(turn) * out).normalize(); this.q.setFromUnitVectors(this.z, this.b); this.sparks.setMatrixAt(i, this.m.compose(this.a, this.q, this.one.setScalar(1 - k * .7)));
    }
    this.sparks.instanceMatrix.needsUpdate = true;
  }
  end(): void { for (const g of this.gone) g.dispose(); this.sparks.dispose(); this.group.clear(); }
}
