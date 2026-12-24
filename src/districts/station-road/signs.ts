// The painted and lit faces of Station Road, all on one picture (signs.webp, drawn by tools/zone/station-road-signs.py): two draws, one for what is lit from
// behind and one for paint and paper.
import * as THREE from 'three/webgpu';
import type { V3 } from '../../look/parts/shape';
import { GATE, HALL, inHall } from './hall';
import url from './signs.webp';
import { STATION, BLADES, CLOCK, NAME } from './station';
import { TEA_BOX } from './tea';

const PAGE = 2048;
/** x, y, wide, tall on the picture, from its upper left corner */
const FACES = { name: [0, 0, 1664, 295], blade: [1720, 0, 320, 1126], clock: [0, 320, 512, 512], poster: [540, 320, 512, 737], after: [1080, 320, 512, 737], mural: [0, 1100, 610, 944], boxing: [640, 1100, 820, 256], tickets: [640, 1380, 820, 256], six: [640, 1660, 256, 320], seven: [920, 1660, 256, 320], tea: [1500, 1200, 400, 400] } as const;
export type Face = keyof typeof FACES;
/** a face: its middle, the turn of its front from +z (degrees), and its size (m). `round`: only the disc of it */
export interface Put { face: Face; at: V3; turn: number; wide: number; tall: number; tilt?: number; round?: true }

function mesh(all: readonly Put[], m: THREE.Material, name: string): THREE.Mesh {
  const p: number[] = [], n: number[] = [], t: number[] = [], index: number[] = [];
  for (const q of all) {
    const [x, y, w, h] = FACES[q.face], a = q.turn * Math.PI / 180, b = (q.tilt ?? 0) * Math.PI / 180, first = p.length / 3, N = q.round ? 28 : 4;
    for (let i = 0; i < N; i++) {
      const [u, v] = q.round ? [Math.cos(i / N * Math.PI * 2), Math.sin(i / N * Math.PI * 2)] : [[-1, -1], [1, -1], [1, 1], [-1, 1]][i] as [number, number], X = (u * Math.cos(b) - v * Math.sin(b) * q.tall / q.wide) * q.wide / 2, Y = (v * Math.cos(b) + u * Math.sin(b) * q.wide / q.tall) * q.tall / 2;
      p.push(q.at[0] + Math.cos(a) * X, q.at[1] + Y, q.at[2] - Math.sin(a) * X); n.push(Math.sin(a), 0, Math.cos(a)); t.push((x + w * (.5 + u * .499)) / PAGE, 1 - (y + h * (.5 - v * .499)) / PAGE);
    }
    for (let i = 1; i + 1 < N; i++) index.push(first, first + i, first + i + 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(index); g.computeBoundingSphere();
  const o = new THREE.Mesh(g, m); o.name = name; o.receiveShadow = true; return o;
}

const { at: NAMED, wide, tall } = NAME;
const LIT: readonly Put[] = [
  { face: 'name', at: NAMED, turn: -90, wide, tall }, { face: 'clock', at: CLOCK.at, turn: -90, wide: CLOCK.half * 1.8, tall: CLOCK.half * 1.8, round: true },
  ...BLADES.z.flatMap((z) => [1, -1].map((a): Put => ({ face: 'blade', at: [BLADES.x, BLADES.y + BLADES.tall / 2, z + a * .108], turn: a > 0 ? 0 : 180, wide: BLADES.wide, tall: BLADES.tall }))),
  // (the green box in the passage to the tea counter)
  ...[-1, 1].map((a): Put => ({ face: 'tea', at: [TEA_BOX.at[0] + a * .074, TEA_BOX.at[1], TEA_BOX.at[2]], turn: a * 90, wide: TEA_BOX.half * 2, tall: TEA_BOX.half * 2 })),
];
/** what is painted on the station itself; look.ts adds the posters along the road */
const PAINTED: readonly Put[] = [
  // the board over the stair to the boxing hall, read from both sides
  ...[1, -1].map((a): Put => { const q = inHall(GATE.x + a * (GATE.thick / 2 + .006), GATE.y, (HALL.stair.z0 + HALL.stair.z1) / 2); return { face: 'boxing', at: [q.x, q.y, q.z], turn: HALL.turn + a * 90, wide: GATE.wide - .04, tall: GATE.tall - .02 }; }),
  { face: 'mural', at: [STATION.x0 + 3.2, STATION.y + 11.95, STATION.z1 + .05], turn: 0, wide: 5.2, tall: 8.05 },
  // the portals' numbers, on the sides one sees from the road
  ...[6.9, -8.3].flatMap((z): Put[] => [{ face: 'seven', at: [184.31, 258.9, z], turn: -90, wide: .88, tall: 1.1 }, { face: 'seven', at: [186, 258.9, z + 1.69], turn: 0, wide: .88, tall: 1.1 }, { face: 'six', at: [147.7, 252.6, z], turn: 90, wide: .88, tall: 1.1 }, { face: 'six', at: [146, 257.8, z + 1.68], turn: 0, wide: .88, tall: 1.1 }])];

/** the lit faces and the painted ones. Without a browser there are none */
export async function faces(posters: readonly Put[]): Promise<THREE.Object3D[]> {
  if (typeof document === 'undefined') return [];
  const map = await new THREE.TextureLoader().loadAsync(url); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const lit = new THREE.MeshBasicNodeMaterial({ map }); lit.color.setScalar(1.5);
  return [mesh(LIT, lit, 'the lit names of the station'), mesh([...PAINTED, ...posters], new THREE.MeshStandardNodeMaterial({ map, roughness: .86, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 'painted boards and posters')];
}
