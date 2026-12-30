// A street face shares one draw with its clothes. Reuse the visible lamps'
// combined direction from CityLightNode, once, after the last light.
// A TSL function on the material also enters its shader cache key.
import { type Material, Vector3, Vector4 } from 'three/webgpu';
import { If, diffuseColor, positionViewDirection, uniform } from 'three/tsl';
import { Fn, abs, attribute, cameraViewMatrix, dot, fwidth, length, max, mix, normalView, normalViewGeometry, positionGeometry, smoothstep, vec3, vec4 } from '../look/tsl';
import { onStreet } from '../hero/cloth-light';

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

// Repeat the broad light at the material change. A face in the second row
// should not go cold the moment it is too small to show pores.
const paper = uniform(new Vector3()).onObjectUpdate(({ scene, object }) => onStreet(scene, object).light);
const axis = uniform(new Vector4()).onObjectUpdate(({ scene, object }) => onStreet(scene, object).axis);
const burst = uniform(new Vector3()).onObjectUpdate(({ scene, object }) => onStreet(scene, object).burst);
const source = uniform(new Vector3()).onObjectUpdate(({ scene, object }) => onStreet(scene, object).source);

export function catchesLight(m: Material & { emissiveNode: N; colorNode: N }, over: N): void {
  // Change the pigment under the cornea. The reflection stays at the
  // surface and does not shrink with the pupil.
  const eye = smoothstep(.53, .43, abs(attribute('mat', 'float').sub(6)));
  const r = length(attribute('uv1', 'vec2'));
  const radius = axis.w.mul(-.073).add(.259);
  const blur = fwidth(r).mul(.55).add(.008);
  const pupil = smoothstep(radius.add(blur), radius.sub(blur), r).mul(eye).mul(smoothstep(.16, .055, blur));
  m.colorNode = mix(m.colorNode, vec3(.001, .001, .002), pupil);
  const spill = Fn(() => {
    const result = vec3(0).toVar('streetLight');
    If(paper.x.add(burst.x).add(burst.y).add(burst.z).greaterThan(.001), () => {
      const kind: N = attribute('mat', 'float');
      const face = smoothstep(.51, .38, abs(kind.sub(10)));
      const skin = face.add(smoothstep(.51, .38, abs(kind.sub(5))));
      const eye = smoothstep(.51, .38, abs(kind.sub(6)));
      const cloth = smoothstep(1.5, 1.1, kind);
      const under = smoothstep(over.y.sub(.09), over.y.add(.14), positionGeometry.y).mul(over.x);
      const turn = abs(dot(normalView, positionViewDirection)).oneMinus().clamp(0, 1);
      const dye = (diffuseColor as N).rgb, reach = vec3(.31, .16, .078).mul(skin);
      const from = (dir: N, light: N, peak: number): N => {
        const ray = cameraViewMatrix.mul(vec4(dir, 0)).xyz;
        const side = dot(normalView, ray);
        const soft = max(vec3(side).add(reach), 0).div(reach.add(1));
        const diffuse = dye.mul(soft.add(.045)).mul(.54);
        const rim = turn.mul(turn).mul(smoothstep(-.33, .61, side));
        const edge = cloth.mul(.064).add(skin.mul(.025)).add(.015).mul(rim);
        const mirror = side.mul(dot(normalView, positionViewDirection)).mul(2).sub(dot(positionViewDirection, ray));
        const glint = smoothstep(.89, 1, mirror).mul(side.max(0)).mul(skin.mul(.024).add(eye.mul(.35)));
        const shade = under.mul(smoothstep(.08, .9, dir.y)).oneMinus();
        return light.mul(peak).mul(diffuse.add(edge).add(glint)).mul(shade);
      };
      result.assign(from(axis.xyz, paper, .63).add(from(source, burst, .77)));
    });
    return result;
  })();
  m.emissiveNode = m.emissiveNode.add(spill);
}
