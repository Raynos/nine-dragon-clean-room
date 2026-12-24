// What two kites that are flown against each other look like (kite-fight.ts): a goldfish and a hawk twice a man's height, each with a tail of paper that is lit from inside, and the lines from the
// hands up to them. Both fly in one plane, which leans out over the cliff: so where the lines cross in the picture they do cross.
import * as THREE from 'three/webgpu';
import { openKiteRoofs } from '../look/catalogue/kite-roofs';
import { Green } from '../look/green/green';
import { FLYERS, KITES, type Kite, type KiteFight, type KiteFightAt } from './kite-fight';

/** m over the feet that the hands are; how far the plane leans out; so much larger than on a bench are the kites; pieces of a tail, and s between two of them */
const HANDS = 1.35, LEANS = .62, LARGE = 2.6, TAIL = 9, LAG = .07;
const HIS = 0xffb52e, THEIRS = [0xff4a2a, 0x35c9d6, 0xe85cff] as const;
export class KiteFightLook {
  readonly group = new THREE.Group(); /** the middle between the two hands */ readonly middle: THREE.Vector3; readonly side: THREE.Vector3; readonly out: THREE.Vector3; private readonly up: THREE.Vector3;
  private readonly kites: THREE.Object3D[] = []; private readonly lines: { line: THREE.Line; at: THREE.BufferAttribute }[]; private readonly tails: { mesh: THREE.InstancedMesh; was: THREE.Vector3[]; paper: THREE.MeshBasicNodeMaterial }[]; private s = 0; private gone = false;
  private readonly p = new THREE.Vector3(); private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly one = new THREE.Vector3(1, 1, 1);
  constructor(private readonly r: KiteFightAt) {
    this.group.name = 'kites against each other'; this.group.visible = false; const a = new THREE.Vector3(r.start.x, r.start.y + HANDS, r.start.z), b = new THREE.Vector3(r.rival.x, r.rival.y + HANDS, r.rival.z);
    this.middle = a.clone().add(b).multiplyScalar(.5); this.side = b.clone().sub(a).setY(0).normalize(); this.out = new THREE.Vector3(Math.sin(r.facing), 0, Math.cos(r.facing)); this.up = new THREE.Vector3(0, Math.cos(LEANS), 0).addScaledVector(this.out, Math.sin(LEANS));
    this.lines = [HIS, 0xf2e9d8].map((color) => { const g = new THREE.BufferGeometry(), at = new THREE.BufferAttribute(new Float32Array(27), 3); g.setAttribute('position', at); const line = new THREE.Line(g, new THREE.LineBasicNodeMaterial({ color })); line.frustumCulled = false; this.group.add(line); return { line, at }; });
    this.tails = [HIS, THEIRS[0]].map((color) => { const paper = new THREE.MeshBasicNodeMaterial({ color, side: THREE.DoubleSide }), mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(.34, .3), paper, TAIL); mesh.frustumCulled = false; this.group.add(mesh); return { mesh, was: Array.from({ length: TAIL }, () => new THREE.Vector3()), paper }; });
  }
  /** the kites themselves, fetched when somebody first takes a line */
  async opens(): Promise<void> {
    if (this.kites.length) return; const set = await openKiteRoofs(); if (this.gone || this.kites.length) return;
    for (const name of ['kite-goldfish', 'kite-hawk'] as const) { const g = new Green(); g.at([0, 0, 0], 0, () => set.put(g, name)); const mesh = set.mesh(g); mesh.scale.setScalar(LARGE); mesh.castShadow = false; this.kites.push(mesh); this.group.add(mesh); }
  }
  /** a place in the plane they fly in */ private to(v: THREE.Vector3, x: number, y: number): THREE.Vector3 { return v.copy(this.middle).addScaledVector(this.side, x).addScaledVector(this.up, y); }
  private puts(i: number, k: Kite, fallen: number, dt: number): void {
    const [x, y] = k.at, p = this.to(this.p, x, y), { line, at } = this.lines[i]!, tail = this.tails[i]!; if (fallen) { p.addScaledVector(this.out, fallen * 7).addScaledVector(this.side, Math.sin(fallen * 5) * 1.4); p.y -= fallen * fallen * 3.4; }
    // the line hangs through a little, less while he pulls; a cut one falls out of the sky by itself
    const h = this.to(new THREE.Vector3(), k.hand, 0), sags = k.running > KITES.runs + .5 ? .15 : .7; line.visible = !fallen; for (let n = 0; n < 9; n++) { const t = n / 8; at.setXYZ(n, h.x + (p.x - h.x) * t, h.y + (p.y - h.y) * t - Math.sin(t * Math.PI) * sags, h.z + (p.z - h.z) * t); } at.needsUpdate = true;
    const turn = Math.atan2(this.out.x, this.out.z) + Math.PI, mesh = this.kites[i]; if (mesh) { mesh.position.copy(p); mesh.rotation.set(-.35 + Math.sin(this.s * 2.3 + i) * .08, turn, -k.lean * .9 + Math.sin(this.s * 3.1 + i * 2) * .1 + fallen * 3, 'YXZ'); }
    if (dt) for (let n = TAIL - 1; n > 0; n--) tail.was[n]!.lerp(tail.was[n - 1]!, Math.min(1, dt / LAG)); tail.was[0]!.copy(p).addScaledVector(this.up, -1.1);
    for (let n = 0; n < TAIL; n++) { const w = tail.was[n]!; this.q.setFromAxisAngle(this.out, this.s * 2 + n * .9); this.m.compose(new THREE.Vector3(w.x + Math.sin(this.s * 4 - n * .8) * .06 * n, w.y - n * .34, w.z), this.q, this.one); tail.mesh.setMatrixAt(n, this.m); } tail.mesh.instanceMatrix.needsUpdate = true;
  }
  draw(dt: number, q: KiteFight | null): void {
    this.group.visible = !!q; if (!q) return; this.s += dt; const down = (who: 'his' | 'rival'): number => (q.falls === who ? Math.max(.001, q.fell) : 0); this.tails[1]!.paper.color.setHex(THEIRS[Math.min(q.falls === 'rival' ? q.cut - 1 : q.cut, FLYERS.length - 1)]!); this.puts(0, q.his, down('his'), dt); this.puts(1, q.rival, down('rival'), dt);
  }
  stop(): void { this.gone = true; this.group.removeFromParent(); for (const { line } of this.lines) { line.geometry.dispose(); (line.material as THREE.Material).dispose(); } for (const { mesh, paper } of this.tails) { mesh.geometry.dispose(); paper.dispose(); mesh.dispose(); } }
}
