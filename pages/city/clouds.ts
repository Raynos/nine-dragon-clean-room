import { Break, If, Loop } from 'three/tsl';
import { Fn, clamp, dot, exp, float, length, max, min, mix, pow, smoothstep, texture3D, vec3, vec4 } from '../../src/look/tsl';
import { vapour } from '../../src/look/light/vapour';
import { channels } from '../../src/look/light/channels';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
interface Air {
  sun: N; zenith: N; skyline: N; glow: N; lamps: N; cover: N; wet: N;
  drift: N; source: N; moon: N; moonlight: N;
}

const FLOOR = 1060, DEPTH = 620;

/** A wind-sheared marine layer over the hills. World units throughout,
 * so that a lift or an ascent changes the view through the cloud.
 * Front-to-back integration returns radiance and remaining transmission. */
export class Clouds {
  readonly field = vapour();
  readonly channels = channels();
  constructor(private readonly phone: boolean) {}
  dispose(): void { this.field.dispose(); this.channels.dispose(); }

  light(d: N, eye: N, sky: N, a: Air): N {
    return Fn(() => {
      const sum = vec3(0).toVar('cloudLight'), left = float(1).toVar('cloudTransmission');
      const sun = a.sun, up = max(d.y, .064), flat = smoothstep(.01, .124, d.y);
      const read = (p: N) => texture3D(this.field, p).level(0).toVar();
      const moisture = (v: N) => dot(v.rgb, vec3(.64, .25, .11));
      If(d.y.greaterThan(.01), () => {
        const wet = min(a.wet, 1), storm = max(0, a.wet.sub(1));
        const day = smoothstep(.08, 1, length(sun));
        const low = smoothstep(.05, .63, sun.y).oneMinus();
        const to = clamp(dot(d, sun), 0, 1);
        const through = d.div(up), ground = float(FLOOR).sub(eye.y).sub(wet.mul(205));
        const thick = float(DEPTH).add(wet.mul(256));
        // Distances increase towards the horizon. Limit the path before
        // far haze takes over, to avoid banding and over-dense edges.
        const count = this.phone ? 10 : 20;
        const depth = min(thick.div(up), 3680);
        const stride = depth.div(count);
        const drift = vec3(a.drift.x, 0, a.drift.y).mul(3140);
        // At low elevations a small change in the ray can move its
        // entry hundreds of metres. Sample on shells about the eye,
        // so that neighbouring rays see the same edge of a billow.
        const entry = max(0, ground).div(up);
        const phase = entry.div(stride).fract();
        const origin = eye.add(d.mul(entry.sub(phase.mul(stride)))).sub(drift);
        const scale = vec3(1/3530, 1/2140, 1/3910);
        const start = origin.mul(scale).add(vec3(.735, .16, .218));
        const step = d.mul(stride).mul(scale);
        const reach = scale.mul(sun.mul(.93).add(vec3(.05, .37, -.12))).mul(177);
        const cut = float(.566).sub(a.cover.mul(.12)).sub(wet.mul(.041)).sub(storm.mul(.055));
        // A broad multiple-scattering lobe and a narrow sunward lobe.
        // Do not multiply the light of the moon or the city by either.
        const edge = pow(to, 8).mul(.53).add(pow(to, 46).mul(1.35)).add(.21);
        const beam = a.glow.mul(2.47).add(a.skyline.mul(.49)).mul(edge).mul(day).mul(wet.mul(.76).oneMinus());
        const city = vec3(.119, .073, .052).mul(a.lamps).mul(wet.mul(.84).add(.41));
        const lunar = pow(max(dot(d, a.moon), 0), 22).mul(a.moonlight);
        const top = a.skyline.mul(.58).add(a.zenith.mul(.35));
        const ambient = top.mul(.53).add(vec3(.24, .32, .52).mul(lunar));
        Loop(count, ({ i }: { i: N }) => {
          const j = float(i).add(.5), p = start.add(step.mul(j)).toVar();
          const run = j.sub(phase).div(count);
          const h = run.mul(depth).mul(up).div(thick);
          const curl = read(p.yzx.mul(2.32).add(drift.mul(.000034)));
          const centre = p.add(curl.rgb.sub(.5).mul(vec3(.114, .212, .12)));
          const base = read(centre);
          // Erode the cloud edge with smaller cells, advecting them at
          // another speed. A broad bank stays whole behind the broken lip.
          const small = read(p.zyx.mul(5.73).add(base.gbr.mul(.31)).add(drift.mul(.00017)));
          const lifted = h.add(base.r.sub(.5).mul(.198)).add(curl.r.sub(.5).mul(.20)).add(small.r.sub(.5).mul(.095));
          const layer = smoothstep(-.041, .19, lifted).mul(smoothstep(.58, .967, h).oneMinus())
            .mul(smoothstep(0, .06, run)).mul(smoothstep(.71, .94, run).oneMinus());
          const edgeLoss = base.a.mul(.238).add(small.a.mul(.122)).sub(small.b.mul(.08)).sub(.149);
          const mass = moisture(base).sub(cut).sub(edgeLoss);
          const density = smoothstep(-.075, .132, mass.sub(layer.oneMinus().mul(.31))).mul(layer);
          const tau = density.mul(stride).mul(.012);
          const opacity = exp(tau.negate()).oneMinus();
          const sample = read(centre.add(reach));
          const shade = smoothstep(-.11, .14, moisture(sample).sub(cut)).mul(smoothstep(.58, 1.11, h.add(sun.y.mul(.337))).oneMinus());
          const trans = exp(shade.mul(-3.28).sub(density.mul(.65)));
          // More sky reaches a broken edge than the bottom of a tall bank.
          const thin = smoothstep(-.082, .277, mass.add(shade.mul(.16))).oneMinus();
          const light = thin.mul(.68).add(trans.mul(.54)).add(lifted.mul(.91)).add(.36);
          const face = ambient.mul(light).add(city.mul(base.g.mul(.94).add(.44)));
          const silver = beam.mul(trans.add(.047)).mul(low.mul(.59).add(1));
          const colour = face.add(silver).toVar();
          If(a.source.w.greaterThan(.0001), () => {
            // The density field travels in the wind. The discharge stays
            // where it was, even while we move through the rain.
            const at = origin.add(drift).add(d.mul(stride.mul(j)));
            const v = at.sub(a.source.xyz).div(245);
            const glow = a.source.w.mul(10.7).div(dot(v, v).add(1)).toVar('electricCloud');
            // Dense lobes also block the path from the strike to the
            // lit sample. Probe the advected field towards the channel.
            const nearer = read(centre.sub(v.mul(scale).mul(164).div(max(1, length(v)))));
            const wall = smoothstep(-.04, .18, moisture(nearer).sub(cut));
            const light = thin.mul(.66).add(.31).add(wall.oneMinus().mul(1.1));
            colour.addAssign(vec3(.44, .74, 1.38).mul(glow).mul(light));
          });
          sum.addAssign(colour.mul(left).mul(opacity));
          left.mulAssign(opacity.oneMinus());
          If(left.lessThan(.003), () => { Break(); });
        });
        const veil = exp(ground.div(up).mul(-.000094)).mul(flat);
        sum.mulAssign(veil);
        left.assign(mix(1, left, veil));

        // High filaments still see the last western light over the lower
        // deck. Their path and wind shear differ from the rain below.
        const high = eye.add(through.mul(float(3860).sub(eye.y))).sub(drift.mul(2.18));
        const cirrus = read(high.mul(vec3(1/25320, 1/4710, 1/9480)));
        const hair = high.add(vec3(high.z.mul(.33), 0, high.x.mul(-.65)));
        const stroke = read(hair.mul(vec3(1/11680, 1/3560, 1/5240)).add(cirrus.gbr.mul(.43)));
        const wisp = smoothstep(.48, .89, moisture(cirrus).mul(.52).add(stroke.a.mul(.21)).add(stroke.g.mul(.27))).mul(.33).mul(flat);
        const highLight = top.mul(1.11).add(a.glow.mul(low).mul(to.mul(.84).add(.39)).mul(day));
        sum.addAssign(highLight.mul(wisp).mul(left));
        left.mulAssign(wisp.oneMinus());
      });
      return vec4(sum.add(sky.mul(left)), left);
    })();
  }
}
