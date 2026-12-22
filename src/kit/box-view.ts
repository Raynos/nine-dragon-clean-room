// The room of the box as it is drawn (bouts/box.ts): the gate, the lift, the rifle's lamp and its round of light, and hers in
// front of it. The box's own ring and thread are src/hack/view.ts. Cost: six draws, one spot light without a shadow.
import * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';
import { BoxView } from '../hack/view';
import type { BoxRoom } from './bouts/box';
import { Sounds } from './sounds';

const box = (hx: number, hy: number, hz: number, color: number, rough = 0.6, metal = 0.5): THREE.Mesh => { const m = new THREE.Mesh(new THREE.BoxGeometry(hx * 2, hy * 2, hz * 2), new THREE.MeshStandardNodeMaterial({ color, roughness: rough, metalness: metal })); m.castShadow = m.receiveShadow = true; return m; };
export class BoxRoomView {
  private readonly gate: THREE.Mesh; private readonly lift = new THREE.Group(); private readonly doors: THREE.Mesh[]; private readonly beam: THREE.Mesh; private readonly round: THREE.Mesh; private readonly hers: THREE.Mesh; private readonly lamp = new THREE.SpotLight(0xfff0c8, 260, 34, 0.16, 0.5, 1.6);
  private readonly box: BoxView; private hot = new THREE.Color(); private open = false; private going = false; private t = 0;
  constructor(private readonly g: BoxRoom, scene: THREE.Scene) {
    const { gate, ride } = g, b = gate.box;
    this.gate = box(b.hx, b.hy, b.hz, 0x59636a, 0.45, 0.8);
    for (let i = -2; i <= 2; i++) { const bar = box(0.05, b.hy, b.hz + 0.05, 0xc7a23a); bar.position.x = i * 0.5; this.gate.add(bar); }
    const car = ride.spec.car, floor = box(car.hx, 0.1, car.hz, 0x7a6a3c); floor.position.y = -0.1; this.lift.add(floor);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { const post = box(0.05, 1.2, 0.05, 0xc7a23a); post.position.set(x * (car.hx - 0.05), 1.2, z * (car.hz - 0.05)); this.lift.add(post); }
    this.doors = ride.spec.stops.map((s) => { const q = s.gates![0], m = box(q.hx, q.hy, 0.03, 0xc7a23a); m.position.set(q.x, q.y, q.z); return m; });
    const light = new THREE.MeshBasicNodeMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.1, depthWrite: false });
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, g.sweep.plan.r, 1, 24, 1, true).translate(0, -0.5, 0).rotateX(-Math.PI / 2), light);
    this.round = new THREE.Mesh(new THREE.RingGeometry(g.sweep.plan.r - 0.08, g.sweep.plan.r, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicNodeMaterial({ color: 0xffe9b0 }));
    this.hers = box(0.3, 0.06, 0.3, 0x2fb3a2);
    scene.add(this.gate, this.lift, ...this.doors, this.beam, this.round, this.hers, this.lamp, this.lamp.target);
    this.box = new BoxView(g.box, scene, (id, o) => Sounds.now?.play(id, o));
  }
  draw(dt: number, feet: Vec, eye: THREE.Camera): void {
    const { gate, ride, sweep } = this.g, h = this.g.s.hero; this.t += dt;
    this.gate.position.set(gate.box.x, gate.box.y + gate.far * 2.7, gate.box.z);
    if (gate.open !== this.open) { this.open = gate.open; Sounds.now?.play('door', { volume: 1.2, pitch: 0.6, pos: gate.box }); }
    const going = ride.at === null; if (going && !this.going) Sounds.now?.play('lift', { volume: 1, pos: ride.cars[0].pose }); this.going = going;
    const at = ride.cars[0].pose; this.lift.position.set(at.x, at.y, at.z);
    this.doors.forEach((d, i) => { d.visible = !ride.gateOpen[i]; });
    // the lamp: it stops at hers while one hangs there
    const from = sweep.plan.from(), s = sweep.spot(), on = sweep.on, to = { x: s.x, y: s.y + 0.03, z: s.z };
    this.beam.visible = this.round.visible = this.lamp.visible = on;
    this.beam.position.set(from.x, from.y, from.z); this.beam.lookAt(to.x, to.y, to.z); this.beam.scale.set(1, 1, Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z));
    this.round.position.set(to.x, to.y, to.z); (this.round.material as THREE.MeshBasicNodeMaterial).color.copy(this.hot.setRGB(1.2, 1.05 - 0.9 * sweep.hot, 0.7 - 0.65 * sweep.hot));
    this.lamp.position.set(from.x, from.y, from.z); this.lamp.target.position.set(to.x, to.y, to.z);
    this.hers.visible = sweep.blocked > 0; const l = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
    this.hers.position.set(from.x + (to.x - from.x) / l * 0.9, from.y + (to.y - from.y) / l * 0.9 + Math.sin(this.t * 9) * 0.03, from.z + (to.z - from.z) / l * 0.9); this.hers.rotation.y = this.t * 3;
    const c = Math.cos(h.facing), n = Math.sin(h.facing);
    this.box.draw(dt, { x: feet.x + n * 0.45 - c * 0.2, y: feet.y + 1.25, z: feet.z + c * 0.45 + n * 0.2 }, eye);
  }
}
