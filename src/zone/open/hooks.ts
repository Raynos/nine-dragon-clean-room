// The irons on the edges of the big city, for his line: the rule's and the districts' own (src/zone/hooks.ts), all in one draw. A district may have put
// something of its own where he would land; that is felt in the game, when he comes near, and such an iron does not hold.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import now from '../../../pages/city/now.json';
import { AnchorIndex, type Anchor } from '../../core/hook';
import { allHooks, hangs, type OwnHooks, type Row } from '../hooks';
import type { Part } from '../open';

const baked = import.meta.glob<readonly Row[]>('../city/hooks/*.json', { import: 'default' }) as Readonly<Record<string, (() => Promise<readonly Row[]>) | undefined>>, own = import.meta.glob<OwnHooks>('../../districts/*/hooks.ts');
/** a bent bar with a ring at its end, and a red rag under it, so that one sees from below where the line holds. The ring is at 0, the wall towards +z */
function iron(part: 'edge' | 'hung' | 'chain'): THREE.BufferGeometry {
  const paint = (g: THREE.BufferGeometry, c: number): THREE.BufferGeometry => { const { r, g: v, b } = new THREE.Color(c), n = g.attributes.position!.count, out = new Float32Array(n * 3); for (let i = 0; i < n; i++) out.set([r, v, b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(out, 3)); return g.index ? g.toNonIndexed() : g; };
  if (part === 'chain') return paint(new THREE.CylinderGeometry(0.022, 0.022, 1, 5).translate(0, 0.5, 0), 0x4a4844);
  if (part === 'hung') { const ring = new THREE.TorusGeometry(0.17, 0.028, 5, 12).translate(0, -0.15, 0), rag = new THREE.PlaneGeometry(0.22, 0.6, 1, 3).translate(0, -0.62, 0), back = rag.clone().rotateY(Math.PI); return mergeGeometries([paint(ring, 0x6b6660), paint(rag, 0x86180f), paint(back, 0x86180f)])!; }
  const bar = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, -1.3, 0.4], [0, -0.55, 0.38], [0, -0.05, 0.12], [0, 0, -0.1]].map(([x, y, z]) => new THREE.Vector3(x, y, z))), 8, 0.036, 5), ring = new THREE.TorusGeometry(0.15, 0.026, 5, 12).translate(0, -0.15, -0.1), rag = new THREE.PlaneGeometry(0.24, 0.72, 1, 3).translate(0, -0.42, 0.1), back = rag.clone().rotateY(Math.PI).translate(0, 0, 0.2);
  return mergeGeometries([paint(bar, 0x4a4844), paint(ring, 0x6b6660), paint(rag, 0x86180f), paint(back, 0x86180f)])!;
}
/** m he may be from an iron when the place behind it is felt; and its room: how wide and how high */
const FEEL = 22, ROOM = 0.42, HIGH = 1.6;

export default {
  id: 'hooks', places: ['city'],
  async begin({ game, fight, visit, inside }) {
    if (inside) return;
    const rows = await baked[`../city/hooks/${now.city}.json`]?.() ?? [], all = allHooks(rows, await Promise.all(Object.entries(own).map(async ([path, get]) => [path.split('/').at(-2)!, await get()] as const)), (id) => visit.quests.done(id)); if (!all.length) return;
    const { hero } = game, was = hero.moreHooks, index = new AnchorIndex(), holds = new Map<Anchor, boolean>(); index.add(all);
    const by = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.2 }), m = new THREE.Matrix4(), at = new THREE.Vector3(), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), long = new THREE.Vector3(1, 1, 1), meshes = (['edge', 'hung', 'chain'] as const).flatMap((part) => {
      const some = all.filter((a) => !hangs(a) === (part === 'edge')); if (!some.length) return []; const mesh = new THREE.InstancedMesh(iron(part), by, some.length); mesh.name = 'irons'; mesh.castShadow = false;
      some.forEach((a, i) => mesh.setMatrixAt(i, m.compose(at.set(a.x, a.y, a.z), turn.setFromAxisAngle(up, Math.atan2(a.land.x - a.x, a.land.z - a.z)), long.set(1, part === 'chain' ? hangs(a) : 1, 1)))); mesh.computeBoundingSphere(); game.scene.add(mesh); return [mesh];
    });
    const free = (a: Anchor): boolean => {
      const { x, y, z } = a.land, { phys } = fight.place, at = y + 0.5, down = phys.below(x, y + 0.6, z, 1); if (!down || Math.abs(0.6 - down.t) > 0.25 || phys.cast(x, y + 0.2, z, 0, 1, 0, HIGH)) return false;
      return ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).every(([u, v]) => !phys.cast(x, at + 0.4, z, u, 0, v, ROOM));
    };
    let wait = 0; hero.moreHooks = (eye) => [...was(eye), ...index.near(eye, hero.hookReach).filter((a) => holds.get(a) !== false)];
    return {
      // (felt again while he is about: what a district brings comes a little after he does)
      tick(dt) { if ((wait -= dt) > 0) return; wait = 1; for (const a of index.near(hero.pos, FEEL)) holds.set(a, free(a)); },
      end() { hero.moreHooks = was; for (const mesh of meshes) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.dispose(); } by.dispose(); },
    };
  },
} satisfies Part;
