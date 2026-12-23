// The ledge as the city calls it when he comes near: what stands still is in shapes.ts, here is the steel door with its plates, which falls in once (runs.ts).
import * as THREE from 'three/webgpu';
import { plate } from '../../one/m16/signs';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { RUNS } from './runs';
import { LEDGE, PLACE } from './where';

/** the sheet in its frame, hung at its foot; and behind it the light of the room */
function door(): { group: THREE.Group; draw(): void } {
  const { door: { hx, high } } = LEDGE, group = new THREE.Group(), sheet = new THREE.Group(), steel = new THREE.MeshStandardNodeMaterial({ color: 0x5a6066, roughness: 0.42, metalness: 0.85 }), add = (g: THREE.BufferGeometry, x: number, y: number, z: number): void => { const m = new THREE.Mesh(g, steel); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; sheet.add(m); };
  add(new THREE.BoxGeometry(hx * 2 - 0.02, high - 0.06, 0.09), 0, high / 2 + 0.03, 0); for (const y of [0.35, 1.2, 2.05, 2.9]) add(new THREE.BoxGeometry(hx * 2 - 0.1, 0.1, 0.05), 0, y, 0.06); for (const k of [-1, 1]) for (const y of [0.5, 1.65, 2.8]) add(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 10), k * (hx - 0.03), y, 0.07);
  for (const [ids, w, h, x, y, ground, ink] of [[['air-works', 'no-flame'], 1.5, 0.78, 0, 2.47, '#e7e1d0', '#a3241c'], [['dust'], 1.5, 0.22, 0, 1.63, '#d8b53a', '#1b1c1e']] as const) { const p = plate(ids, w, h, { ground, ink }); p.position.set(x, y, 0.095); sheet.add(p); }
  // (a strip of that light lies under it, and has for as long as anybody knows)
  const strip = new THREE.Mesh(new THREE.BoxGeometry(hx * 2 - 0.1, 0.035, 0.05), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(3.2, 2.9, 2.2) })); strip.position.set(0, 0.018, -0.02);
  const light = new THREE.Mesh(new THREE.PlaneGeometry(hx * 2, high), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(7, 6.4, 5) })); light.position.set(0, high / 2, -0.12); /* (in front of the rock: the sheet falls into the glare) */
  group.add(sheet, strip, light); group.matrixAutoUpdate = false; group.matrix.copy(PLACE); group.name = 'the steel door';
  return { group, draw() { sheet.rotation.x = -RUNS.falls * (Math.PI / 2); light.visible = RUNS.light; } };
}
export async function load({ phone = false }: Partial<Asked> = {}): Promise<Looks> {
  const { prints: _, ...drawn } = await shapesOf(card.id, { phone }), { group, draw } = door(), { hx, high } = LEDGE.door;
  return { ...drawn, ground: { ...drawn.ground, solids: drawn.ground?.solids ?? [] }, things: [group], draw, begin: ({ fight: { phys } }) => {
    // (what stops him while it stands. Whoever has played it finds it shut again: it was hung anew)
    const at = PLACE.elements, body = phys.platform([{ x: 0, y: 0, z: 0, hx: 0.06, hy: high / 2, hz: hx }]); let there: boolean | null = null; const stands = (): void => { const now = RUNS.falls < 0.5; if (now !== there) { there = now; phys.movePlatform(body, at[12]! - 0.05, now ? at[13]! + high / 2 : -900, at[14]!); } }; stands(); return { tick: stands, stop() { phys.removeBody(body); } };
  } };
}
