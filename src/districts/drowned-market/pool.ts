// The water on the hall's floor in the open city: black, and never quite still, so that every lamp lies in it as a long broken streak. Mission 4
// has a mirror for that and the city has none. Lit like a wall it went pale all over, under a hundred lamps at once: so no light falls on it, and
// for the lamps nearest to the hall's floor it is reckoned where they would be seen in it. What stands between is not asked: only near ones count.
import * as THREE from 'three/webgpu';
import { Fn, Loop, cameraPosition, clamp, dot, exp, float, length, max, normalize, positionWorld, pow, reflect, sin, smoothstep, time, uniformArray, vec2, vec3 } from 'three/tsl';
import type { Lamp } from '../../look/parts/shape';

type N = any; // eslint-disable-line @typescript-eslint/no-explicit-any
/** the way a swell runs (x, z), its length (m), its pace and its height: the four of mirror.ts, so that it is the same water */
const SWELLS = [[0.8, 0.6, 1.9, 0.9, 1], [-0.5, 0.86, 1.1, 1.3, 0.7], [0.96, -0.28, 0.53, 1.9, 0.45], [-0.2, -0.98, 0.31, 2.6, 0.3]] as const;
/** how far the water leans by its biggest swell; how far off (m) the small ones are smoothed away before they glitter; how many lamps lie in it at a time (the nearest, as in Kitchen Line's shine.ts), and how far each one's streak reaches (m) */
const LEAN = 0.045, FAR = [45, 8] as const, MANY = { desk: 32, phone: 12 } as const, REACH = 60;
function material(places: THREE.Vector4[], tints: THREE.Vector4[]): THREE.MeshBasicNodeMaterial {
  const at: N = uniformArray(places), hue: N = uniformArray(tints), m = new THREE.MeshBasicNodeMaterial({ fog: false }), p: N = positionWorld;
  m.colorNode = Fn(() => {
    const off: N = length((cameraPosition as N).sub(p)), near: N = smoothstep(FAR[0], FAR[1], off), v: N = normalize((cameraPosition as N).sub(p)).toVar(), lean: N = vec2(0, 0).toVar();
    for (const [i, [x, z, long, pace, high]] of SWELLS.entries()) { const w: N = dot(p.xz, vec2(x, z)).div(long).mul(6.283).add((time as N).mul(pace)).add(sin(p.x.mul(0.31 / long).add(p.z.mul(0.23))).mul(2)); lean.addAssign(vec2(x, z).mul(sin(w).mul(high * LEAN)).mul(i < 2 ? near.mul(0.6).add(0.4) : near)); }
    // (the swell tips the picture up and down far more than it pushes it aside: that draws each lamp out toward him into bars, 4 to 7 m of them, and keeps it narrow)
    const ray: N = normalize(reflect(v.negate(), normalize(vec3(lean.x, 1, lean.y)))).toVar(), sum: N = vec3(0, 0, 0).toVar(), level: N = max(length(v.xz), 0.05), ahead: N = v.xz.negate().div(level), across: N = vec2(ahead.y.negate(), ahead.x), push: N = dot(lean, across).mul(0.22);
    const wide: N = float(0.03).sub(near.mul(0.014));
    (Loop as N)(places.length, ({ i }: { i: N }) => {
      const to: N = at.element(i).xyz.sub(p).toVar(), far: N = max(length(to), 0.4).toVar(), size: N = at.element(i).w.div(far), flatly: N = max(length(to.xz), 0.05), a: N = dot(to.xz, across).div(flatly).sub(push), u: N = ray.y.sub(to.y.div(far)), q: N = a.div(wide.add(size)), d: N = u.div(size.mul(1.6).add(0.085));
      sum.addAssign(hue.element(i).xyz.mul(exp(q.mul(q).add(d.mul(d)).negate()).add(exp(q.abs().mul(-0.6).sub(u.mul(u).mul(30))).mul(0.05))).mul(smoothstep(0, 0.2, dot(to.xz, ahead).div(flatly))).mul(smoothstep(REACH, REACH * 0.4, far)));
    });
    // (steep from above one sees into dark green water, flat along it everything lies in it)
    const flat: N = pow(float(1).sub(clamp(v.y, 0, 1)), 3);
    return vec3(0.0016, 0.0042, 0.005).add(vec3(0.004, 0.0105, 0.0125).mul(flat).mul(lean.x.add(lean.y).mul(5).add(1))).add(sum.mul(flat.mul(1.9).add(0.22)));
  })();
  return m;
}
/** a round sheet of it, `r` metres wide each way, `y` above the hall's floor. `lamps`: the district's own; `zero`: where its middle is in the world */
export function pool(r: number, y: number, lamps: readonly Lamp[], zero: { x: number; y: number; z: number }, phone: boolean): THREE.Mesh {
  const low = lamps.filter((l) => l.at[1] < 9 && Math.hypot(l.at[0], l.at[2]) < 31).map((l) => ({ x: l.at[0] + zero.x, y: l.at[1] + zero.y, z: l.at[2] + zero.z, hue: l.colour, much: Math.sqrt(l.power / 10), size: l.kind === 'sign' ? 0.21 : 0.1, /** (a sign or a tank is worth three times the way: the water is there for their colours) */ sign: l.kind === 'sign', off: 0 })), many = phone ? MANY.phone : MANY.desk;
  const places = Array.from({ length: many }, () => new THREE.Vector4(0, -999, 0, 0)), tints = Array.from({ length: many }, () => new THREE.Vector4()), was = new THREE.Vector3(0, 1e6, 0), eye = new THREE.Vector3();
  const g = new THREE.CircleGeometry(r, 32); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); const mesh = new THREE.Mesh(g, material(places, tints)); mesh.name = 'market water';
  // (chosen anew when the eye has gone a metre; the last of them fade out by themselves at the end of their reach)
  mesh.onBeforeRender = (_r, _s, camera) => {
    eye.setFromMatrixPosition(camera.matrixWorld); if (eye.distanceToSquared(was) < 1) return; was.copy(eye); for (const l of low) l.off = ((l.x - eye.x) ** 2 + (l.y - eye.y) ** 2 + (l.z - eye.z) ** 2) / (l.sign ? 9 : 1); low.sort((a, b) => a.off - b.off);
    for (const [i, at] of places.entries()) { const l = low[i]; if (l) { at.set(l.x, l.y, l.z, l.size); tints[i]!.set(l.hue[0] * l.much, l.hue[1] * l.much, l.hue[2] * l.much, 0); } }
  };
  return mesh;
}
