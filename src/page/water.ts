// The waters of a planned city's file: which of them he falls into and swims in, and one sheet to see them by, dark, with small
// waves and the evening sky in it, where no look brings its own (src/look/light/mirror.ts). Water is never ground: what lies under it holds him.
//
// Cost: one draw for all of them together, two triangles each.
import * as THREE from 'three/webgpu';
import { cameraPosition, color, cos, fwidth, max, mix, positionWorld, pow, smoothstep, time, vec2, vec3 } from 'three/tsl';
import { trimmed } from '../draw/in-cube';
import type { Water } from '../move/catches';

/** One stretch, as the file has it: a box turned about the upright. `yaw` in degrees, `depth` the mean one down to the next solid thing, `area` how much of it lies open: 0 means something solid covers it, or it is outside the cube */
export interface CityWater { c: readonly [number, number, number]; half: readonly [number, number, number]; yaw: number; top: number; area: number; depth: number; /** where one gets out of it on foot (x, z): who swims and lets go makes for the nearest */ outs?: readonly (readonly [x: number, z: number])[] }

/** deeper than this he cannot wade */
const WADE = 0.5;

const open = (w: CityWater): boolean => w.area > 0 && w.half[0] > 0 && w.half[2] > 0 && [...w.c, ...w.half, w.yaw, w.top, w.depth].every(Number.isFinite);

/** Those he falls into and swims in */
export function watersOf(list: readonly CityWater[]): Water[] {
  return list.flatMap((w, i) => open(w) && w.depth > WADE ? [{ id: `water${i}`, x0: w.c[0] - w.half[0], x1: w.c[0] + w.half[0], z0: w.c[2] - w.half[2], z1: w.c[2] + w.half[2], yaw: (w.yaw * Math.PI) / 180, top: w.top, floor: w.top - w.depth, ...(w.outs && { outs: w.outs.map(([x, z]) => ({ x, y: w.top, z })) }) }] : []);
}

/** The corners of the sheets, four to each water that lies open, more where a side of the city's cube cuts one: nothing else of the file is seen */
export function sheetsOf(list: readonly CityWater[]): { pos: Float32Array; idx: Uint32Array } {
  const pos: number[] = [], idx: number[] = [];
  for (const w of list) {
    if (!open(w)) continue; const a = (w.yaw * Math.PI) / 180, cs = Math.cos(a), sn = Math.sin(a), n = pos.length / 3;
    const ends = trimmed([[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([s, t]) => { const u = s * w.half[0], v = t * w.half[2]; return [w.c[0] + u * cs + v * sn, w.c[2] - u * sn + v * cs]; }));
    for (const [x, z] of ends) pos.push(x, w.top, z); for (let i = 2; i < ends.length; i++) idx.push(n, n + i - 1, n + i);
  }
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx) };
}

/** (not see-through: where two stretches of a river overlap, both would show) */
export function waterSheet(list: readonly CityWater[]): THREE.Mesh {
  const { pos, idx } = sheetsOf(list), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  const m = new THREE.MeshStandardNodeMaterial({ roughness: .3, metalness: 0, side: THREE.DoubleSide }), at = positionWorld.xz, fine = fwidth(at).length();
  // small waves from five sides, each gone where a picture's point is too coarse for it, so that nothing glitters far off
  const WAVES = [[.31, .95, .9, .055], [-.72, .69, 1.7, .05], [.93, -.37, 2.9, .045], [-.24, -.97, 5.1, .04], [.6, .8, 8.7, .035]] as const, slope = WAVES.map(([x, z, k, high]) => vec2(x, z).mul(cos(at.dot(vec2(x, z)).mul(k).add(time.mul(Math.sqrt(k) * 1.5))).mul(high).mul(smoothstep(.6, 2.4, fine.mul(k)).oneMinus()))).reduce((a, b) => a.add(b));
  const up = vec3(slope.x.negate(), 1, slope.y.negate()).normalize(), look = cameraPosition.sub(positionWorld).normalize(), much = pow(max(up.dot(look), 0).oneMinus(), 4).mul(.86).add(.04), high = max(look.negate().reflect(up).y, 0);
  // what it mirrors: the evening sky, which is there above the streets and not down in the gorge
  const sky = mix(color(0xcf9aa0), color(0x55567e), smoothstep(0, .55, high)).mul(smoothstep(40, 200, positionWorld.y).mul(.85).add(.15));
  m.colorNode = mix(color(0x12313a), color(0x1d4650), slope.x.mul(4).add(.5).clamp(0, 1)); m.emissiveNode = sky.mul(much);
  const mesh = new THREE.Mesh(g, m); mesh.name = 'Waters'; mesh.receiveShadow = true; return mesh;
}
