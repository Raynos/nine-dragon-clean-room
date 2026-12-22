// Who is about on the terrace before the theatre: a cook, somebody who eats, and four under umbrellas (TERRACE_FOLK in terrace.ts).
//   const people = await terraceFolk(scene, camera);   people.draw(dt) once a picture; people.stop() takes them away
import type * as THREE from 'three/webgpu';
import { FloorShade } from '../../crowd/floor-shade';
import { SHOPS, SKY } from '../../crowd/sky';
import { Things } from '../../crowd/things';
import { CrowdView, type Live } from '../../crowd/view';
import { HER, nightDye, nightRoster } from '../../crowd/wardrobe';
import { TERRACE_FOLK } from './terrace';

/** one of them; a place with other weather brings a list of its own */
export type Neighbour = (typeof TERRACE_FOLK)[number];
import { spot } from './where';

const COATS = [0x8a2a1e, 0x1c2026, 0x9a6a26, 0x23211d, 0x2a6f68, 0xa89c86];
export async function terraceFolk(scene: THREE.Scene, camera: THREE.PerspectiveCamera, who: readonly Neighbour[] = TERRACE_FOLK): Promise<{ people: readonly Live[]; clear: THREE.Material; draw(dt: number): void; stop(): void }> {
  const people = who.map((f, i): Live => { const [x, y, z] = spot(f.s, f.q), c = COATS[i % COATS.length]!; return { who: { id: `terrace/${i}`, role: 'watcher', voice: f.who, seed: 610 + i * 13, pace: 0, stops: [], walks: [] }, pos: { x, y, z }, vel: { x: 0, y: 0, z: 0 }, facing: f.face * Math.PI / 180, doing: 'stand', look: null, far: 0, idle: true, act: null, job: f.sits ? 'sit' : null, seat: f.sits, pose: f.pose, holds: f.holds ?? [], own: [(c >> 16) / 255, (c >> 8 & 255) / 255, (c & 255) / 255].map((k) => k * k) } as unknown as Live; });
  const shade = new FloorShade(), n = people.length, view = new CrowdView(scene, camera, { bodies: n, roster: nightRoster(24).filter((o) => o.key !== HER).slice(0, n), most: n, dye: nightDye, night: true, shade, things: new Things(8) }); SKY.much.value = 1.2; SHOPS.much.value = 0; await view.make();
  let clock = 0; return { people, clear: shade.material, draw(dt) { clock += dt; view.draw(dt, clock, camera.position, people, null); }, stop() { scene.remove(view.group); } };
}
