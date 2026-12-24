// How Kwok's orders look: the strip of floor glows while it is coming, brighter and brighter, and then flames a metre high, steam or a rush of trays stand on it for a moment.
import * as THREE from 'three/webgpu';
import { hash2 } from '../../core/rng';
import { COLD, ORDERS, TIMES, type Coming, type Order } from './orders';
import { KITCHEN, O } from './where';

const COLOUR: Readonly<Record<Order, number>> = { fire: 0xff5a14, soup: 0xffd9a0, plates: 0xf2c14a }, MANY = 34, { z0, z1: end } = KITCHEN;
export class OrdersView {
  readonly group = new THREE.Group(); private readonly strips: Readonly<Record<Order, { glow: THREE.Mesh; tongues: THREE.InstancedMesh; mat: THREE.MeshBasicNodeMaterial }>>; private t = 0; private readonly m = new THREE.Matrix4();
  constructor(private readonly cold = false) {
    const make = (what: Order): { glow: THREE.Mesh; tongues: THREE.InstancedMesh; mat: THREE.MeshBasicNodeMaterial } => {
      const { from, to } = ORDERS[what], z1 = this.endOf(what), mat = new THREE.MeshBasicNodeMaterial({ color: COLOUR[what], transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }), hot = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(COLOUR[what]).multiplyScalar(what === 'soup' ? .8 : 2.2), transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending });
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(to - from, z1 - z0).rotateX(-Math.PI / 2), mat), tongues = new THREE.InstancedMesh(new THREE.ConeGeometry(.22, 1, 7, 1, true).translate(0, .5, 0), hot, MANY); glow.position.set((from + to) / 2, .03, (z0 + z1) / 2); tongues.frustumCulled = false; this.group.add(glow, tongues); return { glow, tongues, mat };
    };
    this.strips = { fire: make('fire'), soup: make('soup'), plates: make('plates') }; this.group.position.set(O.x, O.y, O.z); this.group.name = 'the orders'; this.draw(0, []);
  }
  private endOf(what: Order): number { return this.cold && what === 'fire' ? COLD : end; }
  draw(dt: number, all: readonly Coming[]): void {
    this.t += dt; for (const what of Object.keys(this.strips) as Order[]) {
      const { glow, tongues, mat } = this.strips[what], c = all.find((q) => q.what === what && q.t >= 0), { from, to } = ORDERS[what], z1 = this.endOf(what), there = !!c && c.t >= TIMES.warns; glow.visible = !!c; tongues.visible = there; if (!c) continue;
      const k = Math.min(1, c.t / TIMES.warns); mat.opacity = there ? .5 : (.1 + .3 * k) * (.75 + .25 * Math.sin(c.t * (8 + 10 * k))); if (!there) continue;
      const up = Math.sin(Math.PI * Math.min(1, (c.t - TIMES.warns) / TIMES.burns)); for (let i = 0; i < MANY; i++) { const high = (what === 'plates' ? .5 : 1.15) * up * (.6 + .4 * Math.sin(this.t * 19 + i * 2.1)); this.m.makeScale(1, Math.max(.01, high), 1).setPosition(from + .2 + (to - from - .4) * hash2(i, 3), .02, z0 + .4 + (z1 - z0 - .8) * hash2(i, 11)); tongues.setMatrixAt(i, this.m); } tongues.instanceMatrix.needsUpdate = true;
    }
  }
  end(): void { this.group.removeFromParent(); for (const { glow, tongues, mat } of Object.values(this.strips)) { glow.geometry.dispose(); mat.dispose(); tongues.geometry.dispose(); (tongues.material as THREE.Material).dispose(); tongues.dispose(); } }
}
