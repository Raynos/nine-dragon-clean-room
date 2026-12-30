// A street face shares one draw with its clothes. Reuse the visible lamps'
// combined direction from CityLightNode, once, after the last light.
// A TSL function on the material also enters its shader cache key.
import type { Material } from 'three/webgpu';
import { If, diffuseColor, positionViewDirection } from 'three/tsl';
import { Fn, abs, attribute, cameraViewMatrix, dot, length, max, mix, normalView, normalViewGeometry, positionGeometry, smoothstep, vec3, vec4 } from '../look/tsl';

// TSL's result width depends on its inputs, see look/tsl.ts.
type N = any;

export function scatters(m: Material): void {
  (m as Material & { scatterNode: N }).scatterNode = Fn(([from]: N[]) => {
    const kind: N = attribute('mat', 'float'), uv: N = attribute('uv1', 'vec2');
    const eye = abs(kind.sub(6)).lessThan(.5), face = abs(kind.sub(10)).lessThan(.5);
    const result = vec3(0).toVar('streetScatter');
    If(eye.or(face).and(from.w.greaterThan(.001)), () => {
      // Equal lamps on opposite sides cancel the extra directional response.
      const amount = length(from.xyz), k = amount.div(from.w.add(.001)).mul(amount.div(amount.add(.74)));
      const L = cameraViewMatrix.mul(vec4(from.xyz.div(max(amount, .0001)), 0)).xyz;
      const B = L.add(positionViewDirection), H = B.div(max(length(B), .0001));
      const front = dot(normalView, L), broad = dot(normalViewGeometry, L);
      If(face, () => {
        // Wrap at the edge of direct illumination and across sharp changes
        // of surface relief. Red travels furthest under the skin.
        const reach = vec3(.23, .11, .057);
        const bent = mix(vec3(front), vec3(broad), vec3(.76, .54, .34));
        const soft = max(bent.add(reach), 0).div(reach.add(1));
        const flesh = max(soft.sub(max(front, 0)), 0).mul((diffuseColor as N).rgb);
        // Ears have a single painted UV at the edge of the map. No glow
        // in the mouth or on the back of the skull.
        const ear = smoothstep(.06, .074, abs(positionGeometry.x)).mul(smoothstep(.02, .006, uv.x));
        const through = ear.mul(smoothstep(-.1, -.77, broad));
        result.assign(flesh.mul(.47).add(vec3(.105, .019, .009).mul(through)).mul(k));
      }).Else(() => {
        // Corneal reflection on the lamp side. The iris catches a faint
        // crescent just inside its opposite rim as the gaze turns.
        const r = length(uv);
        const cornea = smoothstep(.985, .9995, dot(normalView, H)).mul(smoothstep(-.25, .24, front));
        const rim = smoothstep(.23, .367, r).mul(smoothstep(.51, .422, r));
        const arc = rim.mul(smoothstep(.012, .27, dot(uv, L.xy).negate()));
        result.assign(vec3(.127, .064, .019).mul(arc).add(vec3(1.08, .94, .79).mul(cornea)).mul(k));
      });
    });
    return result;
  });
}
