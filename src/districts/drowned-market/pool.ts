// The water on the hall's floor in the open city: black, and broken into many fine strokes by ripples, so that every neon sign, tank and lamp lies in it
// as a long trail with black gaps. Mission 4 has a mirror for that and the city has none (src/look/water.ts). What stands between is not asked.
import * as THREE from 'three/webgpu';
import { cameraPosition, float, length, positionWorld, smoothstep, texture, time, vec2, vec3 } from 'three/tsl';
import { bakeNoise } from '../../look/noise';
import type { Lamp } from '../../look/parts/shape';
import { lampsIn, swell } from '../../look/water';

type N = any; // eslint-disable-line @typescript-eslint/no-explicit-any
/** what of the hall's lamps lies in the water: a sign as a ladder of lights from its foot to its top, so that its trail runs down to his feet; the tanks thin and dim, for there are twenty */
function lying(lamps: readonly Lamp[]): Lamp[] {
  return lamps.filter((l) => l.kind !== 'room' && l.at[1] < 9 && Math.hypot(l.at[0], l.at[2]) < 31).flatMap((l): Lamp[] => {
    const [r, g] = l.colour, [x, y, z] = l.at;
    if (l.kind === 'sign' && y > 5 && l.power > 30) return [1.6, 3.2, 4.9, y].map((at) => ({ ...l, at: [x, at, z] }));
    return [g > r * 2 ? { ...l, kind: 'lamp', power: l.power * .16 } : { ...l, power: l.power * 1.5 }];
  });
}
/** a round sheet of it, `r` metres wide each way, `y` above the hall's floor. `lamps`: the district's own; `zero`: where its middle is in the world */
export function pool(r: number, y: number, lamps: readonly Lamp[], zero: { x: number; y: number; z: number }, phone: boolean): THREE.Mesh {
  const g = new THREE.CircleGeometry(r, 32); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
  const seen = lampsIn(lying(lamps), { phone, zero, big: .55, many: phone ? 14 : 32 }), noise = bakeNoise(), p: N = (positionWorld as N).xz, t: N = time, far: N = length((cameraPosition as N).sub(positionWorld));
  // (two sheets of ripples that run through one another: seen flat they are level strokes, 0.1 to 0.6 m wide. Far off they are smaller than a point of the screen, and are left out)
  const a: N = texture(noise, p.mul(.31).add(vec2(t.mul(.011), t.mul(.007)))).r, b: N = texture(noise, p.mul(.83).sub(vec2(t.mul(.013), t.mul(-.019)))).r, near: N = smoothstep(40, 14, far);
  const lean: N = swell().add(vec2(a.sub(.5), b.sub(.5)).mul(near.mul(.075))).toVar(), stroke: N = smoothstep(.47, .6, a.mul(.5).add(b.mul(.5))).mul(1.35).add(.05).mul(near).add(float(1).sub(near).mul(.55));
  const m = new THREE.MeshBasicNodeMaterial({ fog: false }); m.colorNode = vec3(.0012, .0034, .0044).mul(b.mul(1.4).add(.4)).add(seen.light(lean).mul(stroke));
  const mesh = new THREE.Mesh(g, m); mesh.name = 'market water'; mesh.onBeforeRender = seen.follow; return mesh;
}
