// The strong men of a camp in bodies of their own (foes/bosses/elites.ts), with the one thing each of them loses or opens: the plate on the Collector's
// arm, which falls off at its third crack, and the Marshal's shield, which stands aside while he is open. Who stands where is the camps' business.
import * as THREE from 'three/webgpu';
import { COLLECTOR, collectorPlate, MARSHAL, marshalShield } from '../../foes/bosses/elites';
import type { Collector, Marshal } from '../../foes/elites';
import type { Foe } from '../../foes/foe';
import type { VariantId } from '../../foes/variants';
import type { GangRole } from '../../hero/gang';
import { FoeBody } from '../../yard/bodies';
import { partsOf, type Parts } from '../../yard/parts';
import type { Part, Zone } from '../open';

/** s that the plate lies there; how fast it falls (m/s2); so far aside goes the shield (rad, m), and so fast (1/s) */
const LIES = 9, FALLS = 9.8, ASIDE = { turn: 1.15, out: 0.22, back: 0.1 } as const, SWING = 9;
interface View { readonly body: FoeBody; draw(foe: Foe, dt: number): void; /** a new man in the same body */ fresh(): void; end(): void }

/** the plate as it is at this moment, stiff, a thing of its own */
function fallen(plate: THREE.SkinnedMesh): THREE.Mesh {
  const g = plate.geometry.clone(), at = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3(); plate.updateWorldMatrix(true, false);
  for (let i = 0; i < at.count; i++) { v.fromBufferAttribute(at, i); plate.applyBoneTransform(i, v); v.applyMatrix4(plate.matrixWorld); at.setXYZ(i, v.x, v.y, v.z); }
  for (const n of ['skinIndex', 'skinWeight']) g.deleteAttribute(n); g.computeBoundingBox(); const mid = g.boundingBox!.getCenter(new THREE.Vector3()); g.translate(-mid.x, -mid.y, -mid.z); g.computeVertexNormals(); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, plate.material); m.position.copy(mid); m.castShadow = true; m.name = 'plate on the floor'; return m;
}
function collector(o: Zone, body: FoeBody): View {
  const plate = collectorPlate(body.body); let lies: { mesh: THREE.Mesh; t: number; v: number; floor: number } | null = null;
  const gone = (): void => { if (!lies) return; lies.mesh.removeFromParent(); lies.mesh.geometry.dispose(); lies = null; };
  return {
    body,
    draw(foe, dt) {
      const has = (foe.mind as Collector).plated; if (plate.visible && !has) { const mesh = fallen(plate); o.game.scene.add(mesh); lies = { mesh, t: 0, v: 1.2, floor: foe.pos.y + 0.09 }; o.game.sound('hit_metal', foe.pos); } plate.visible = has;
      if (!lies) return; const { mesh } = lies; if ((lies.t += dt) > LIES) { gone(); return; } if (mesh.position.y <= lies.floor) return;
      lies.v -= FALLS * dt; mesh.position.y = Math.max(lies.floor, mesh.position.y + lies.v * dt); mesh.rotation.x += dt * 5; mesh.rotation.z += dt * 2.5; if (mesh.position.y <= lies.floor) { mesh.rotation.set(Math.PI / 2, 0, mesh.rotation.z); o.game.sound('block_fall', mesh.position); }
    },
    fresh: gone, end: gone,
  };
}
function marshal(_: Zone, body: FoeBody): View {
  const { shield, follow } = marshalShield(body.body), up = new THREE.Vector3(0, 1, 0), turn = new THREE.Quaternion(); let aside = 0;
  return {
    body,
    draw(foe, dt) {
      follow(); aside += (((foe.mind as Marshal).open > 0 ? 1 : 0) - aside) * Math.min(1, dt * SWING); if (aside < 0.01) return;
      shield.quaternion.premultiply(turn.setFromAxisAngle(up, ASIDE.turn * aside)); shield.position.x += ASIDE.out * aside; shield.position.z -= ASIDE.back * aside;
    },
    fresh() { aside = 0; }, end() { /* nothing lies about */ },
  };
}
const LOOKS: Partial<Record<VariantId, { role: GangRole; view(o: Zone, body: FoeBody): View }>> = { toll_collector: { role: COLLECTOR, view: collector }, stair_marshal: { role: MARSHAL, view: marshal } };

class Strong {
  /** heads made elsewhere beforehand: in the middle of a picture one takes a third of a second */
  private readonly parts = new Map<VariantId, Parts>(); private readonly free = new Map<VariantId, View[]>(); private readonly worn = new Map<Foe, View>(); private over = false;
  constructor(private readonly o: Zone, who: readonly VariantId[]) {
    for (const id of who) void partsOf(LOOKS[id]!.role, 'npc').then((p) => { if (p) this.parts.set(id, p); }).catch((e: unknown) => { console.warn(`no head for ${id}:`, e); });
  }
  private wears(foe: Foe, id: VariantId): void {
    const { o } = this, look = LOOKS[id]!, had = this.free.get(id)?.pop(); let v = had;
    if (v) { v.body.takes(foe); v.fresh(); } else { v = look.view(o, new FoeBody(foe, 'npc', { ...look.role, holds: true }, this.parts.get(id))); o.game.light.edge?.on(v.body.body.group); }
    const view = v; this.worn.set(foe, view); o.game.wears(foe, { group: view.body.body.group, draw: (dt, him) => { view.body.draw(dt, him, ''); view.draw(foe, dt); } });
  }
  tick(): void {
    if (this.over) return; const { fight } = this.o;
    for (const f of fight.foes) if (f.variant && LOOKS[f.variant] && !this.worn.has(f)) this.wears(f, f.variant);
    for (const [f, v] of this.worn) if (!fight.foes.includes(f)) { this.worn.delete(f); const id = f.variant!; this.free.set(id, [...(this.free.get(id) ?? []), v]); }
  }
  end(): void { this.over = true; for (const v of [...this.worn.values(), ...[...this.free.values()].flat()]) v.end(); }
}

export default {
  id: 'strong',
  begin(o) {
    const who = [...new Set(o.ground.camps.flatMap((c) => c.bands.flat()).flatMap((f) => (f.variant && LOOKS[f.variant] ? [f.variant] : [])))]; if (!who.length) return;
    const s = new Strong(o, who); return { tick: () => { s.tick(); }, end: () => { s.end(); } };
  },
} satisfies Part;
