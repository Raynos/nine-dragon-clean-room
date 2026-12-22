// How it shows that the air is no good (src/kit/air.ts): it lies in the pit as a thin yellow sheet, everybody down there has
// a mask on, and when his ten seconds are up the edges of the picture close. Cost: three draws, and one still DOM layer.
import { DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, PlaneGeometry, Quaternion, SphereGeometry, Vector3, type Scene } from 'three/webgpu';
import type { Air } from './air';
import type { Scene as Bout } from './bout';
import { Sounds } from './sounds';

const UP = new Vector3(0, 1, 0), at = new Vector3(), q = new Quaternion(), one = new Vector3(1, 1, 1), m = new Matrix4();
export class AirView {
  private readonly group = new Group(); private readonly masks: InstancedMesh; private readonly edges: HTMLElement;
  private beat = 0; private thrown: { at: Vector3; t: number } | null = null; private readonly off: Mesh;
  constructor(private readonly game: { air: Air | null }, private readonly s: Bout, scene: Scene) {
    const cover = new MeshStandardNodeMaterial({ color: 0x14161a, roughness: 0.55 });
    this.masks = new InstancedMesh(new SphereGeometry(0.085, 12, 9).scale(1, 1.05, 0.95), cover, 16); this.masks.count = 0; this.masks.frustumCulled = false;
    this.off = new Mesh(this.masks.geometry, cover); this.off.visible = false;
    this.edges = document.createElement('div');
    this.edges.style.cssText = 'position:fixed;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at 50% 52%,transparent 18%,rgba(3,4,6,.72) 52%,#020304 82%)';
    document.body.append(this.edges);
    this.group.add(this.masks, this.off); scene.add(this.group);
    if (!game.air) return;
    // two sheets of it, at the height of a man's face and at his belt
    for (const [y, o] of [[1.75, 0.16], [0.9, 0.12]] as const) {
      const sheet = new Mesh(new PlaneGeometry(16, 14).rotateX(-Math.PI / 2), new MeshBasicNodeMaterial({ color: 0xa8963a, transparent: true, opacity: o, depthWrite: false, side: DoubleSide }));
      sheet.position.set(0, y, 8); this.group.add(sheet);
    }
    game.air.onEvent((e) => {
      const play = Sounds.now, pos = { ...s.hero.pos };
      if (e.type === 'took') { this.thrown = { at: new Vector3(e.foe.pos.x, e.foe.pos.y + 1.55, e.foe.pos.z), t: 0 }; play?.play('umbrella_close', { volume: 0.7, pitch: 1.5, pos }); }
      if (e.type === 'gasps') { play?.play('dodge', { volume: 0.8, pitch: 0.55, pos }); }
      if (e.type === 'empty') play?.play('table_tap', { volume: 0.6, pitch: 0.7, pos });
    });
  }
  draw(dt: number): void {
    const air = this.game.air;
    if (!air) return;
    let n = 0;
    for (const f of this.s.fight.foes as (typeof this.s.fight.foes[number] & { masked?: boolean })[]) {
      if (!f.masked || !f.alive || n >= 16) continue;
      const h = f.kind.height * 0.905;
      q.setFromAxisAngle(UP, f.facing); at.set(f.pos.x + Math.sin(f.facing) * 0.085, f.pos.y + (f.st === 'down' ? 0.25 : h), f.pos.z + Math.cos(f.facing) * 0.085);
      this.masks.setMatrixAt(n++, m.compose(at, q, one));
    }
    // (his own, when he has one)
    if (air.mask > 0) { const h = this.s.hero, r = h.facing; q.setFromAxisAngle(UP, r); at.set(h.pos.x + Math.sin(r) * 0.1, h.pos.y + 1.55, h.pos.z + Math.cos(r) * 0.1); this.masks.setMatrixAt(n++, m.compose(at, q, one)); }
    this.masks.count = n; this.masks.instanceMatrix.needsUpdate = true;
    // the edges come in with the blood in his ears
    this.beat += dt * (1 + air.want * 1.1);
    const hit = this.beat % 1 < dt * 2.2, dark = Math.max(air.dark, 0.32 * Math.max(0, air.want - 0.7) / 0.3);
    if (hit && air.want > 0.45) Sounds.now?.play('land_heavy', { volume: 0.12 + 0.4 * air.want, pitch: 0.45 });
    this.edges.style.opacity = String(Math.min(1, dark * (0.92 + 0.08 * Math.cos(this.beat * Math.PI * 2))));
  }
}
