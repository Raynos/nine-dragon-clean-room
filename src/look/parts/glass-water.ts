// Rain on a vertical pane. Small beads stick. When two meet a run
// can overcome the contact line, drain, then wait for the next drop.
import type * as THREE from 'three/webgpu';
import { If } from 'three/tsl';
import { Fn, abs, clamp, floor, fract, fwidth, hash, max, min, mix, sin, smoothstep, step, vec2, vec4 } from '../tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;

/** Beads survive after a shower. Only the running drops require new rain. */
export function beadsAt(wet: number, rain: number): number {
  const t = Math.min(1,Math.max(0,(rain-.12)/.88));
  return t*t*(3-2*t)*Math.min(1,Math.max(0,wet));
}

/** Normalised distance from the lintel, including travel clear of the window.
 * The first part of the fall accelerates. The rest approaches terminal speed. */
export function lane(at: number, stop: number): number {
  const t = Math.min(1,(at%1)/stop);
  return 1.86 * t*t/(.24+.76*t);
}

export function waterTime(out: THREE.Vector4, secs: number, wet: number, rain: number): void {
  out.set(lane(secs/7.23,.81), lane(secs/9.87+.29,.71), lane(secs/6.67+.71,.88), beadsAt(wet,rain));
}

/** xy is the slope of the water, z the coverage, w the clearer trail.
 * Avoid both the cost and the aliasing once a bead is sub-pixel. */
export function glassWater(metres: N, size: N, seed: N, exposed: N, flow: N): N {
  return Fn(() => {
    const water = vec4(0).toVar();
    const scale = fwidth(metres).toVar();
    const pitch = max(scale.x,scale.y);
    const wet = smoothstep(.08,.72,exposed);
    const visible = smoothstep(.004,.014,pitch).oneMinus().mul(wet).toVar();
    If(visible.greaterThan(.005), () => {
      // A field of pinned beads. Each can move within its cell without
      // breaking across the edge. The two axes differ under its weight.
      const cell = metres.mul(vec2(57,51)).add(seed.mul(144)).toVar();
      const random = hash(floor(cell.x).add(floor(cell.y).mul(571))).toVar();
      const chance = fract(random.mul(157)).toVar();
      const scatter = fract(random.mul(vec2(13,23)));
      // A bead can fill its cell, or sit anywhere within it when small.
      const radius = random.mul(random).mul(.26).add(.05).mul(wet.mul(.58).add(.42)).toVar();
      const centreUV = scatter.sub(.5).mul(radius.mul(2.16).oneMinus()).add(.5);
      const spot = fract(cell).sub(centreUV).div(radius).toVar();
      const cap = smoothstep(.54,1.07,spot.length()).oneMinus().mul(visible).mul(smoothstep(.29,.36,chance)).toVar();

      // A meandering path under each leaking joint. As the drop grows
      // heavier it lengthens, taking smaller beads in its path with it.
      const unit = metres.x.mul(5.4).add(seed.y.mul(19));
      const band = hash(floor(unit).add(seed.x.mul(637))).toVar();
      const cycle = mix(mix(flow.x,flow.y,step(.333,band)),flow.z,step(.667,band));
      const along = metres.y.div(size.y).oneMinus();
      const slip = cycle.sub(fract(band.mul(31)).mul(.54));
      const grain = metres.y.mul(23).add(band.mul(311));
      const centre = fract(band.mul(19)).mul(.76).add(.12).add(sin(grain).mul(.016)).add(sin(grain.mul(.39)).mul(.034));
      const x = fract(unit).sub(centre).mul(.185).toVar();
      const y = slip.sub(along).mul(size.y).toVar();
      // At the end of each fall let the trail disperse before its clock wraps.
      const run = flow.w.mul(visible).mul(smoothstep(.09,.23,band)).mul(smoothstep(1.1,1.32,slip).oneMinus()).toVar();
      const head = vec2(x.mul(156),y.mul(84)).toVar();
      const drop = smoothstep(.72,1.18,head.length()).oneMinus().mul(run);
      const path = smoothstep(.0006,.005,abs(x)).oneMinus().mul(smoothstep(-.001,.004,y)).mul(smoothstep(.05,.87,y).oneMinus()).mul(run);
      const clinging = cap.mul(path.oneMinus());
      const rim = vec2(x.mul(94),0).mul(path);
      const slope = spot.mul(clinging).add(head.mul(drop)).add(rim).mul(.72);
      water.assign(vec4(clamp(slope,-.72,.72),min(clinging.add(drop),1),path));
    });
    return water;
  })();
}
