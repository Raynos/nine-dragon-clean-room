// The two baked suns only light the near streets. Over the water the
// horizon, haze and windows can follow the same clock as the districts.
import * as THREE from 'three/webgpu';
import { common } from '../../src/look/common';
import { clamp, dot, exp, float, max, mix, normalize, pow, smoothstep, vec3, vec4 } from '../../src/look/tsl';
import type { Clouds } from './clouds';
import { headlands } from '../../src/look/light/hills';
import { mountains } from '../../src/look/light/kowloon/mountains';
import { harbour } from '../../src/look/light/harbour';
import type { HourLight } from '../../src/look/light/hour-light';
import type { Storm } from '../../src/look/light/storm';
import { toSun, type RGB } from '../../src/look/light/hours';
import { HOURS, SUNS, type Hour } from './hours';
import { NightSky } from './night-sky';
import { Lightning } from './discharge';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
type Air = Pick<Hour, 'zenith' | 'skyline' | 'under' | 'glow' | 'strip' | 'cloud' | 'far'>;
const dark: Air = {
  zenith: [.013, .022, .049], skyline: [.125, .123, .212], under: [.077, .086, .145],
  glow: [0, 0, 0], strip: [.06, .025, .009], cloud: .42, far: .81,
};
const dawn: Air = {
  zenith: [.24, .36, .69], skyline: [1.12, .94, .93], under: [.57, .57, .70],
  glow: [1.62, .84, .39], strip: [1.84, .69, .27], cloud: .46, far: .31,
};
const warm: Air = {
  zenith: [.58, .91, 1.72], skyline: [2.48, 2.43, 2.38], under: [1.34, 1.39, 1.59],
  glow: [1.53, .9, .42], strip: [.3, .18, .05], cloud: .23, far: .025,
};
const hours: [number, Air][] = [
  [4.6, dark], [6.3, dawn], [9.5, HOURS.noon], [12.5, HOURS.noon],
  [16.2, warm], [18.5, HOURS.evening], [20, dark],
];
const colour = (): N => common(new THREE.Color());
const blend = (a: number, b: number, t: number) => a * (1 - t) + b * t;

export class HarbourLight {
  readonly sky = new NightSky();
  readonly way = common(new THREE.Vector3(0, 1, 0));
  readonly skyline = colour(); readonly under = colour(); readonly glow = colour();
  readonly lamps = common(0);
  private readonly zenith = colour(); private readonly strip = colour();
  readonly lightning = new Lightning();
  private readonly cloud = common(0);
  private readonly wet = common(0);
  private readonly drift = common(new THREE.Vector2());
  private last = NaN; private rain = NaN;

  /** The stand-alone city page has a fixed hour. */
  fixed(name: keyof typeof HOURS): void {
    this.lightning.follow(undefined, 0);
    this.sky.fixed(); this.last = NaN;
    this.way.value.set(...SUNS[name].dir);
    this.paint(HOURS[name], HOURS[name], 0, 0);
  }

  private paint(a: Air, b: Air, k: number, rain: number): void {
    this.wet.value = rain;
    // In wet weather the low cloud hides direct light. Above a city its
    // underside also catches the light of the streets, especially at night.
    const wet = Math.min(1, rain * .57), storm = Math.max(0, rain - 1);
    const tint = (out: N, x: RGB, y: RGB, cloud: number) => {
      const r = blend(x[0], y[0], k), g = blend(x[1], y[1], k), blue = blend(x[2], y[2], k);
      const grey = (.25 * r + .55 * g + .2 * blue) * (1 - .29 * storm);
      out.value.setRGB(blend(r, .85 * grey + cloud, wet), blend(g, .92 * grey + .74 * cloud, wet), blend(blue, 1.15 * grey + 1.1 * cloud, wet));
    };
    tint(this.zenith, a.zenith, b.zenith, .065);
    tint(this.skyline, a.skyline, b.skyline, .086);
    tint(this.under, a.under, b.under, .016);
    tint(this.glow, a.glow, b.glow, 0);
    tint(this.strip, a.strip, b.strip, 0);
    this.glow.value.multiplyScalar(1 - .85 * wet);
    this.strip.value.multiplyScalar(1 - .72 * wet);
    this.lamps.value = blend(a.far, b.far, k);
    this.cloud.value = blend(blend(a.cloud, b.cloud, k), .88, wet);
  }

  follow(sky: Pick<HourLight, 'clock' | 'hour'>, storm: Pick<Storm, 'now' | 'flash' | 'bolt'>, dt: number, date = 0): void {
    const { clock, hour } = sky, { rain, from, wind } = storm.now;
    const drift = this.drift.value;
    drift.x += Math.cos(from) * wind * dt / 1800;
    drift.y += Math.sin(from) * wind * dt / 1800;
    this.sky.follow(clock, date, rain, dt);
    this.lightning.follow(storm.bolt, storm.flash);
    if (this.last === clock && Math.abs(this.rain - rain) < .001) return;
    this.last = clock; this.rain = rain;
    let i = 1;
    while (i < hours.length - 1 && clock > hours[i][0]) i++;
    const [begin, a] = hours[i - 1], [end, b] = hours[i];
    const t = THREE.MathUtils.smoothstep(clock, begin, end);
    this.paint(a, b, t, rain);
    // The district clock parks its sun under the eastern or western sky
    // after dark. Extinguish its reflections too, before it changes sides.
    const direct = THREE.MathUtils.smoothstep(clock, 4.6, 6.3) * (1 - THREE.MathUtils.smoothstep(clock, 18.5, 20));
    this.way.value.set(...toSun(hour)).multiplyScalar(direct * (1 - Math.min(1, rain) * .05));
  }

  terrain(phone: boolean, reversed: boolean) {
    return mountains({ sun: this.way, air: this.under, sky: this.skyline, glow: this.glow,
      rain: this.wet, lamps: this.lamps, strike: this.lightning.source }, phone, reversed);
  }

  behind(d: N, eye: N, time: N, clouds?: Clouds, terrain = false, pavement?: THREE.DataTexture): N {
    const up = clamp(d.y, 0, 1), to = max(dot(normalize(d), this.way), 0), low = exp(up.mul(-3.8));
    const strip = this.strip.mul(exp(up.mul(-19))).mul(to.mul(.75).add(.25)).mul(smoothstep(-.14, 0, d.y));
    const base = mix(this.zenith, this.skyline, low).add(strip);
    const bank = clouds ? clouds.light(d, eye, base, {
      sun: this.way, zenith: this.zenith, skyline: this.skyline, glow: this.glow, lamps: this.lamps,
      cover: this.cloud, wet: this.wet, drift: this.drift, source: this.lightning.source, moon: this.sky.moon, moonlight: this.sky.visible,
    }).toVar() : vec4(base, 1);
    const distant = this.sky.lights(d, float(.72), this.way).mul(bank.w);
    // The long path of low sunlight ends behind the peaks. Only the
    // shorter stretch of haze in the harbour lies in front of them.
    const sunset = this.glow.mul(pow(to, 6).mul(.55).add(pow(to, 90).mul(1.6))).mul(low.mul(.8).add(.2)).mul(bank.w.mul(.61).add(.39));
    const channel = clouds ? this.lightning.through(d, eye, bank.w, clouds.channels) : vec3(0);
    const light = bank.rgb.add(distant).add(sunset.mul(.75)).add(channel);
    const hills = terrain ? light : headlands(light, this.under, this.skyline, d, eye, this.lamps, this.way);
    return harbour(hills.add(sunset.mul(.25)), eye, d, this.way, this.under, this.skyline, this.lamps, time, this.sky.glint, this.lightning.source,
      terrain ? { rain: this.wet, glow: this.glow, pavement } : undefined);
  }
}
