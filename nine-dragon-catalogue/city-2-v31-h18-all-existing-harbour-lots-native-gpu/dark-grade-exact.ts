import {Fn,clamp,dot,float,length,max,mix,pow,screenUV,smoothstep,vec2,vec3} from './source/src/look/tsl';
type N = any;
const LUMA = vec3(.2126, .7152, .0722);
/** the ACES fit, one channel or three */
const film = (x: N): N => clamp(x.mul(x.mul(2.51).add(.03)).div(x.mul(x.mul(2.43).add(.59)).add(.14)), 0, 1);

/** Light to picture. `tone` holds the numbers above as uniforms, so that a place may lean them. */
export function darkGrade(light: N, tone: Record<'contrast' | 'saturation' | 'corners' | 'shadow' | 'light', N>): N {
  return Fn(() => {
    const c = light.mul(.62).toVar();
    const peak = max(c.r, max(c.g, c.b));
    c.assign(mix(film(c), c.mul(film(peak).div(max(peak, 1e-4))), .6));
    // contrast by brightness in the darks, so that a dark red stays red and does not go magenta
    const l = dot(c, LUMA), each = c.mul(c).mul(c.mul(-2).add(3)), all = c.mul(l.mul(l.mul(-2).add(3)));
    c.assign(mix(c, mix(all, each, smoothstep(.16, .42, l)), tone.contrast));
    const now = dot(c, LUMA).toVar();
    c.assign(mix(vec3(now), c, tone.saturation));
    c.mulAssign(mix(tone.shadow, tone.light, smoothstep(.02, .42, now)));
    c.mulAssign(max(now.sub(.66), 0).add(1));
    const r = length(screenUV.sub(.5).mul(vec2(1.05, .95)));
    c.mulAssign(float(1).sub(smoothstep(.32, .86, r).mul(tone.corners)));
    return pow(clamp(c, 0, 1), vec3(1 / 2.2));
  })();
}

