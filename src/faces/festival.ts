// A fitted head has several meshes, sometimes under extra eye or hair
// pivots. Trace from the same body for all of them. Even a change of
// head in mid-flash must keep the same cover and pupil reflex.
import { type Object3D, Vector3, Vector4 } from 'three/webgpu';
import { onStreet } from '../hero/cloth-light';
import { own, type Face } from './own';
import { t, type N } from './tsl';

interface Drawn { scene: object | null; object: Object3D | null }
export function festivalAt({ scene, object }: Drawn): ReturnType<typeof onStreet> {
  const face = object?.userData.face as Face | undefined;
  return onStreet(scene, face?.group ?? null);
}

const axis = t.uniform(new Vector4(0, 0, 0, 0)).onObjectUpdate((o: Drawn) => festivalAt(o).axis);
const paper = t.uniform(new Vector3()).onObjectUpdate((o: Drawn) => festivalAt(o).light);
const source = t.uniform(new Vector3()).onObjectUpdate((o: Drawn) => festivalAt(o).source);
const burst = t.uniform(new Vector3()).onObjectUpdate((o: Drawn) => festivalAt(o).burst);
const brim = own(0, ({ look }) => look.hat ? .92 : look.cap ? .64 : 0);
export const squeeze = axis.w;

/** A broad paper shade and the much briefer light of a bursting shell.
 * Keep their directions apart. Red diffuses further around the nose and
 * jaw. The hair reflects across a lock, the eye from its curved surface. */
export function festival(part: 'skin' | 'hair' | 'eyes', along?: N): N {
  const { diffuseColor, normalView, positionViewDirection: view, dot, abs, smoothstep, max, vec3 } = t;
  return t.Fn(() => {
    const result = vec3(0).toVar('festival');
    t.If(paper.x.add(burst.x).add(burst.y).add(burst.z).greaterThan(.001), () => {
      const n = normalView, angle = dot(n, view), edge = abs(angle).oneMinus().clamp(0, 1);
      const from = (dir: N, light: N, power: number): N => {
        const ray = t.cameraViewMatrix.mul(t.vec4(dir, 0)).xyz;
        const side = dot(n, ray), front = max(side, 0);
        const rim = edge.mul(edge).mul(smoothstep(-.31, .57, side));
        const mirror = side.mul(angle).mul(2).sub(dot(view, ray));
        const open = brim.mul(smoothstep(.11, .66, dir.y)).oneMinus();
        let value: N;
        if (part === 'hair') {
          const band = smoothstep(.46, .02, abs(dot(ray.add(view), along)));
          const sheen = band.mul(.023).mul(smoothstep(-.2, .5, side));
          value = diffuseColor.rgb.mul(front.mul(.45)).add(rim.mul(.038)).add(sheen);
        } else if (part === 'eyes') {
          const glint = smoothstep(.976, .999, mirror).mul(front).mul(1.12);
          value = diffuseColor.rgb.mul(front.mul(.39)).add(glint);
        } else {
          const reach = vec3(.3, .16, .078);
          const wrapped = max(vec3(side).add(reach), 0).div(reach.add(1));
          const glint = smoothstep(.89, .999, mirror).mul(front).mul(.024);
          value = diffuseColor.rgb.mul(wrapped.add(.042)).mul(.51).add(rim.mul(.028)).add(glint);
        }
        return light.mul(power).mul(open).mul(value);
      };
      result.assign(from(axis.xyz, paper, .63).add(from(source, burst, .77)));
    });
    return result;
  })();
}
