// The house goes on while two settle something in the long gallery: maids and footmen cross it with trays (src/foes/bosses/yeung.ts says when and where). Here they get
// their bodies, cut for the ballroom's evening (evening.ts), a white jacket, and a tray on their left hand with two cups on it.
import * as THREE from 'three/webgpu';
import type { Bend } from '../../crowd/poses';
import { FloorShade } from '../../crowd/floor-shade';
import { inCity } from '../../crowd/sky';
import { CrowdView, type Live } from '../../crowd/view';
import { nightDye } from '../../crowd/wardrobe';
import { hash2 } from '../../core/rng';
import type { Tray } from '../../foes/bosses/yeung';
import { YEUNG } from '../../foes/bosses/yeung';
import type { Doll } from '../../town/jobs';
import { evening } from './evening';
import { DOORS } from './gallery';

/** a man, a woman and a man, one for each door; the rest of the seven are cut for the far figures */
const WHO = [0, 1, 2, 3, 4, 5, 6] as const, WHITE = [.62, .56, .45] as const, BLACK = [.007, .006, .006] as const;
const p = new THREE.Vector3(), bend = new THREE.Vector3(), HAND = { left: .24, up: 1.2, ahead: .22 } as const;
/** the tray lies on the left hand, and the right one keeps to his side */
const carries: Bend = (d: Doll) => { d.reach('armL', 'foreL', 'handL', p.set(HAND.left, HAND.up, HAND.ahead), bend.set(.5, -1, -.2)); };
function trayOf(): THREE.Group {
  const g = new THREE.Group(), gold = new THREE.MeshStandardNodeMaterial({ color: 0xb08434, roughness: .3, metalness: .85 }), china = new THREE.MeshStandardNodeMaterial({ color: 0xeeece4, roughness: .25, side: THREE.DoubleSide }), v = (l: readonly (readonly [number, number])[]) => l.map(([x, y]) => new THREE.Vector2(x, y));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(v([[0, 0], [.17, .004], [.185, .02], [.17, .012], [0, .008]]), 22), gold));
  for (const [x, z] of [[-.07, .04], [.07, .03]] as const) g.add(new THREE.Mesh(new THREE.LatheGeometry(v([[0, .012], [.022, .012], [.03, .03], [.041, .07], [.038, .07], [.026, .03], [0, .02]]), 14).translate(x, 0, z), china));
  const pot = new THREE.LatheGeometry(v([[0, .012], [.04, .012], [.062, .05], [.055, .1], [.025, .125], [.012, .14], [0, .145]]), 16).translate(0, 0, -.075); g.add(new THREE.Mesh(pot, china)); g.traverse((o) => { o.castShadow = o.receiveShadow = true; }); return g;
}
/** those of the house, there as long as the fight is */
export class House {
  private readonly view: CrowdView; private readonly trays: THREE.Group[]; private readonly all: Live[]; private t = 0; private ready = false; private over = false;
  constructor(private readonly scene: THREE.Scene, private readonly camera: THREE.Camera) {
    const cut = evening(); this.view = inCity(() => new CrowdView(scene, camera, { bodies: DOORS.length, roster: WHO.map((i) => cut[i]!), most: 4, dye: nightDye, night: true, shade: new FloorShade() })); void inCity(() => this.view.make()).then(() => { this.ready = true; if (this.over) this.view.stop(); });
    this.trays = DOORS.map(() => { const g = trayOf(); g.visible = false; scene.add(g); return g; });
    this.all = DOORS.map((_, i): Live => ({ who: { id: `gallery-${i}`, role: 'watcher', voice: i === 1 ? 'shop' : 'porter', seed: 9001 + i * 53, pace: YEUNG.staff.pace, stops: [], walks: [] }, body: cut[WHO[i]!]!.key, pos: { x: 0, y: -99, z: 0 }, vel: { x: 0, y: 0, z: 0 }, facing: 0, doing: 'stand', look: null, far: 0, idle: false, act: null, job: null, pose: carries, holds: [], own: [.5, .5, .46], wears: { coat: [...WHITE], trim: [...BLACK], legs: [...BLACK] } }));
  }
  draw(dt: number, now: readonly Tray[]): void {
    this.t += dt; const here: Live[] = []; for (const g of this.trays) g.visible = false;
    for (const q of now) {
      const a = this.all[q.door % this.all.length]!, s = Math.sin(q.facing), c = Math.cos(q.facing), pace = q.waits || q.opens > 0 ? 0 : YEUNG.staff.pace; Object.assign(a.pos, q.at); Object.assign(a.vel, { x: s * pace, y: 0, z: c * pace }); (a as { facing: number }).facing = q.facing; here.push(a);
      // (whoever was walked into has saved the tray, and it leans)
      const g = this.trays[q.door % this.trays.length]!, tips = q.knocked ? .28 : 0; g.visible = this.ready; g.position.set(q.at.x + c * HAND.left + s * HAND.ahead, q.at.y + HAND.up + .06 + (pace ? Math.sin(this.t * 8 + hash2(q.door, 3) * 6) * .006 : 0), q.at.z - s * HAND.left + c * HAND.ahead); g.rotation.set(0, q.facing, tips);
    }
    if (this.ready) this.view.draw(dt, this.t, this.camera.position, here, null);
  }
  end(): void { this.over = true; for (const g of this.trays) { this.scene.remove(g); g.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); } if (this.ready) this.view.stop(); }
}
export const house = (scene: THREE.Scene, camera: THREE.Camera): House => new House(scene, camera);
