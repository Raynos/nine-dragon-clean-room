// The gates of a race in the picture: bamboo hoops hung with paper lanterns. The one he goes for burns, those after it glow, those behind him are out.
// On a roof a hoop stands on two canes; over a street it hangs on wires between the houses.
import * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';
import { mix, smoothstep, uniform, uv, vec3 } from '../look/tsl';

const CANE = { color: 0x8d6a35, roughness: 0.6 }, WIRE = { color: 0x0b0a0a, roughness: 0.7 }, LANTERNS = 10;
type State = 'next' | 'later' | 'done';
const LIT: Record<State, { colour: number; glow: number }> = { next: { colour: 0xff9a35, glow: 3.8 }, later: { colour: 0xe2421c, glow: 1.7 }, done: { colour: 0x2a1210, glow: 0 } };
const same = (a: Vec, b: Vec): boolean => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 0.5;
/** `foot`: the height of the roof under it, for one that stands; `wire`: how far out to either side the houses are that its wire is tied to */
export interface HoopAt { at: Vec; yaw: number; wide: number; foot?: number; wire?: number }

/** a paper lantern, its middle at the origin: six ribs of a round belly, and a cap at both ends */
export function lanternShape(size = 0.17): THREE.BufferGeometry {
  const g = new THREE.LatheGeometry([[0.45, -0.95], [0.72, -0.74], [0.95, -0.4], [1.03, 0], [0.95, 0.4], [0.72, 0.74], [0.45, 0.95]].map(([r, y]) => new THREE.Vector2(r! * size, y! * size)), 12); return g;
}
/** lit from inside: hot in the belly, redder towards the caps, and every rib a dark line. `power` is how strong */
export function paper(colour: number, glow: number): THREE.MeshStandardNodeMaterial & { power: { value: number } } {
  const power = uniform(glow), m = new THREE.MeshStandardNodeMaterial({ color: colour, roughness: 0.8 }), c = new THREE.Color(colour), y = uv().y, belly = smoothstep(0, 0.42, y).mul(smoothstep(1, 0.58, y)), rib = smoothstep(0.04, 0.16, y.mul(9).fract()).mul(smoothstep(0.96, 0.84, y.mul(9).fract()));
  m.emissiveNode = mix(vec3(c.r, c.g * 0.45, c.b * 0.35), vec3(c.r, c.g, c.b).mul(1.5).add(0.12), belly).mul(rib.mul(0.6).add(0.4)).mul(belly.mul(0.8).add(0.2)).mul(power); return Object.assign(m, { power });
}
const rod = (from: Vec, to: Vec, thick: number, m: THREE.Material): THREE.Mesh => {
  const a = new THREE.Vector3(from.x, from.y, from.z), d = new THREE.Vector3(to.x, to.y, to.z).sub(a), mesh = new THREE.Mesh(new THREE.CylinderGeometry(thick, thick * 1.15, d.length(), 7), m);
  mesh.position.copy(a).addScaledVector(d, 0.5); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); mesh.castShadow = true; return mesh;
};

export class Hoops {
  readonly group = new THREE.Group(); private readonly rings: { ring: THREE.Group; lamps: THREE.InstancedMesh; state: State | null; hit: number; at: number[]; legs: THREE.Mesh[] }[] = []; private t = 0;
  private readonly paper = Object.fromEntries((Object.keys(LIT) as State[]).map((k) => [k, paper(LIT[k].colour, LIT[k].glow)])) as Record<State, ReturnType<typeof paper>>;
  /** `ahead`: only so many are up at a time, the next one and those after it; the last one stands there when nobody races */
  constructor(private readonly all: readonly HoopAt[], private readonly ahead = Infinity) {
    const cane = new THREE.MeshStandardNodeMaterial(CANE), wire = new THREE.MeshStandardNodeMaterial(WIRE), lantern = lanternShape(0.15), m = new THREE.Matrix4(); this.group.name = 'hoops of a race';
    for (const [n, h] of all.entries()) {
      // (a course that ends where it began has one hoop there, not two)
      const one = all.findIndex((o) => same(o.at, h.at)); if (one < n) { this.rings.find((r) => r.at.includes(one))!.at.push(n); continue; }
      const ring = new THREE.Group(), hoop = new THREE.Mesh(new THREE.TorusGeometry(h.wide, 0.05, 8, 44), cane); hoop.castShadow = true; ring.add(hoop);
      const lamps = new THREE.InstancedMesh(lantern, this.paper.later, LANTERNS); for (let i = 0; i < LANTERNS; i++) { const a = (i + 0.5) / LANTERNS * Math.PI * 2; lamps.setMatrixAt(i, m.makeTranslation(Math.cos(a) * (h.wide + 0.13), Math.sin(a) * (h.wide + 0.13), 0)); } lamps.frustumCulled = false; ring.add(lamps);
      ring.position.set(h.at.x, h.at.y, h.at.z); ring.rotation.y = h.yaw; this.group.add(ring); this.rings.push({ ring, lamps, state: null, hit: 0, at: [n], legs: [] }); const { legs } = this.rings.at(-1)!;
      const out = (s: number, up: number): Vec => ({ x: h.at.x + Math.cos(h.yaw) * h.wide * s, y: h.at.y + up, z: h.at.z - Math.sin(h.yaw) * h.wide * s });
      if (h.foot !== undefined) for (const s of [-1, 1]) { const top = out(s * 0.92, 0.35), foot = { ...out(s * 1.12, 0), y: h.foot }; const leg = rod(foot, top, 0.045, cane); legs.push(leg); this.group.add(leg); }
      if (h.wire) for (const s of [-1, 1]) this.group.add(rod({ ...out(s * h.wire / h.wide, h.wide + 0.9) }, out(s * 0.7, h.wide * 0.714), 0.016, wire));
    }
  }
  /** `next`: how many of them he has behind him. Null: nobody races, and they only glow */
  show(next: number | null): void { this.rings.forEach((r) => { const up = this.ahead === Infinity || (next === null ? r.at.includes(this.all.length - 1) : r.at.some((i) => i >= next && i < next + this.ahead)); r.ring.visible = up; for (const l of r.legs) l.visible = up; const s: State = next === null || r.at.some((i) => i > next) && !r.at.includes(next) ? 'later' : r.at.includes(next) ? 'next' : 'done'; if (s === r.state) return; if (s !== 'next' && r.state === 'next' && next !== null) r.hit = 1; r.state = s; r.lamps.material = this.paper[s]; }); }
  draw(dt: number): void {
    this.t += dt; this.paper.next.power.value = LIT.next.glow * (1 + 0.35 * Math.sin(this.t * 7));
    // (the one he has just gone through jumps open)
    for (const r of this.rings) { r.hit = Math.max(0, r.hit - dt * 2.6); const k = 1 + Math.sin(r.hit * Math.PI) * 0.22; if (r.ring.scale.x !== k) r.ring.scale.set(k, k, 1); }
  }
  stop(): void { this.group.removeFromParent(); this.group.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); for (const m of Object.values(this.paper)) m.dispose(); }
}
