import * as THREE from 'three/webgpu';
import { If } from 'three/tsl';
import { common } from '../../src/look/common';
import { SPAN, TILE } from '../../src/look/light/channels';
import type { Discharge } from '../../src/look/light/storm';
import { Fn, abs, dot, exp, float, fwidth, length, log2, max, mix, normalize, pow, smoothstep, texture, vec2, vec3 } from '../../src/look/tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;

/** Everything illuminated by the flash shares this metre-space source.
 * The fourth component is zero for the whole interval between flashes. */
export class Lightning {
  readonly source = common(new THREE.Vector4(0, 1060, -1600, 0));
  readonly city = common(new THREE.Vector4(0, 1, 0, 0));
  private readonly tile = common(new THREE.Vector3(.25, .25, 1));

  follow(at: Discharge | undefined, flash: number): void {
    this.source.value.w = flash;
    this.city.value.w = flash;
    if (!at || !flash) return;
    this.source.value.set(at.x, 1060, at.z, flash);
    // From the inhabited terraces, a kilometre or more from the channel,
    // take one direction for every roof, face and patch of wet masonry.
    const d = Math.hypot(at.x, 810, at.z);
    this.city.value.set(at.x / d, 810 / d, at.z / d, flash);
    const k = at.pattern;
    this.tile.value.set(.25 + (k & 1) * .5, .25 + ((k >> 1) & 1) * .5, k & 4 ? -1 : 1);
  }

  /** Ray into a vertical sheet through the storm. The player's motion
   * changes the parallax. Towers and hills can hide the foot of the bolt.
   * Sample the flux through wider cones as scattering increases. */
  through(d: N, eye: N, left: N, channels: THREE.DataTexture): N {
    return Fn(() => {
      const light = vec3(0).toVar('returnStroke'), s: N = this.source, tile: N = this.tile;
      const pixel = length(fwidth(d)).toVar();
      If(s.w.greaterThan(.0001), () => {
        const way = normalize(s.xz), ahead = dot(d.xz, way);
        const t = dot(s.xz.sub(eye.xz), way).div(max(ahead, .01)).toVar();
        const hit = eye.add(d.mul(t)).toVar();
        const across = dot(hit.xz.sub(s.xz), vec2(way.y, way.x.negate()));
        // A column of rain lit from within, broader near the cloud.
        const height = hit.y.sub(741).mul(.72);
        const radius = across.mul(across).add(height.mul(height));
        const sheet = exp(radius.div(-174000)).mul(smoothstep(0, .5, ahead)).mul(.78);
        light.assign(vec3(.20, .52, 1.21).mul(sheet).mul(s.w));
        const q = vec2(across.mul(tile.z), hit.y.sub(SPAN / 2)).div(SPAN).toVar();
        const edge = max(abs(q.x), abs(q.y));
        If(edge.lessThan(.5).and(ahead.greaterThan(.2)), () => {
          const uv = q.mul(.5).add(tile.xy);
          const lod = log2(max(1, pixel.mul(t).mul(TILE / SPAN * .68))).min(3);
          const sample = (level: N) => texture(channels, uv).level(level).r;
          const hot = pow(sample(lod), 2.05).mul(19.6);
          const damp = sample(float(2.2)).mul(1.56).add(sample(float(4.6)).mul(4.1));
          const through = mix(1, left, smoothstep(829, 1225, hit.y)).mul(smoothstep(.5, .455, edge));
          const charge = vec3(.79, .935, 1).mul(hot).add(vec3(.29, .63, 1).mul(damp));
          light.addAssign(charge.mul(through).mul(s.w));
        });
      });
      return light;
    })();
  }
}
