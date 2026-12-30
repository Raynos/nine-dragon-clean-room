// A low-resolution view from each front, reprojected as the player
// passes the pane. Never sample the player's own rendered frame.
// See tools/look/street-probes.mjs for the layout and capture lens.
import { gradients } from './grad';
import type * as THREE from 'three/webgpu';
import { If } from 'three/tsl';
import { Fn, attribute, clamp, float, floor, max, min, mix, smoothstep, texture, vec2, vec3 } from '../tsl';
import type { Weather } from '../scans/material';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;

export function opposite(sheet: THREE.Texture, inside: N, dir: N, local: N, film: N, sky: Weather, water: N): N {
  const probe = attribute('aProbe','vec4');
  return Fn(() => {
    const p = floor(probe.mul(255).add(.5)).toVar();
    const face = clamp(dir.z, .04, 1).toVar();
    const point = local.add(p.yz.sub(vec2(128,64)).div(vec2(16,8))).toVar();
    // Meet either the facade opposite or the paving below it. The
    // capture plane stands 1.86 m out from the wall, 6.04 m above ground.
    const reach = min(p.w.mul(.25), point.y.add(6.04).mul(face).div(max(.001,dir.y.negate()))).max(3.4).toVar();
    const half = Math.tan(52 * Math.PI/180);
    const base = point.add(dir.xy.mul(reach.div(face))).div(reach.sub(1.86));
    // Looking out reverses the horizontal direction. KTX rows start at the top.
    const image = vec2(.5).sub(base.div(vec2(3.2*half,2*half))).toVar();
    const cell = vec2(5,8);
    const uv = image.div(cell);
    // Never take implicit derivatives inside a branch or across tiles.
    const [dx,dy] = gradients(uv);
    const result = inside.toVar();
    If(p.x.greaterThan(0), () => {
      const which = p.x.sub(1), origin = vec2(which.mod(5),floor(which.div(5)));
      const tile = origin.add(clamp(image.sub(water.xy.mul(vec2(.32,.52))),.036,.964)).div(cell);
      const size = film.mul(2.4).add(1.05);
      const sample = (at: N): N => texture(sheet,at).grad(dx.mul(size),dy.mul(size)).rgb;
      const night = sample(tile), noon = sample(tile.add(vec2(0,.5)));
      const power = sky.cut ?? float(1);
      const wall = mix(night.mul(power.mul(.92).add(.08)),noon,sky.day ?? float(0)).toVar();
      // The returning ray also meets the second air-glass interface.
      const one = face.oneMinus().pow(5).mul(.957).add(.043);
      const pair = one.mul(2).div(one.add(1));
      const border = min(image,image.oneMinus());
      const fade = smoothstep(.005,.105,min(border.x,border.y));
      const energy = mix(pair,float(.35),water.z).mul(fade).mul(film.mul(.83).oneMinus());
      // These captures have a display curve. Restore the headroom of
      // the brightest lamps before combining in linear light.
      const radiance = wall.mul(1.38).div(vec3(1).sub(wall.mul(.86)));
      result.assign(mix(result,radiance,energy));
    });
    return result;
  })();
}
