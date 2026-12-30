// Boot leather wears differently from the rest of the harness. The toe
// and heel are burnished and nicked. The tread has a relief map shared
// with the mark that actually comes off on wet paving.
import { bootPrint } from '../look/light/boot-print';
import { abs, attribute, float, fwidth, mix, positionGeometry, sin, smoothstep, uv, vec2, vec3 } from '../look/tsl';

type N = any;
export function bootSurface(kind: N, grain: N) {
  const seam = attribute('uv1', 'vec2');
  const rubber = smoothstep(.53, .45, abs(kind.sub(8))).mul(smoothstep(2, 3, seam.y));
  const upper = smoothstep(.53, .45, abs(kind.sub(2))).mul(smoothstep(155, 159, seam.y));
  const q = vec2(seam.x.sub(1).div(.75), seam.y.sub(4));
  const contact = rubber.mul(smoothstep(.034, .015, positionGeometry.y));
  const tread = bootPrint(q, float(1)).mul(contact);
  const rubberRise = tread.mul(.0027);
  const z = uv().y.div(1.69);
  const cap = smoothstep(3.37, 3.85, seam.x);
  const heel = smoothstep(-.008, -.03, z);
  const wax = cap.mul(.91).add(heel.mul(.88)).add(.23).mul(upper).clamp(0, 1);
  // The edge turns under between the parallel rows of toe stitching.
  // Reduce detail before the last pixels on the phone fill with stripes.
  const line = seam.x.sub(2.8).abs();
  const join = smoothstep(.36, .05, line).mul(smoothstep(1, .22, fwidth(line))).mul(upper);
  const edge = smoothstep(.48, .13, abs(line.sub(.52))).mul(upper);
  // Thin cuts take the wax off in streaks. Keep the wider flecks of
  // natural colour much closer to the tanned hide beneath.
  const nick = sin(z.mul(421).add(seam.y.mul(.79)).add(grain.mul(3.8)));
  const nicked = smoothstep(.41, .09, abs(nick)).mul(smoothstep(.53, .77, grain));
  const rub = nicked.add(grain.mul(.39)).mul(wax).mul(smoothstep(.014, .002, fwidth(z)));
  return {
    wax, height: rubberRise.sub(join.mul(.0015)).add(edge.mul(.00047)),
    // A trace of light from the road remains on the worn faces of the
    // raised blocks. Keep the channels between them in deep shadow.
    returnLight: vec3(.021, .018, .014).mul(tread).mul(grain.add(.54)),
    dye(base: N): N {
      const leather = base.mul(wax.mul(-.27).add(1)).mul(join.mul(-.57).add(1));
      const worn = leather.add(vec3(.027, .015, .009).mul(rub)).add(vec3(.024, .014, .009).mul(edge));
      const sole = vec3(.012, .011, .01).add(vec3(.052, .047, .038).mul(tread).mul(grain.add(.47)));
      return mix(worn, sole, contact);
    },
  };
}
