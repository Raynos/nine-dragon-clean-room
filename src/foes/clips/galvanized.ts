// Two strips in one sheet, in the parts' own coordinates. Below, the little
// facets of hot-dipped zinc. Above, Ho's molded yellow helmet. Each sample
// carries a fourth channel so the two parts share a shader and two reads.
import * as THREE from 'three/webgpu';
import { dot, mix, normalMap, smoothstep, step, texture, uniform, uv, vec2, vec3 } from 'three/tsl';
import { workwear } from '../../look/light/workwear';
import { rng } from '../../look/rng';
import { helmetMark } from './helmet-mark';
import { helmetRain } from './helmet-rain';

const W = 512, H = 128;
let kept: THREE.MeshStandardNodeMaterial | undefined;
export function finish(): THREE.MeshStandardNodeMaterial {
  if (kept) return kept;
  const random = rng(877), count = W * H * 2;
  const pigment = new Uint8ClampedArray(count * 4), form = new Uint8ClampedArray(count * 4);
  const grain = new Float32Array(W * H), wear = new Float32Array(count), cut = new Float32Array(count);
  const at = (x: number, y: number) => y * W + (x & (W - 1));
  // Crystals meet along flat edges. Each takes the light at a slightly
  // different angle. No galvanizing on the plastic.
  for (let j = 0; j < 6200; j++) {
    const x = random.int(0, W - 1), y = random.int(0, H - 1), span = random.int(1, 4);
    const lean = random.range(-1, 1), value = random() + random() - 1;
    for (let v = -span; v <= span; v++) {
      if (v + y < 0 || v + y >= H) continue;
      const mid = x + v * lean, half = span - Math.abs(v) * .55;
      for (let u = Math.floor(mid - half); u <= mid + half; u++) grain[at(u, y + v)] = value;
    }
  }
  // Patches of oxide and hand wear cross the individual facets.
  for (let j = 0; j < 510; j++) {
    const x = random.int(0, W - 1), y = random.int(0, H * 2 - 1);
    const w = random.int(3, 26), h = random.int(3, 22), a = random.range(-.7, 1);
    for (let v = -h; v <= h; v++) {
      if (v + y < 0 || v + y >= H * 2) continue;
      for (let u = -w; u <= w; u++) {
        const weight = 1 - u * u / (w * w) - v * v / (h * h);
        if (weight > 0) wear[at(x + u, y + v)] += a * weight * weight;
      }
    }
  }
  // Groups of parallel scratches where the pail was dragged past a rail.
  // Its base is worn. The borrowed helmet has fewer, shorter scrapes.
  for (let j = 0; j < 155; j++) {
    const zinc = j < 120, x = random() * W, y = zinc ? random() ** 1.6 * H : H + random() * H;
    const slope = random.range(-.7, .7), length = random.int(4, zinc ? 45 : 26);
    for (let k = 0; k < 3; k++) {
      const sx = x + random.range(-7, 7), sy = y + random.range(-3, 3), strength = random.range(.25, 1);
      for (let i = 0; i < length; i++) {
        const cy = sy + i * slope + .0015 * i * i, u = Math.floor(sx) + i;
        for (let v = Math.floor(cy); v < cy + 1; v++) {
          if (v < 0 || v >= 2 * H) continue;
          cut[at(u, v)] += strength * (1 - Math.abs(v - cy)) * Math.min(1, i / 5, (length - i) / 5);
        }
      }
    }
  }
  for (let i = 0; i < count; i++) {
    const j = i * 4, zinc = i < W * H, y = (Math.floor(i / W) % H) / H;
    const a = grain[i] ?? 0, dust = wear[i], nick = cut[i], noise = random() + random() - 1;
    const edge = Math.max(0, 1 - y * (zinc ? 6 : 9)), rub = edge * (.65 + dust * .35 + noise * .4);
    if (zinc) {
      const value = 155 + 37 * a + 14 * noise - 20 * dust + 45 * nick - 49 * rub;
      pigment[j] = value - 9 + 10 * rub; pigment[j + 1] = value; pigment[j + 2] = value + 7 - 21 * rub;
      pigment[j + 3] = 105 + 24 * a + dust * 35 + 38 * rub - 50 * nick;
      form[j + 3] = 154 + 37 * a - 50 * dust - 45 * rub + 66 * nick;
    } else {
      const value = 1 + noise * .025 - dust * .055 - nick * .23 - rub * .23;
      pigment[j] = 202 * value; pigment[j + 1] = 106 * value; pigment[j + 2] = 4 + 14 * nick;
      pigment[j + 3] = 87 + dust * 23 + nick * 61 + rub * 42;
      form[j + 3] = 0;
    }
    form[j] = 128 + a * 11 + noise * 3 + ((cut[i + 1] ?? 0) - nick) * 21;
    form[j + 1] = 128 + (grain[i + 1] ?? 0) * 8 + ((cut[i + W] ?? 0) - nick) * 34;
    form[j + 2] = 255;
  }
  helmetMark(pigment, form);
  helmetRain(form);
  const sheet = (bytes: Uint8ClampedArray, name: string) => {
    const map = new THREE.DataTexture(new Uint8Array(bytes.buffer), W, H * 2);
    map.name = name; map.wrapS = THREE.RepeatWrapping; map.generateMipmaps = true;
    map.minFilter = THREE.LinearMipmapLinearFilter; map.magFilter = THREE.LinearFilter; map.needsUpdate = true;
    return texture(map);
  };
  const paint = sheet(pigment, 'Inspection, linear colour and roughness'), slope = sheet(form, 'Inspection, normal and metalness');
  const m = kept = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide });
  m.name = 'Galvanized pail and hard hat';
  const cap = step(.5, uv().y), wet = uniform(0).onObjectUpdate(({ object }) => workwear(object)?.shell ?? 0);
  const drops = vec2(slope.b, slope.a).sub(128 / 255).mul(2);
  const film = wet.mul(cap), rim = smoothstep(.01, .42, dot(drops, drops)).mul(film);
  // The lower meniscus focuses a little of the light from above.
  const fall = rim.mul(drops.y.mul(.53).add(.14));
  m.colorNode = paint.rgb.mul(fall.oneMinus());
  m.roughnessNode = mix(paint.a.mul(film.mul(.18).oneMinus()), .11, rim);
  m.normalNode = normalMap(vec3(slope.rg.add(drops.mul(film).mul(.57)), mix(slope.b, 1, cap)));
  m.metalnessNode = slope.a.mul(cap.oneMinus());
  return m;
}
