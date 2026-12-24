// The drops of the rain garden: each comes loose under the terrace, falls as fast as a drop falls, and makes its ring on the water of its jar the moment one hears the note. Every kind is one draw.
import * as THREE from 'three/webgpu';
import { over, waterOf } from './jars';
import { JARS } from './where';

const G = 9.81, /** s a ring lasts */ LASTS = 1.7;
/** Where drop `i` is at a time: the height it has fallen to, or how long its ring has been there; and how many have landed so far */
export function drop(i: number, t: number): { y: number | null; ring: number | null; landed: number } {
  const j = JARS[i]!, top = over(j.x, j.z) - .8, low = waterOf(j), falls = Math.sqrt(2 * (top - low) / G), q = t / j.every + i * .37, n = Math.floor(q), s = (q - n) * j.every;
  return { y: s < falls ? top - G * s * s / 2 : null, ring: s >= falls && s < falls + LASTS ? s - falls : null, landed: n + (s >= falls ? 1 : 0) };
}
export function drops(rings: (jar: number) => void): { group: THREE.Group; draw(dt: number): void; end(): void } {
  const group = new THREE.Group(), n = JARS.length, paint = new THREE.MeshStandardNodeMaterial({ color: 0xd6e6ee, emissive: 0xa9c4d0, emissiveIntensity: .4, roughness: .15 }), shapes = [new THREE.SphereGeometry(1, 7, 6), new THREE.TorusGeometry(1, .035, 4, 28).rotateX(Math.PI / 2)] as const;
  const many = (g: THREE.BufferGeometry, k: number): THREE.InstancedMesh => { const q = new THREE.InstancedMesh(g, paint, k); q.frustumCulled = false; group.add(q); return q; }, fall = many(shapes[0], n), ring = many(shapes[1], n * 2), m = new THREE.Matrix4(), was = JARS.map((_, i) => drop(i, 0).landed); let t = 0;
  const draw = (dt: number): void => {
    t += dt; JARS.forEach((j, i) => {
      const { y, ring: age, landed } = drop(i, t); if (landed > was[i]!) { was[i] = landed; rings(i); }
      // (a drop that falls is a streak, the longer the faster it is)
      const long = y === null ? 0 : .04 + .02 * Math.sqrt(2 * G * Math.max(0, over(j.x, j.z) - .8 - y)); fall.setMatrixAt(i, y === null ? m.makeScale(0, 0, 0) : m.makeScale(.017, long, .017).setPosition(j.x, y + long, j.z));
      for (const k of [0, 1]) { const a = age === null ? -1 : age - k * .28, r = j.r * .66 * Math.min(1, a / 1.3), thin = Math.max(0, 1 - a / LASTS); ring.setMatrixAt(i * 2 + k, a <= 0 ? m.makeScale(0, 0, 0) : m.makeScale(r, .5 * thin, r).setPosition(j.x, waterOf(j) + .012, j.z)); }
    });
    fall.instanceMatrix.needsUpdate = ring.instanceMatrix.needsUpdate = true;
  };
  draw(0); return { group, draw, end() { paint.dispose(); for (const g of shapes) g.dispose(); fall.dispose(); ring.dispose(); } };
}
/** the note of a jar: a hollow ring that dies away slowly, and the small plop it begins with */
export function sings(ctx: BaseAudioContext, to: AudioNode, note: number, loud: number): number {
  const t = ctx.currentTime + .01, part = (f: number, f1: number, share: number, long: number): void => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f1, t + long); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud * share, t + .006); g.gain.exponentialRampToValueAtTime(loud * share * .001, t + long); o.connect(g); g.connect(to); o.start(t); o.stop(t + long + .02); };
  part(note, note, 1, 3.2); part(note * 2.01, note * 2, .3, 1.8); part(note * 2.74, note * 2.73, .16, 1); part(note * 5.1, note * 5, .06, .35); part(760, 1500, .35, .06); return t + 3.3;
}
