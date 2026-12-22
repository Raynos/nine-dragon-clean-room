// What always runs on Hum Street: three fans, one of them with a bent blade. One draw.
import * as THREE from 'three/webgpu';

/** middle, radius (m), blades, turns a second, colour; in the street's own frame, looking at +z */
const FANS = [
  { at: [7.9, 2.62, -.62], q: .34, n: 4, speed: 2.1, hue: 0x4f8a80 }, { at: [16.7, 2.72, -1.6], q: .42, n: 3, speed: 1.3, hue: 0xb8b09a }, { at: [32.4, 2.6, -2.9], q: .36, n: 4, speed: 1.7, hue: 0x8a3a2a },
] as const;
function blade(q: number, bent: boolean): THREE.BufferGeometry { const g = new THREE.PlaneGeometry(q * .82, q * .5, 3, 1).translate(q * .55, 0, 0), p = g.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setZ(i, p.getY(i) * .35 + (bent ? p.getX(i) * .22 : 0)); g.computeVertexNormals(); return g; }

export function running(into: THREE.Matrix4): { mesh: THREE.Group; draw(dt: number): void; end(): void } {
  const mesh = new THREE.Group(), all: { turns: THREE.Group; speed: number }[] = [], gone: { dispose(): void }[] = []; mesh.applyMatrix4(into); mesh.name = 'fans of Hum Street'; const steel = new THREE.MeshStandardNodeMaterial({ color: 0x6a6c6c, roughness: .4, metalness: .8 }); gone.push(steel);
  FANS.forEach((f, k) => {
    const paint = new THREE.MeshStandardNodeMaterial({ color: f.hue, roughness: .45, side: THREE.DoubleSide }), turns = new THREE.Group(), hold = new THREE.Group(), hub = new THREE.CylinderGeometry(f.q * .2, f.q * .2, .1, 14).rotateX(Math.PI / 2), ring = new THREE.TorusGeometry(f.q * 1.06, .008, 5, 28), arm = new THREE.CylinderGeometry(.014, .014, .62, 6).translate(0, .31, -.12), body = new THREE.CylinderGeometry(f.q * .27, f.q * .22, .2, 14).rotateX(Math.PI / 2).translate(0, 0, -.16);
    for (let i = 0; i < f.n; i++) { const g = blade(f.q, !k && !i), m = new THREE.Mesh(g, paint); m.rotation.z = i / f.n * Math.PI * 2; turns.add(m); gone.push(g); } turns.add(new THREE.Mesh(hub, paint)); hold.add(turns, new THREE.Mesh(ring, steel), new THREE.Mesh(arm, steel), new THREE.Mesh(body, paint)); hold.position.set(...f.at as unknown as [number, number, number]); hold.traverse((o) => { o.castShadow = o.receiveShadow = true; }); mesh.add(hold); all.push({ turns, speed: f.speed }); gone.push(paint, hub, ring, arm, body);
  });
  return { mesh, draw(dt) { for (const f of all) f.turns.rotation.z = (f.turns.rotation.z - dt * f.speed * 6.2832) % 6.2832; }, end() { for (const g of gone) g.dispose(); } };
}
