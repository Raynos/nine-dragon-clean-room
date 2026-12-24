// What mission 9 brings to the last street, in the gate's metres (place.ts): the bars themselves, which the city has only wound up, their handle, her tables thrown over in the dark, and
// the steel that comes down on the landing. The street, its houses and its stair are the city's own.
import * as THREE from 'three/webgpu';
import type { BoxCol } from '../../core/physics';
import { dice } from '../../look/stand/street';
import { candles } from './candles';
import { companyLift } from './company';
import { STREET } from './place';

/** what moves, by name */
export const GATE = 'the winding gate', HANDLE = 'the handle in its socket', STEEL = 'the steel door', TABLES = 'her tables on their sides', FRAME = 'the frame of the steel door';
const mesh = (g: THREE.BufferGeometry, m: THREE.Material): THREE.Mesh => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; return o; };
/** bars as thick as a wrist, their points at the floor when it is down */
function gate(): THREE.Group {
  const g = new THREE.Group(), iron = new THREE.MeshStandardNodeMaterial({ color: 0x4a4038, roughness: 0.55, metalness: 0.6 }), { open: o, high: h } = STREET;
  for (let i = 0; i < 11; i++) { const x = -o + 0.12 + (i * (2 * o - 0.24)) / 10; g.add(mesh(new THREE.CylinderGeometry(0.032, 0.032, h, 10).translate(x, h / 2 + 0.08, 0), iron), mesh(new THREE.ConeGeometry(0.032, 0.09, 10).rotateX(Math.PI).translate(x, 0.045, 0), iron)); }
  for (const y of [0.35, 1.25, 2.1]) g.add(mesh(new THREE.BoxGeometry(2 * o, 0.07, 0.06).translate(0, y, 0), iron)); g.name = GATE; g.position.z = 0.02; return g;
}
/** a crank with its square end; it turns about its own z */
function handle(): THREE.Group {
  const g = new THREE.Group(), steel = new THREE.MeshStandardNodeMaterial({ color: 0x8b8f90, roughness: 0.35, metalness: 0.9 }), wood = new THREE.MeshStandardNodeMaterial({ color: 0x5a3417, roughness: 0.6 });
  g.add(mesh(new THREE.BoxGeometry(0.035, 0.035, 0.22).translate(0, 0, 0.08), steel), mesh(new THREE.BoxGeometry(0.05, 0.36, 0.025).translate(0, 0.16, 0.19), steel), mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 12).rotateX(Math.PI / 2).translate(0, 0.32, 0.28), wood));
  g.name = HANDLE; g.position.set(STREET.post.x, 1.08, STREET.post.z - 0.02); g.visible = false; return g;
}
/** Three of her tables, carried out and thrown over in the dark, with the cards that lay on them. Under the ground until then */
function tables(): THREE.Group {
  const g = new THREE.Group(), { x, from, to, high: h } = STREET.tables, r = dice(41), cloth = new THREE.MeshStandardNodeMaterial({ color: 0x4fae7c, roughness: 0.95 }), wood = new THREE.MeshStandardNodeMaterial({ color: 0x9a6236, roughness: 0.5 }), card = new THREE.MeshStandardNodeMaterial({ color: 0xf2ead4, roughness: 0.7 }), w = (to - from) / 3;
  for (let i = 0; i < 3; i++) {
    const t = new THREE.Group(), long = w - 0.06; t.position.set(x + (r() - 0.5) * 0.16, 0.03, from + w * (i + 0.5)); t.rotation.y = -Math.PI / 2 + (r() - 0.5) * 0.26;
    t.add(mesh(new THREE.BoxGeometry(long, h, 0.05).translate(0, h / 2, 0), wood), mesh(new THREE.BoxGeometry(long - 0.16, h - 0.16, 0.02).translate(0, h / 2, 0.031), cloth));
    for (const y of [0.03, h - 0.03]) t.add(mesh(new THREE.BoxGeometry(long, 0.06, 0.09).translate(0, y, 0.02), wood)); for (const a of [-1, 1]) t.add(mesh(new THREE.BoxGeometry(0.06, h, 0.09).translate(a * (long / 2 - 0.03), h / 2, 0.02), wood));
    for (const a of [-1, 1]) for (const y of [0.1, h - 0.1]) t.add(mesh(new THREE.CylinderGeometry(0.028, 0.02, 0.62, 10).rotateX(-Math.PI / 2).translate(a * (long / 2 - 0.14), y, -0.33), wood)); g.add(t);
  }
  const cards = new THREE.InstancedMesh(new THREE.BoxGeometry(0.063, 0.002, 0.088), card, 26), m = new THREE.Matrix4(); for (let i = 0; i < 26; i++) cards.setMatrixAt(i, m.makeRotationY(r() * 6).setPosition(x - 0.25 - r() * r() * 2.2, 0.036 + i * 0.0002, from + 0.4 + r() * (to - from))); cards.frustumCulled = false; cards.receiveShadow = true;
  g.add(cards); g.name = TABLES; g.position.y = -60; return g;
}
/** the steel, and the two posts it comes down between: as high again as it is, so that one sees it coming from the gate */
function steelDoor(): THREE.Object3D[] {
  const { steel: at, wide: X, tall: H } = STREET, g = new THREE.Group(), f = new THREE.Group(), plate = new THREE.MeshStandardNodeMaterial({ color: 0x4d5357, roughness: 0.5, metalness: 0.7 }), warn = new THREE.MeshStandardNodeMaterial({ color: 0x9a7414, roughness: 0.7 }), iron = new THREE.MeshStandardNodeMaterial({ color: 0x35322e, roughness: 0.6, metalness: 0.6 });
  g.add(mesh(new THREE.BoxGeometry(2 * X, H, 0.14).translate(0, H / 2, 0), plate), mesh(new THREE.BoxGeometry(2 * X, 0.12, 0.18).translate(0, 0.06, 0), warn)); for (let i = 0; i < 5; i++) g.add(mesh(new THREE.BoxGeometry(0.08, H, 0.22).translate(-X + 0.3 + (i * (2 * X - 0.6)) / 4, H / 2, 0), plate));
  g.name = STEEL; g.position.set(at.x, at.y + H, at.z);
  for (const a of [-1, 1]) f.add(mesh(new THREE.BoxGeometry(0.16, 2 * H + 0.25, 0.32).translate(a * (X + 0.08), H + 0.12, 0), iron)); f.add(mesh(new THREE.BoxGeometry(2 * X + 0.5, 0.26, 0.4).translate(0, 2 * H + 0.3, 0), iron)); for (const a of [-0.5, 0.5]) f.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, H, 6).translate(a, 1.5 * H + 0.2, 0.14), iron));
  f.name = FRAME; f.position.set(at.x, at.y, at.z); return [g, f];
}
/** all of it, for the group that hangs at the gate */
export const gateThings = (): THREE.Object3D[] => [gate(), handle(), tables(), ...steelDoor(), companyLift(), candles()];
/** the gate while it is down: nobody goes through it, whoever he is */
export const SHUT: readonly BoxCol[] = [{ x: 0, y: STREET.high / 2, z: 0, hx: STREET.open, hy: STREET.high / 2, hz: 0.06 }];
