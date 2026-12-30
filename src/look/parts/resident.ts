// The neighbours perform behind the glass but in front of the painted
// room. See tools/look/neighbours.mjs for the poses and packed channels.
import type * as THREE from 'three/webgpu';
import { If } from 'three/tsl';
import { Fn, clamp, dFdx, dFdy, floor, fract, min, mix, sin, smoothstep, step, texture, vec2, vec3 } from '../tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;

export function resident(sheet: THREE.Texture, room: N, home: N, from: N, dir: N, wall: N, width: N, time: N): N {
  return Fn(() => {
    // Intersection with a vertical plane 45 to 86 cm behind the glass.
    // Keep texture derivatives out of branches and clear of frame cuts.
    const result = vec3(room).toVar(), depth = home.z.mul(.41).add(.45);
    const point = from.xy.add(dir.xy.mul(depth.div(dir.z)));
    const scale = vec2(1 / 1.2, 1 / 1.4);
    const frame = point.mul(scale).div(12);
    const dx = dFdx(frame).toVar(), dy = dFdy(frame).toVar();
    If(home.y.greaterThan(.001).and(wall.greaterThan(depth)), () => {
      const centre = width.sub(.5).mul(home.y).add(.25);
      const face = step(.5,home.y).mul(-2).add(1);
      const phase = home.w.mul(6.283), cycle = time.mul(home.x.mul(.35).add(.31)).add(phase);
      const breath = sin(time.mul(home.z.mul(.6).add(1.15)).add(phase)).mul(.006);
      const relative = vec2(point.x.sub(centre).mul(face), point.y.add(.26).sub(breath));
      const at = relative.mul(scale).add(vec2(.5,0));
      const side = min(at.x, at.x.oneMinus());
      const inside = min(side, min(at.y, at.y.oneMinus()));
      If(inside.greaterThan(0), () => {
        const local = clamp(at, .023, .977);
        const actor = floor(home.z.mul(5.999));
        const pose = sin(cycle).mul(11.5).add(11.5);
        const first = floor(pose);
        const sample = (n: N): N => {
          const tile = vec2(n.mod(12), actor.mul(2).add(floor(n.div(12))));
          return texture(sheet, tile.add(local).div(12)).grad(dx,dy).rgb;
        };
        const pixel = mix(sample(first), sample(min(first.add(1), 23)), fract(pose));
        // ETC1S shares one palette across a block. A dark sleeve must
        // stay opaque when a bright wrist falls in the same block.
        const cover = smoothstep(.065,.64,pixel.r).mul(smoothstep(0, .04, inside));
        const light = pixel.g.mul(pixel.g), skin = smoothstep(.14,.82,pixel.b);
        const fabric = mix(vec3(.076,.116,.122), vec3(.148,.065,.032), home.x);
        const hue = mix(fabric, vec3(.37,.172,.074), skin);
        const rim = vec3(.44,.204,.062).mul(smoothstep(.49,.95,pixel.g));
        result.assign(mix(result, hue.mul(light.add(.025)).add(rim), cover));
      });
    });
    return result;
  })();
}
