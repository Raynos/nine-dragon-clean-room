// The irons on the edges of the big city, for his line: the rule's and the districts' own (src/zone/hooks.ts), all in one draw. A district may have put
// something of its own where he would land; that is felt in the game, when he comes near, and such an iron does not hold.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import now from '../../../pages/city/now.json';
import { AnchorIndex, type Anchor, type Vec } from '../../core/hook';
import { allHooks, hangs, ownHooks, type OwnHooks, type Row } from '../hooks';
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
/** m from the lens up to which irons are drawn; and how far it goes until they are picked anew */
const SEEN = 160, MOVED = 8;
/** /s: how fast the lens comes round to the way on when an iron has set him down; s: so long it takes at most; s: so old is the arrow's point at most, which counts four times a second; m: a point nearer than this is no way to look; rad: so near it is there */
const ROUND = 9, WITHIN = 0.7, ASKED = 0.3, NEAR = 3, THERE = 0.02;
type Lens = { yaw: number; readonly handsOff: number; leads(dyaw: number): void };
type Hung = { readonly ropeTo: Anchor | null; readonly st: string; readonly grounded: boolean; readonly pos: Vec };
/** An iron has set him down: the lens turns to the way on, the iron's own or the arrow's, unless he turns it himself. (Up on the last roof of the Kite Roofs he pressed on the way he had looked, and ran off its other side) */
export function looksOn(hero: Hung, cam: Lens, arrow: () => Vec | null | undefined): (dt: number, calm: boolean) => void {
  let from: Anchor | null = null, t = 0, stood = -1, to: number | null = null;
  return (dt, calm) => {
    const rope = hero.ropeTo; if (rope) { from = rope; t = 0; stood = -1; to = null; return; } if (!from) return; t += dt;
    if (!calm || cam.handsOff < t || t > 4) { from = null; return; } if (stood < 0 && hero.st === 'move' && hero.grounded) { if (Math.hypot(hero.pos.x - from.land.x, hero.pos.y - from.land.y, hero.pos.z - from.land.z) > 1.5) { from = null; return; } stood = t; }
    if (from.faces !== undefined) to = from.faces + Math.PI; else if (to === null && stood >= 0 && t - stood >= ASKED) { const at = arrow(), x = at ? at.x - hero.pos.x : 0, z = at ? at.z - hero.pos.z : 0; if (Math.hypot(x, z) < NEAR) { from = null; return; } to = Math.atan2(x, z) + Math.PI; }
    if (to === null) return; const off = Math.atan2(Math.sin(to - cam.yaw), Math.cos(to - cam.yaw)); if (stood >= 0 && (Math.abs(off) < THERE || t - stood > ASKED + WITHIN)) { from = null; return; } cam.leads(off * (1 - Math.exp(-ROUND * dt)));
  };
}

export default {
  id: 'hooks', places: ['city'],
  async begin(o) {
    const { game, fight, visit, inside, mmo } = o; if (inside) return;
    const rows = await baked[`../city/hooks/${now.city}.json`]?.() ?? [], all = allHooks(rows, await ownHooks(own), (id) => visit.quests.done(id)); if (!all.length) return;
    const { hero } = game, was = hero.moreHooks, index = new AnchorIndex(), holds = new Map<Anchor, boolean>(); index.add(all);
    const by = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.2 }), m = new THREE.Matrix4(), at = new THREE.Vector3(), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), long = new THREE.Vector3(1, 1, 1), meshes = (['edge', 'hung', 'chain'] as const).flatMap((part) => {
      const some = all.filter((a) => !hangs(a) === (part === 'edge')); if (!some.length) return []; const mesh = new THREE.InstancedMesh(iron(part), by, some.length); mesh.name = 'irons'; mesh.castShadow = false;
      const put = (a: Anchor, i: number): void => void mesh.setMatrixAt(i, m.compose(at.set(a.x, a.y, a.z), turn.setFromAxisAngle(up, Math.atan2(a.land.x - a.x, a.land.z - a.z)), long.set(1, part === 'chain' ? hangs(a) : 1, 1))); game.scene.add(mesh); return [{ mesh, some, put }];
    });
    /* (those of the whole city are 130,000 triangles in every picture: a hand's breadth of iron is not to be seen from the other end) */ const eye = new THREE.Vector3(Infinity), lists = (): void => { const { position: p } = game.camera; if (eye.distanceTo(p) < MOVED) return; eye.copy(p); for (const { mesh, some, put } of meshes) { let n = 0; for (const a of some) if (Math.hypot(a.x - p.x, a.y - p.y, a.z - p.z) < SEEN) put(a, n++); mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); } }; lists();
    const free = (a: Anchor): boolean => {
      const { x, y, z } = a.land, { phys } = fight.place, at = y + 0.5, down = phys.below(x, y + 0.6, z, 1); if (!down || Math.abs(0.6 - down.t) > 0.25 || phys.cast(x, y + 0.2, z, 0, 1, 0, HIGH)) return false;
      return ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).every(([u, v]) => !phys.cast(x, at + 0.4, z, u, 0, v, ROOM));
    };
    const looks = looksOn(hero, game.cam, () => mmo.roads[0]?.at); let wait = 0; hero.moreHooks = (eye) => [...was(eye), ...index.near(eye, hero.hookReach).filter((a) => holds.get(a) !== false)];
    return {
      // (felt again while he is about: what a district brings comes a little after he does)
      tick(dt) { looks(dt, o.calm); if ((wait -= dt) > 0) return; wait = 1; for (const a of index.near(hero.pos, FEEL)) holds.set(a, free(a)); },
      draw: lists,
      end() { hero.moreHooks = was; for (const { mesh } of meshes) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.dispose(); } by.dispose(); },
    };
  },
} satisfies Part;
