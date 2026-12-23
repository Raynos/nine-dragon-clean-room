// What a lift for bowls looks like (hoist.ts): an arm over the drop with its wheel, the rope down to his hands, and the tray with what is on it now. Three draws
// and a line that is laid anew each picture.
import * as THREE from 'three/webgpu';
import { lantern } from '../look/parts/parts';
import { turned, plain, PLANK } from '../look/things/make';
import { Props } from '../zone/stories/props';
import type { Hoist, HoistAt, Load } from './hoist';

const RIM = plain([0.62, 0.6, 0.52], { wet: 0.5 }), IRON = plain([0.05, 0.035, 0.03], { grime: 0.5, wet: 0.4 }), IN: Readonly<Record<Load, readonly [number, number, number]>> = { soup: [0.5, 0.17, 0.05], rice: [0.82, 0.78, 0.68], buns: [0.86, 0.72, 0.5] };
/** his hands: m before him, and how high */
const HANDS = { far: 0.35, high: 1.35 } as const, R = 0.4, /** a tray and its bowls are drawn so much larger: from 6 m they are read at a glance */ LARGE = 1.6;

export class HoistLook {
  private readonly tray: THREE.Group; private readonly loads: Readonly<Record<Load, THREE.Group>>; private readonly wheel: THREE.Group; private readonly rope: THREE.Line; private readonly at: THREE.BufferAttribute; private tips = 0;
  constructor(private readonly r: HoistAt, private readonly props: Props) {
    const { tray, pulley, facing } = r, turn = facing;
    this.tray = props.add((s) => {
      turned(s, [0, 0, 0], [[0, 0], [R, 0], [R + 0.03, 0.05], [R, 0.05], [R - 0.02, 0.02], [0, 0.02]], PLANK, 20);
      for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; s.tube([[Math.sin(a) * R, 0.04, Math.cos(a) * R], [0, 0.62, 0]], 0.008, IRON, 4); }
      /* (its own small light, or nobody finds it before a dark wall) */ s.at([0, 0.5, 0], 0, () => { lantern(s, { size: 0.13, colour: [1, 0.62, 0.3] }); });
    }, tray, turn);
    const bowls = (load: Load) => props.add((s) => {
      for (const [x, z] of load === 'buns' ? [[0, 0]] as const : [[-0.13, 0.03], [0.13, -0.03]] as const) {
        if (load === 'buns') { turned(s, [x, 0.02, z], [[0, 0], [0.2, 0], [0.2, 0.07], [0.19, 0.07], [0.19, 0.03], [0, 0.03]], plain([0.5, 0.33, 0.15], { grime: 0.3 }), 16); for (let i = 0; i < 5; i++) { const a = i * 1.257; turned(s, [x + (i ? Math.sin(a) * 0.1 : 0), 0.05, z + (i ? Math.cos(a) * 0.1 : 0)], [[0, 0], [0.055, 0.005], [0.06, 0.03], [0.035, 0.06], [0, 0.066]], plain(IN.buns), 9); } }
        else { turned(s, [x, 0.02, z], [[0, 0], [0.05, 0], [0.1, 0.075], [0.094, 0.075], [0.05, 0.012], [0, 0.012]], RIM, 14); turned(s, [x, 0.078, z], load === 'soup' ? [[0.09, 0], [0, 0.002]] : [[0.092, 0], [0.06, 0.04], [0, 0.055]], plain(IN[load], { wet: load === 'soup' ? 0.9 : 0.1 }), 14); }
      }
    }, tray, turn);
    this.loads = { soup: bowls('soup'), rice: bowls('rice'), buns: bowls('buns') };
    this.wheel = props.add((s) => { s.at([0, 0, 0], 0, () => { for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, b = ((i + 1) / 10) * Math.PI * 2; s.tube([[0, Math.sin(a) * 0.14, Math.cos(a) * 0.14], [0, Math.sin(b) * 0.14, Math.cos(b) * 0.14]], 0.018, IRON, 5); } s.tube([[0, -0.13, 0], [0, 0.13, 0]], 0.01, IRON, 4); s.tube([[0, 0, -0.13], [0, 0, 0.13]], 0.01, IRON, 4); }); }, { ...tray, y: tray.y + pulley + 0.62 }, turn);
    const { far, from } = r.post, top = pulley + 0.95, arm = props.add((s) => { s.tube([[0, from, far], [0, top, far]], 0.05, IRON, 8, true); s.tube([[0, top, far + 0.1], [0, top, -0.12]], 0.04, IRON, 8, true); s.tube([[0, top - far * 0.8, far], [0, top, far * 0.2]], 0.022, IRON, 6); s.tube([[0, top, 0], [0, pulley + 0.62, 0]], 0.016, IRON, 5); /* the height at which it is taken: a white band on the post, and a lamp over it */ if (r.window > from) s.tube([[0, r.window - 0.25, far], [0, r.window + 0.25, far]], 0.062, plain([0.8, 0.77, 0.68], { grime: 0.2 }), 8, true); s.at([0, top - 0.5, far * 0.55], 0, () => { lantern(s, { size: 0.16, colour: [1, 0.62, 0.3] }); }); }, tray, turn);
    for (const g of [this.tray, this.wheel, arm]) g.visible = true; for (const g of [this.tray, ...Object.values(this.loads)]) g.scale.setScalar(LARGE);
    const g = new THREE.BufferGeometry(); this.at = new THREE.BufferAttribute(new Float32Array(9), 3); g.setAttribute('position', this.at); this.rope = new THREE.Line(g, new THREE.LineBasicNodeMaterial({ color: 0x8a7a5c })); this.rope.frustumCulled = false; this.rope.name = 'rope of the bowl lift'; props.group.add(this.rope); this.draw(0, null);
  }
  /** once a picture; null: nobody pulls, the tray stands below and is empty */
  draw(dt: number, q: Hoist | null): void {
    const { start, tray, pulley, facing } = this.r, high = q?.high ?? 0, y = tray.y + high, top = tray.y + pulley + 0.62, sx = Math.sin(facing), cz = Math.cos(facing); this.tips = q?.does === 'tipped' ? Math.min(1, this.tips + dt * 4) : Math.max(0, this.tips - dt * 6);
    this.tray.position.set(tray.x, y, tray.z); this.tray.rotation.z = this.tips * 1.9; this.wheel.rotation.x = -high / 0.14;
    for (const [load, g] of Object.entries(this.loads)) { g.visible = !!q && q.load === load && (q.does === 'hangs' || q.does === 'taken'); g.position.copy(this.tray.position); }
    const pull = q && q.speed > 0.1 ? Math.sin(high * 4.2) * 0.22 : 0; this.at.setXYZ(0, tray.x, y + 0.62 * LARGE, tray.z); this.at.setXYZ(1, tray.x, top + 0.14, tray.z); this.at.setXYZ(2, start.x + sx * (q ? HANDS.far : 0.7), start.y + (q ? HANDS.high + pull : 0.75), start.z + cz * (q ? HANDS.far : 0.7)); this.at.needsUpdate = true;
  }
  stop(): void { this.rope.geometry.dispose(); (this.rope.material as THREE.Material).dispose(); this.props.stop(); }
}
