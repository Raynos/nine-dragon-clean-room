// What moves on Mrs Yiu's platform: the chains, by which one reads how heavy the floor is; her brass lever; and four tonnes of iron on the open side.
// In the platform's own metres, as her rules have it (yiu.ts): +x is the open side.
import * as THREE from 'three/webgpu';
import { clamp } from '../../core/rng';
import { HANDLE_AXIS, openLift, STAND_AXIS, WEIGHT_EYES, type LiftName } from '../../look/catalogue/lift';
import { Green } from '../../look/green/green';

const LINK = 0.17, HALF = 3.9, HEAD = 13.4, POST = 1.08, REST = 7.6, LOW = -5.6, /** its middle over its foot */ FOOT = 1.05;
/** how far the lever leans (rad): to her side while the floor is light, in against her hip when it is heavy */
const LEANS = { light: 0.14, heavy: 0.56 } as const, /** the middle of its grip over its axis (m) */ GRIP = 0.55;
/** while she hauls at it, it gives a little, to and fro (rad), once in so many seconds: yiu_lever and yiu_heavy are as long */
const GIVES = 0.05, HAUL = 3;
interface Line { a: THREE.Vector3; b: THREE.Vector3; /** which way it hangs or swings when it is slack, and how far (m): slack, tight */ to: THREE.Vector3; slack: number; tight: number; n: number; at: number; beat: number }
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
export interface RigState { /** -1 slack to 1 tight */ chains: number; /** the counterweight comes past: 0 to 1; -1: it does not */ passing: number; /** her hand is on the lever */ held?: boolean }
export class YiuRig {
  readonly group = new THREE.Group(); private readonly links: THREE.InstancedMesh; private readonly lines: Line[] = []; private readonly handle = new THREE.Group();  private readonly weight = new THREE.Group();
  private readonly gone: { dispose(): void }[] = []; private t = 0; private now = 0.3; private shiver = 0; private last = 9; private y = REST; private fell = false; private over = false;
  private readonly p = V(0, 0, 0); private readonly q = V(0, 0, 0); private readonly r = new THREE.Quaternion(); private readonly half = new THREE.Quaternion().setFromAxisAngle(UP, Math.PI / 2); private readonly m = new THREE.Matrix4(); private readonly one = V(1, 1, 1);
  constructor(lever: { x: number; z: number }, /** the way in is on this part of the -z side: no chain there */ gate: readonly [from: number, to: number]) {
    const iron = new THREE.MeshStandardNodeMaterial({ color: 0x4a4744, roughness: 0.5, metalness: 0.75 }); this.gone.push(iron);
    const line = (a: THREE.Vector3, b: THREE.Vector3, to: THREE.Vector3, slack: number, tight: number): void => { const at = this.lines.reduce((s, l) => s + l.n, 0); this.lines.push({ a, b, to, slack, tight, n: Math.ceil(a.distanceTo(b) / LINK), at, beat: this.lines.length * 1.7 }); };
    // four to the head of the lift; and two, one over the other, along each side but the open one
    for (const x of [-1, 1]) for (const z of [-1, 1]) line(V(x * HALF, POST, z * HALF), V(x * 1.2, HEAD, z * 1.6), V(x, 0, z).normalize(), 0.75, 0);
    const down = V(0, -1, 0); for (const y of [POST - 0.06, 0.62]) { line(V(-HALF, y, -HALF), V(-HALF, y, HALF), down, 0.42, 0.05); line(V(-HALF, y, HALF), V(HALF, y, HALF), down, 0.42, 0.05); if (gate[0] > -HALF + 0.5) line(V(-HALF, y, -HALF), V(gate[0], y, -HALF), down, 0.2, 0.03); if (gate[1] < HALF - 0.5) line(V(gate[1], y, -HALF), V(HALF, y, -HALF), down, 0.2, 0.03); }
    const ring = new THREE.TorusGeometry(0.052, 0.014, 5, 10).scale(0.78, 1.75, 1); this.gone.push(ring); const last = this.lines[this.lines.length - 1]!; this.links = new THREE.InstancedMesh(ring, iron, last.at + last.n); this.links.castShadow = true; this.links.frustumCulled = false; this.group.add(this.links);
    // the lever on its stand, and the counterweight on its two cables: the art helper's, each a mesh of its own. They come when they are loaded
    const stand = new THREE.Group(); stand.position.set(lever.x, 0, lever.z); this.handle.position.set(...STAND_AXIS); stand.add(this.handle); this.group.add(stand);
    if (typeof document !== 'undefined') void openLift().then((props) => {
      if (this.over) return; const one = (name: LiftName, ...at: [number, number, number][]): THREE.Object3D => { const g = new Green(); for (const p of at) g.at(p, 0, () => props.put(g, name, { dirt: 0.1 })); const m = props.mesh(g); m.castShadow = m.receiveShadow = true; this.gone.push(m.geometry); return m; };
      stand.add(one('lever-stand', [0, 0, 0])); this.handle.add(one('lever-handle', [-HANDLE_AXIS[0], -HANDLE_AXIS[1], -HANDLE_AXIS[2]]));
      this.weight.add(one('counterweight', [0, -FOOT, 0]), one('weight-cable', ...WEIGHT_EYES.flatMap(([x, y, z]) => [0, 4, 8].map((up): [number, number, number] => [x, y - FOOT + up, z]))));
    }).catch((e: unknown) => { console.warn('the lift stands without its lever:', e); });
    this.weight.position.set(HALF + 1.35, REST, 0); this.group.add(this.weight); this.group.name = 'lift'; this.lay();
  }
  /** a jolt goes through all of them: the brake, or a floor that gets heavy */
  jolt(): void { this.shiver = 1; }
  /** the middle of its grip, `up` m further along it, and which way it runs: both in the world */
  grip(at: THREE.Vector3, along: THREE.Vector3, up = 0): void { const h = this.handle; h.updateWorldMatrix(true, false); along.set(0, 1, 0).transformDirection(h.matrixWorld); at.set(0, GRIP + up, 0).applyMatrix4(h.matrixWorld); }
  private lay(): void {
    const { p, q, r, m, half, one, links, t } = this, slack = clamp((1 - this.now) / 2, 0, 1.1);
    for (const l of this.lines) for (let k = 0; k < l.n; k++) {
      const u = (k + 0.5) / l.n, h = 4 * u * (1 - u), by = (l.tight + (l.slack - l.tight) * slack) * h + (Math.sin(t * 2.1 + l.beat + u * 5) * 0.05 * slack + Math.sin(t * 46 + u * 24 + l.beat) * 0.025 * this.shiver) * h;
      p.lerpVectors(l.a, l.b, u).addScaledVector(l.to, by); q.subVectors(l.b, l.a).normalize().addScaledVector(l.to, ((l.tight + (l.slack - l.tight) * slack) * 4 * (1 - 2 * u)) / l.a.distanceTo(l.b)).normalize(); r.setFromUnitVectors(UP, q); if (k % 2) r.multiply(half); links.setMatrixAt(l.at + k, m.compose(p, r, one));
    }
    links.instanceMatrix.needsUpdate = true;
  }
  /** `lens`: where one looks from. Out over the open side the counterweight would come down right before it and hide the whole fight: from there it is not drawn */
  draw(dt: number, s: RigState, lens?: THREE.Vector3): void {
    if (lens) this.weight.visible = this.group.worldToLocal(this.p.copy(lens)).x < HALF;
    this.t += dt; this.shiver = Math.max(0, this.shiver - dt * 2.2); this.now += (s.chains - this.now) * Math.min(1, dt * 14); this.handle.rotation.z = -this.now * (this.now > 0 ? LEANS.heavy : LEANS.light) + (s.held ? Math.sin((this.t / HAUL) * Math.PI * 2) * GIVES : 0);
    // it creeps down until one sees it, drops past in no time, and is wound up again
    if (s.passing >= 0) { this.fell = true; const k = s.passing; this.y = k < 0.8 ? REST - 2.2 * (k / 0.8) ** 2 : REST - 2.2 - (REST - 3.2) * ((k - 0.8) / 0.2) ** 1.6; } else if (this.fell) { this.y -= dt * 24; if (this.y <= LOW) { this.y = LOW; this.fell = false; } } else this.y = Math.min(REST, this.y + dt * 3.4); this.weight.position.y = this.y;
    // (chains that hang still need not be laid again in every picture)
    if (Math.abs(this.now - this.last) > 0.004 || this.shiver > 0 || (this.now < 0.2 && Math.floor(this.t * 20) !== Math.floor((this.t - dt) * 20))) { this.last = this.now; this.lay(); }
  }
  end(): void { this.over = true; this.group.removeFromParent(); this.links.dispose(); for (const g of this.gone) g.dispose(); }
}
