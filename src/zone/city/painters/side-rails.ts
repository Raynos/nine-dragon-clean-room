// Draws the pieces of railing that close a gap beside a way (../side-rails.ts): a hand rail, two thin bars and posts on plates, in the districts' own iron and light. Those that stand close together are one draw, and
// nothing is drawn from farther off than FAR. What is solid there comes with the district.
import * as THREE from 'three/webgpu';
import { rail } from '../../../look/parts/parts';
import { Shape, type Paint } from '../../../look/parts/shape';
import { whole } from '../../../look/far/cells';
import { paints, type Painter, type Site } from '../painted';
import { HIGH, NOBODYS, seenOf, sideRails, type SideRail } from '../side-rails';

/** m from the lens */ const FAR = 90, /** m: such as these are one draw */ CLOSE = 70;
const PAINTS: Readonly<Record<'iron' | 'red' | 'green', Paint>> = { iron: { scan: 'metal-flaking', tint: [.55, .52, .5], wet: .6, grime: .7 }, /* (these two on the pale scan, as the city's own rails are: on the dark one they came out black) */ red: { scan: 'concrete-plain', tint: [1.72, .25, .205], wet: .45, grime: .25 }, green: { scan: 'concrete-plain', tint: [.3, .5, .48], wet: .45, grime: .25 } };
export function drawn(all: readonly SideRail[]): Shape { const s = new Shape(); for (const r of all) for (const line of seenOf(r)) rail(s, line, { high: HIGH - .02, every: 1.3, paint: PAINTS[r.paint ?? 'iron'] }); return s; }
/** those that stand close together: one draw each. The city's own (the whole ring in the tower) never go in with a district's, or its one draw became two */
export function together(all: readonly SideRail[]): SideRail[][] { const out: SideRail[][] = []; for (const r of all) { const [x, y, z] = r.line[0]!, by = out.find((l) => { const q = l[0]!.line[0]!; return (l[0]!.of === NOBODYS) === (r.of === NOBODYS) && Math.hypot(q[0] - x, q[1] - y, q[2] - z) < CLOSE; }); if (by) by.push(r); else out.push([r]); } return out; }

class SideRails implements Painter {
  private readonly all: { mesh: THREE.Mesh; at: THREE.Vector3; round: number }[];
  constructor(site: Site, list: readonly SideRail[]) {
    this.all = together(list).map((some) => { const g = whole(drawn(some).build()); g.computeBoundingSphere(); const { center, radius } = g.boundingSphere!, mesh = new THREE.Mesh(g, site.skin); mesh.name = `railing beside a way: ${some[0]!.of}`; mesh.receiveShadow = true; mesh.visible = false; mesh.matrixAutoUpdate = false; site.scene.add(mesh); return { mesh, at: center.clone(), round: radius }; });
  }
  stands(): void { /* it signs for none of the city's parts */ }
  near(): void { /* the same near and far */ }
  draw(eye: THREE.Vector3): void { for (const { mesh, at, round } of this.all) mesh.visible = at.distanceTo(eye) < FAR + round; }
  end(): void { for (const { mesh } of this.all) { mesh.removeFromParent(); mesh.geometry.dispose(); } }
}
export default paints({ kinds: [], over: true, opens: async (site) => new SideRails(site, await sideRails()) });
