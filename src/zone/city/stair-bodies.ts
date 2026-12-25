// What one sees of the lamps over the main tower's landings (stair-lamps.ts): one draw for all of them. Whole near by, 44 triangles from FINE on, nothing past LESS.
// (The painter `painters/landing-lamps.ts` takes over from this file once it's in: then this one goes, and the three places in open.ts that make, draw and end it)
import * as THREE from 'three/webgpu';
import { OneMesh } from '../../draw/one-mesh';
import { whole } from '../../look/far/cells';
import { landingLamp, type LandingLamp } from '../../look/near/landing-lamp';
import { Shape } from '../../look/parts/shape';
import { plain } from '../../look/things/make';

/** m, in and out again */ const FORMS = { desk: { fine: [18, 21], less: [150, 160] }, phone: { fine: [9, 11], less: [70, 76] } } as const;
type Form = 0 | 1 | 2;
export const formAt = (is: Form, d: number, { fine, less }: { fine: readonly [number, number]; less: readonly [number, number] }): Form => (d < fine[is === 2 ? 1 : 0] ? 2 : d < less[is ? 1 : 0] ? 1 : 0);
export class StairBodies {
  private readonly all: { lamp: LandingLamp; is: Form }[]; private readonly one: OneMesh; private readonly o: (typeof FORMS)[keyof typeof FORMS];
  constructor(private readonly scene: THREE.Scene, skin: THREE.Material, lamps: readonly LandingLamp[], phone: boolean) {
    this.all = lamps.map((lamp) => ({ lamp, is: 0 })); this.o = phone ? FORMS.phone : FORMS.desk; this.one = new OneMesh(skin, { vertices: 60_000, indices: 90_000, name: 'landing lamps' }); scene.add(this.one.mesh);
    // (one speck that is always there: its buffers are made while the cover still lies over the picture)
    const s = new Shape(); s.box([0, -9, 0], [.01, -8.99, .01], plain([0, 0, 0])); this.one.put('speck', whole(s.build()));
  }
  /** once a picture: at most two change their form in one, the nearest first */
  draw(eye: THREE.Vector3): void {
    const due: { l: { lamp: LandingLamp; is: Form }; d: number; to: 1 | 2 }[] = [];
    for (const l of this.all) { const [x, y, z] = l.lamp.at, d = Math.hypot(x - eye.x, y - eye.y, z - eye.z), to = formAt(l.is, d, this.o); if (to === l.is) continue; if (to) due.push({ l, d, to }); else { this.one.drop(l.lamp.id); l.is = 0; } }
    due.sort((a, b) => a.d - b.d); for (const { l, to } of due.slice(0, 2)) { const s = new Shape(); s.at(l.lamp.foot, l.lamp.turn, () => { landingLamp(s, to === 1); }); if (this.one.put(l.lamp.id, whole(s.build()))) l.is = to; }
  }
  end(): void { this.scene.remove(this.one.mesh); this.one.dispose(); }
}
