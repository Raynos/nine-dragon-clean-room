// The railway station's things out of the art catalogue: a news stand, a ticket office, benches, carts, a bin and two clocks.
//
//   const props = await openStation(), g = new Green();
//   g.at([4, 0, -2], 90, () => props.put(g, 'ticket-office'));
//   things.push(props.mesh(g));
//
// The clocks come without hands: `clockHands('wall-clock', 6, 40).group` stands in the same place as its clock, and `set` moves them.
// `wall-clock` goes on a wall (the middle of its back, at its lowest point, is its origin); `fuchsia` hangs:
// its origin is its ring, at the top. All others stand with their front to +z.
import * as THREE from 'three/webgpu';
import { opener, type PropFacts } from './catalogue';
import binUrl from './station.bin?url';
import list from './station.json';
import pageUrl from './station.ktx2?url';

export type StationName = keyof typeof list.props;
export const STATION = list.props as unknown as Readonly<Record<StationName, PropFacts>>;
export const STATION_NAMES = Object.keys(STATION) as StationName[];
export const openStation = opener(STATION, binUrl, pageUrl);

/** the middle of each face in the clock's own metres, half its width, and whether it looks to the back; light hands lie on the dark face */
const FACES = {
  'wall-clock': [{ y: 0.211, z: 0.188, r: 0.17, back: false, light: false }],
  'post-clock': [{ y: 2.49, z: 0.184, r: 0.43, back: false, light: false }, { y: 2.49, z: 0.184, r: 0.43, back: true, light: true }],
} as const;
export type ClockName = keyof typeof FACES;
export interface ClockHands { group: THREE.Group; set(hour: number, minute: number): void }

export function clockHands(name: ClockName, hour: number, minute: number): ClockHands {
  const group = new THREE.Group(), hours: THREE.Mesh[] = [], minutes: THREE.Mesh[] = [];
  for (const { y, z, r, back, light } of FACES[name]) {
    const face = new THREE.Group(), m = new THREE.MeshStandardNodeMaterial({ color: light ? 0xe9ddb6 : 0x14171a, roughness: 0.55, metalness: 0 });
    // broad at the middle, narrow at the tip, with a short tail
    const hand = (far: number, half: number, lift: number): THREE.Mesh => {
      const line = [[-half * 0.7, -far * 0.2], [half * 0.7, -far * 0.2], [half, 0], [half * 0.45, far], [-half * 0.45, far], [-half, 0]] as const;
      const mesh = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(line.map(([a, b]) => new THREE.Vector2(a, b)))), m);
      mesh.position.z = lift; face.add(mesh); return mesh;
    };
    hours.push(hand(r * 0.52, r * 0.055, 0.002)); minutes.push(hand(r * 0.82, r * 0.038, 0.006));
    const hub = new THREE.Mesh(new THREE.CircleGeometry(r * 0.07, 14), m); hub.position.z = 0.008; face.add(hub);
    face.position.set(0, y, back ? -z : z); face.rotation.y = back ? Math.PI : 0; group.add(face);
  }
  const set = (h: number, min: number): void => {
    for (const q of hours) q.rotation.z = -(((h % 12) + min / 60) / 6) * Math.PI;
    for (const q of minutes) q.rotation.z = -(min / 30) * Math.PI;
  };
  set(hour, minute); group.name = 'clock hands'; return { group, set };
}
