// The painted signs of the fourth mission (src/screens/art), each hung where its place says. Without a page there are no pictures, and nothing hangs.
import * as THREE from 'three/webgpu';
import { texture } from 'three/tsl';
import { sheet } from '../../look/sheet';

const files = import.meta.glob<string>(['../../screens/art/m4-*.webp', '../../screens/art/m3-{tonight,theatre,cloakroom}.webp'], { query: '?url', import: 'default', eager: true });
/** `at` is its middle, `turn` degrees about the upright, 0 looks along +z, `wide` and `high` in m; `glow`: how brightly it shines by itself, and through which mask */
export interface Print4 { name: string; at: readonly [number, number, number]; turn: number; wide: number; high: number; glow?: { by: number; mask?: string }; /** how pale it is where a lamp falls on it, 0 to 1 */ pale?: number }
/** the picture on the screen across the street: the only place that names it */
export const LIFT = 'm4-lift';
export async function prints(all: readonly Print4[]): Promise<THREE.Object3D[]> {
  if (typeof document === 'undefined') return [];
  /* (each once for the whole page, however often he comes back) */ const load = async (name: string): Promise<THREE.Texture | null> => { const url = files[`../../screens/art/${name}.webp`]; return url ? sheet(url, (map) => { map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; }) : null; };
  return (await Promise.all(all.map(async (p) => {
    const map = await load(p.name); if (!map) return null; const mask = p.glow?.mask ? await load(p.glow.mask) : null, mat = new THREE.MeshStandardNodeMaterial({ map, color: new THREE.Color(0xb8b8b8).multiplyScalar(p.pale ?? 1), alphaTest: p.glow ? 0 : 0.5, roughness: 0.6, metalness: 0 });
    if (p.glow) { if (mask) /* (its tubes, each in its own colour) */ (mat as unknown as { emissiveNode: unknown }).emissiveNode = texture(map).rgb.mul(texture(mask).r).mul(p.glow.by); else { mat.emissiveMap = map; mat.emissive = new THREE.Color(1, 1, 1); mat.emissiveIntensity = p.glow.by; } }
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(p.wide, p.high), mat); mesh.position.set(...p.at); mesh.rotation.y = (p.turn * Math.PI) / 180; mesh.receiveShadow = true; mesh.name = `sign ${p.name}`; return mesh;
  }))).filter((m) => m !== null);
}
