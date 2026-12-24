// The river's surface, which rises and falls: one strip over the city's own still sheets, from the dam's foot to where it falls. It runs south.
// One draw, no picture of its own: four swells carried along by the stream, foam where it is thin over the bar and along the bank.
import * as THREE from 'three/webgpu';
import { attribute, cameraPosition, dot, float, mix, normalize, positionWorld, pow, sin, smoothstep, time, transformNormalToView, uniform, vec2, vec3 } from 'three/tsl';
import type { Lamp } from '../../look/parts/shape';
import { lampsIn } from '../../look/water';
import { FIRES, LANTERNS, WATER } from './fishers';
import { LOW } from './tide';
import { BANK, by, river } from './where';

type N = any; // eslint-disable-line @typescript-eslint/no-explicit-any
/** along the stream and across it: how the swell lies, its length (m), its pace (m/s) and its height */
const SWELLS = [[0.94, 0.34, 3.4, 0.9, 1], [0.8, -0.6, 1.7, 1.2, 0.7], [0.99, 0.12, 0.83, 1.5, 0.5], [0.5, 0.86, 0.47, 1.1, 0.4], [0.7, -0.71, 0.29, 0.8, 0.3]] as const;
const FROM = -200, /** (the lip over which it falls into the gorge: ../river-bank/fall.ts) */ TO = 12.2, EVERY = 3, WIDE = BANK + 2;

export interface River { mesh: THREE.Mesh; /** its surface now, in the city's height */ set(y: number): void; end(): void }
export function riverSheet(lamps: readonly Lamp[], phone: boolean): River {
  const pos: number[] = [], along: number[] = [], idx: number[] = [], n = Math.ceil((TO - FROM) / EVERY); let run = 0, was = by(FROM, 0);
  for (let i = 0; i <= n; i++) {
    const z = FROM + ((TO - FROM) * i) / n, mid = by(z, 0); run += Math.hypot(mid.x - was.x, mid.z - was.z); was = mid;
    for (const q of [-WIDE, WIDE]) { const p = by(z, q, 0); pos.push(p.x, 0, p.z); along.push(run, q); }
    if (i) { const a = i * 2; idx.push(a - 2, a - 1, a, a - 1, a + 1, a); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('stream', new THREE.Float32BufferAttribute(along, 2)); g.setIndex(idx);
  const high: N = uniform(0), m = new THREE.MeshPhysicalNodeMaterial({ roughness: 0.16, metalness: 0, side: THREE.DoubleSide, /* (small choppy water gives back less of the sky than a pool: with all of it the river was a purple floor in the evening) */ specularIntensity: phone ? 0.02 : 0.22 /* (on a phone a lamp's own gloss burnt a white patch into it; the lamps lie in it anyway, below) */ }), s: N = attribute('stream', 'vec2'), t: N = time, r = river(-100), down = vec2(-r.wz, r.wx) as N, out = vec2(r.wx, r.wz) as N;
  let lean: N = vec2(0, 0); for (const [x, z, long, pace, tall] of SWELLS) lean = lean.add(vec2(x, z).mul(sin(dot(s, vec2(x, z)).sub(t.mul(pace)).div(long).mul(6.283).add(sin(s.y.mul(0.9 / long).add(s.x.mul(0.17))).mul(1.6))).mul(tall * 0.06)));
  const off: N = cameraPosition.sub(positionWorld), far: N = smoothstep(90, 10, off.length()), k: N = lean.mul(far.mul(0.8).add(0.2)), up: N = normalize(vec3(down.x.mul(k.x).add(out.x.mul(k.y)), 1, down.y.mul(k.x).add(out.y.mul(k.y))));
  // (streaks that run with the stream; at the bank and over the bar's outer edge they thicken to foam)
  const streak: N = sin(s.y.mul(4.1).add(sin(s.x.mul(0.35).sub(t.mul(0.5))).mul(1.4))).mul(sin(s.x.mul(1.3).sub(t.mul(2.1)).add(s.y.mul(2.2)))).mul(0.5).add(0.5), edge: N = smoothstep(BANK - 1.6, BANK - 0.2, s.y.abs()), shoal: N = smoothstep(1.6, 0, s.y.sub(1.4).abs()).mul(float(1).sub(high.clamp(0, 1))), foam: N = pow(streak, 5).mul(edge.max(shoal).mul(0.6).add(0.05));
  const flat: N = pow(float(1).sub(normalize(off).y.clamp(0, 1)), 3); m.normalNode = normalize(transformNormalToView(up));
  m.colorNode = mix(mix(vec3(0.007, 0.011, 0.011), vec3(0.014, 0.017, 0.018), flat), vec3(0.5, 0.52, 0.5), foam); m.roughnessNode = mix(float(0.14), float(0.7), foam);
  // (the lamps on the bank lie in it as long broken bars: src/look/water.ts, by the swell as it leans in the world)
  const lying = lampsIn([...lamps, ...LANTERNS], { phone, many: phone ? 14 : 44, big: 0.42, /* the night fishers' fires */ moving: FIRES }),
    // (small waves break every bar into thin strokes that wander: whole, they ran together into one bright band)
    stroke: N = sin(s.y.mul(11).add(sin(s.x.mul(0.9).add(t.mul(0.35))).mul(2.2)).sub(t.mul(0.9))).add(sin(s.x.mul(5.3).sub(t.mul(1.1)).add(s.y.mul(3.1))).mul(0.55)), broken: N = mix(float(0.55), smoothstep(-0.1, 0.75, stroke).mul(1.05).add(0.04), smoothstep(60, 14, off.length())); m.emissiveNode = lying.light(vec2(up.x.div(up.y), up.z.div(up.y)).mul(0.95)).mul(broken).add(vec3(0.005, 0.009, 0.012).mul(flat)).mul(float(1).sub(foam));
  const mesh = new THREE.Mesh(g, m); mesh.name = 'river'; mesh.onBeforeRender = lying.follow; mesh.receiveShadow = true; mesh.position.y = LOW; mesh.frustumCulled = false;
  return { mesh, set(y) { mesh.position.y = WATER.y = y; high.value = y - LOW; }, end() { WATER.y = null; g.dispose(); m.dispose(); } };
}
