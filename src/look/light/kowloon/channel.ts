import { mx_noise_float } from 'three/tsl';
import { abs, dot, exp, length, max, mix, pow, smoothstep, vec2, vec3 } from '../../tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
export interface Weather {
  sun: N; air: N; sky: N; glow: N; rain: N; lamps: N; strike: N;
}

/** Same grazing light and wind on either side of each coastline.
 * Only the open water in the dome continues past the survey. */
export function channel(w: Weather, ray: N, point: N, distance: N, elevation: N, wet: N, width: N) {
  const toward = max(0,dot(ray,w.sun));
  const wetAir = wet.mul(.86).add(1).mul(elevation.mul(.17).oneMinus());
  const clarity = exp(distance.mul(wetAir).div(-5450)).toVar('ridgeAir');
  const rim = pow(toward, 6).mul(.41).add(pow(toward, 74).mul(.96));
  // Near a headland the ray runs through shaded air. Across an open
  // channel, scattered light comes to dominate the colour of the sea.
  const open = smoothstep(1600, 15100, distance);
  const scattering = open.mul(.74).add(smoothstep(65, 730, point.y).mul(.15));
  const haze = mix(w.air.mul(.65), w.sky.mul(.88), scattering)
    .add(w.glow.mul(rim).mul(open.mul(.72).add(.49)))
    .add(vec3(.19,.29,.53).mul(w.strike.w).mul(open.mul(.26).add(.12)));
  const along = vec2(-.63,.78);
  const crossing = vec2(dot(point.xz,along),dot(point.xz,vec2(.78,.63)));
  const wake = mx_noise_float(crossing.mul(vec2(.006,.031))) as N;
  const chop = (mx_noise_float(point.xz.mul(vec2(.019,.062))) as N).mul(smoothstep(190,24,width));
  const ripple = wake.add(chop.mul(.68)).mul(wet.mul(.28).oneMinus());
  const flash = abs(ray.x.mul(w.sun.z).sub(ray.z.mul(w.sun.x)));
  const glint = smoothstep(.19,.006,flash.add(ripple.mul(.057))).mul(pow(toward, 20));
  const sun = w.glow.mul(glint).mul(ripple.mul(.85).add(.73).max(0));
  const sea = w.air.mul(vec3(.27,.41,.5)).mul(ripple.mul(.26).add(1)).add(sun);
  const shore = mix(sea,w.air.mul(.167),smoothstep(3700,2540,length(point.xz))).toVar('jadeChannel');
  return { haze, clarity, shore };
}
