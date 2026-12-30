// Water seeks the low corner of each settled slab. Work in the same
// tangent coordinates as the scan so the relief and the cast light
// break together, even on the narrow strip between two brass lines.
import { If } from 'three/tsl';
import { Fn, dot, floor, fract, fwidth, hash, length, max, min, mix, smoothstep, step, vec2, vec3 } from '../tsl';
import { ROWS, REPEAT } from './flagstones';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
export function settlement(uv: N, slab: N, grain: N, wet: N) {
  const metres = uv.mul(REPEAT);
  const pixel = length(fwidth(metres));
  const repeatY = floor(metres.y.sub(ROWS[0].from).div(REPEAT));
  const y = metres.y.sub(repeatY.mul(REPEAT));
  const b = step(ROWS[1].from,y), c = step(ROWS[2].from,y);
  const select = (x: N,y: N,z: N): N => mix(mix(x,y,b),z,c);
  const edges = (i: 0|1|2) => {
    const [x,y,z] = ROWS[i].joints;
    return vec3(x,y,z);
  };
  const cuts = select(edges(0),edges(1),edges(2));
  const r0 = select(ROWS[0].from,ROWS[1].from,ROWS[2].from);
  const r1 = select(ROWS[0].to,ROWS[1].to,ROWS[2].to);
  const repeatX = floor(metres.x.sub(cuts.x).div(REPEAT));
  const x = metres.x.sub(repeatX.mul(REPEAT));
  const d = step(cuts.y,x), e = step(cuts.z,x);
  const left = mix(mix(cuts.x,cuts.y,d),cuts.z,e);
  const right = mix(mix(cuts.y,cuts.z,d),cuts.x.add(REPEAT),e);
  const a = vec2(x.sub(left),y.sub(r0)), z = vec2(right.sub(x),r1.sub(y));
  const local = a.sub(z).mul(.5);
  const edge = min(min(a.x,a.y),min(z.x,z.y));
  const joint = smoothstep(pixel.mul(.24).add(.056),.006,edge);
  const resolved = smoothstep(.47,.09,pixel).mul(slab);
  // Whole-course indices stay continuous over either texture seam.
  const col = repeatX.mul(3).add(d).add(e), row = repeatY.mul(3).add(b).add(c);
  const id = dot(vec2(col,row).add(2048),vec2(1,3023));
  const slope = vec2(hash(id),hash(id.add(657))).sub(.5).mul(resolved).toVar('slabDownhill');
  const wear = hash(id.add(1951)).sub(.5).mul(resolved);
  const trough = dot(slope,local).mul(1.53).add(wear.mul(.29));
  const dip = joint.mul(.22).add(grain.sub(.5).mul(.25)).mul(resolved);
  const crown = resolved.mul(.075).sub(trough).sub(dip).toVar('puddleCrown');
  const finish = wear.mul(.69).add(crown.mul(.42)).add(resolved.mul(wet.oneMinus()).mul(.08));
  return { crown, finish, pixel, tilt: slope.mul(.039) };
}

// A short circular wave in water that can take the imprint. Its centre
// stays fixed on the ground while the camera moves. A second crest runs
// behind the first. Widen the filter as the ring shrinks on the screen.
export function drops(xz: N, pixel: N, seconds: N, supply: N): N {
  return Fn(() => {
    const tilt = vec2(0).toVar();
    If(pixel.lessThan(.046).and(supply.greaterThan(.035)), () => {
      // One centre per 58 cm cell. Leave 20 cm on every side for
      // the wave to die out before the next piece of water starts.
      const grid = xz.mul(1/.58).toVar('rainCell');
      const id = dot(floor(grid).add(1436),vec2(1,3061));
      const seed = hash(id);
      const beat = seconds.mul(seed.mul(.76).add(1.27)).add(seed.mul(29));
      const strike = hash(id.add(floor(beat).mul(89)));
      const at = fract(vec2(1,213).mul(strike)).sub(.5).mul(.31);
      const delta = fract(grid).sub(.5).sub(at).mul(.58);
      const d = max(length(delta),.001);
      const age = fract(beat);
      const r = age.mul(.193).add(.008).toVar('rainFront');
      const relative = d.sub(r).div(max(.016,pixel.mul(.84))).toVar();
      const ring = (q: N) => q.mul(q.mul(q).oneMinus().max(0));
      const wave = ring(relative).sub(ring(relative.add(1.85)).mul(.68));
      const active = smoothstep(0,.045,age).mul(smoothstep(.76,.104,age));
      const resolve = smoothstep(.046,.007,pixel);
      tilt.assign(delta.mul(wave.mul(supply).mul(active).mul(resolve).mul(.56).div(d)));
    });
    return tilt;
  })();
}
