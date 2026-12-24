// Blood on Tao after the fall (M1: "He is bleeding."): a dark, half dried stain down his left sleeve, and a cut at the edge of his brow that has run a little.
//
//   const blood = bleeds(him);   once, while the place loads: it changes the shaders of his body, which nobody is to feel in a fight
//   blood.value = 1;             from now on it shows; 0: it is gone
//
// No draw more; two short terms in the shaders of his own body. The stains lie where cloth and skin are at rest, so they go with every movement.
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { readHead } from '../faces/file';
import type { Hero } from '../hero/hero';

// (three's own types do not follow a chain of nodes this long)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any; const t = TSL as N;
/** whoever shares a material with him bleeds only if he does */
const SHOWS = t.uniform(0).onObjectUpdate(({ object }: { object?: THREE.Object3D }) => (object?.userData.blood as { value: number } | undefined)?.value ?? 0);
/** A stain on the surface: where it came out at rest, the way it ran, how wide and how long it is (m), and how much of what is under it still shows.
 *  `deep`: how far under and over the surface it counts, for a face bends away faster than its blood is wide */
interface Stain { readonly at: THREE.Vector3; readonly way: THREE.Vector3; readonly out: THREE.Vector3; readonly wide: number; readonly long: number; readonly deep: number; readonly thin: number; readonly red: readonly [number, number, number] }

const done = new WeakMap<Hero, { value: number }>(), whole = new WeakMap<Hero, () => Promise<void>>();
/** The same before his first picture, and ends when his head has it too: called for later, his shaders were made twice, and he was gone from the picture until they came (24 December 2026) */
export async function stained(him: Hero): Promise<void> { bleeds(him); await whole.get(him)!(); }
export function bleeds(him: Hero): { value: number } {
  const had = done.get(him); if (had) return had; const blood = { value: 0 }; done.set(him, blood);
  const { restPos: p, id } = him.rig, shoulder = p[id.armL], elbow = p[id.foreL], way = elbow.clone().sub(shoulder).normalize(), out = new THREE.Vector3(-way.y, way.x, 0).normalize();
  const sleeve: Stain = { at: shoulder.clone().lerp(elbow, 0.45).addScaledVector(out, 0.06), way, out, wide: 0.036, long: 0.135, deep: 0.07, thin: 0.15, red: [0.085, 0.006, 0.005] };
  const own = new Set<THREE.Object3D>(him.meshes), give = (o: THREE.Object3D, s: Stain): void => { const { material: m } = o as THREE.Mesh; for (const one of Array.isArray(m) ? m : [m]) stains(one as THREE.NodeMaterial, s); };
  him.group.traverse((o) => { if (!(o as THREE.Mesh).isMesh) return; o.userData.blood = blood; if (own.has(o)) give(o, sleeve); });
  // the finished head is drawn in numbers of its own: they are in its file, where his eyes are too (mm). Below his right brow's outer end, past the eye and down the cheek
  /* (a second time changes nothing but a head that has come since) */ const brows = (): Promise<void> => readHead('ren-tao', ['play']).then(({ file }) => {
    const [x, y, z] = [...file.eyes].sort((a, b) => a[0] - b[0])[0], brow: Stain = { at: new THREE.Vector3(x - 21, y + 15, z + 12).divideScalar(1000), way: new THREE.Vector3(0.12, -1, 0).normalize(), out: new THREE.Vector3(0, 0, 1), wide: 0.0075, long: 0.058, deep: 0.03, thin: 0.12, red: [0.16, 0.009, 0.007] };
    him.group.traverse((o) => { if ((o as THREE.Mesh).isMesh && !own.has(o)) give(o, brow); });
  }).catch((e: unknown) => { console.warn('no blood on his brow:', e); }); whole.set(him, brows); void brows();
  return blood;
}

const wet = new WeakSet<THREE.Material>();
function stains(m: THREE.NodeMaterial & { colorNode?: N; roughnessNode?: N }, s: Stain): void {
  if (wet.has(m) || !m.isNodeMaterial || !m.colorNode || m.transparent) return; wet.add(m);
  const v = (a: THREE.Vector3): N => t.vec3(a.x, a.y, a.z), p = t.positionGeometry.sub(v(s.at)), run = t.dot(p, v(s.way)), deep = t.dot(p, v(s.out)), beside = t.length(p.sub(v(s.way).mul(run)).sub(v(s.out).mul(deep)));
  // round where it came out, thinner the further it ran, with a ragged edge
  const rag = t.mx_noise_float(t.positionGeometry.mul(1.3 / s.wide)).mul(0.4), wide = t.mix(t.float(s.wide), t.float(s.wide * 0.35), t.smoothstep(0, s.long * 0.7, run));
  const k = t.smoothstep(1, 0.75, beside.div(wide).add(rag)).mul(t.smoothstep(-s.wide, -s.wide * 0.6, run)).mul(t.smoothstep(s.long, s.long * 0.85, run)).mul(t.step(t.abs(deep), s.deep)).mul(SHOWS), c = m.colorNode;
  const over = t.mix(c.rgb, t.vec3(...s.red), k.mul(1 - s.thin));
  m.colorNode = over; if (m.roughnessNode) m.roughnessNode = t.mix(m.roughnessNode, t.float(0.34), k); m.needsUpdate = true;
}
