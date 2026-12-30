// An equinox sky at the latitude of Kowloon. The city has its own clock
// and calendar, with a waxing moon on the night of the first procession.
// This is a circular orbit, without a date on Earth or an ephemeris.
import * as THREE from 'three/webgpu';
import { If } from 'three/tsl';
import { common, commonList } from '../../src/look/common';
import { Fn, dot, float, fwidth, length, max, smoothstep, sqrt, vec3 } from '../../src/look/tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
const RAD = Math.PI / 180, LAT = 22.302 * RAD, TAU = 2 * Math.PI;
const UP = Math.cos(LAT), NORTH = Math.sin(LAT);
const MONTH = 29.53059, RADIUS = .259 * RAD;
const smooth = THREE.MathUtils.smoothstep;

// From local hour angle and declination to the game's East, Up, South.
function sight(at: THREE.Vector3, angle: number, dec: number): void {
  const equator = Math.cos(dec), on = Math.cos(angle) * equator, polar = Math.sin(dec);
  at.set(-Math.sin(angle) * equator, on * UP + polar * NORTH, on * NORTH - polar * UP);
}

// A few first-magnitude stars above the city's skyglow. Right ascension
// in hours, declination in degrees and magnitude, rounded after the WWU
// planetarium table (astro101.wwu.edu/a101_brightstars.html).
const STARS = [
  [6.7, -16, -1.46], [6.4, -53, -.72], [14.2, 19, -.04], [18.6, 39, .03],
  [5.2, 46, .08], [5.2, -8, .12], [7.6, 5, .38], [5.9, 7, .57],
  [19.8, 9, .93], [4.6, 17, .99], [13.4, -11, 1.06], [16.5, -26, 1.06],
  [7.8, 28, 1.22], [23, -30, 1.23], [20.7, 45, 1.33],
].map(([ra, dec, mag]) => [ra * TAU / 24, dec * RAD, .66 * Math.pow(10, -.24 * mag)]);

export class NightSky {
  readonly moon = common(new THREE.Vector3());
  readonly source = common(new THREE.Vector3());
  readonly visible = common(0);
  readonly glint = common(new THREE.Vector4(0, 0, 0, 0));
  private readonly night = common(0);
  private readonly stars = Array.from({ length: 8 }, () => new THREE.Vector4());
  private readonly table: N = commonList(this.stars, 'vec4');
  private readonly point = new THREE.Vector3();
  private clock = NaN;

  fixed(): void { this.glint.value.w = 0; this.visible.value = 0; this.night.value = 0; this.clock = NaN; }

  follow(hour: number, days: number, rain: number, dt: number): void {
    // The street sun updates as often as its shadow. Ease the small disc
    // between samples at the short way through midnight, even when held.
    const gap = (hour - this.clock + 36) % 24 - 12;
    this.clock = Math.abs(gap) < .03 && dt > 0 ? (this.clock + gap * (1 - Math.exp(-5 * dt)) + 24) % 24 : hour;
    const angle = (this.clock - 12.3) * TAU / 24, phase = (.425 + days / MONTH) * TAU;
    sight(this.source.value, angle, 0);
    sight(this.moon.value, angle - phase, 5.14 * RAD * Math.sin(days * TAU / 27.212));
    const night = (1 - smooth(hour, 4.8, 6.6) + smooth(hour, 17.9, 19.8)) * (1 - smooth(rain, .03, .93));
    this.visible.value = night * smooth(this.moon.value.y, 0, .22);
    const { x, y, z } = this.moon.value, fraction = (1 - this.moon.value.dot(this.source.value)) / 2;
    this.glint.value.set(x, y, z, fraction * this.visible.value);
    this.night.value = night;
    if (!night) return;
    const sidereal = angle + Math.PI + TAU * days / 365.2422;
    let n = 0;
    for (const [ra, dec, brightness] of STARS) {
      sight(this.point, sidereal - ra, dec);
      const { x, y, z } = this.point;
      if (y <= .21) continue;
      this.stars[n++].set(x, y, z, brightness * smooth(y, .21, .53));
      if (n === this.stars.length) break;
    }
    while (n < this.stars.length) this.stars[n++].set(0, -1, 0, 0);
  }

  /** Resolve the edges before the cloud and ridge. Project the near
   * hemisphere toward the observer, with sunlight from the proper side. */
  lights(d: N, cloud: N, sun: N): N {
    return Fn(() => {
      const pixel = max(length(fwidth(d)).mul(.52), .0001).toVar('skyPixel');
      const power = length(sun), direction = sun.div(max(power, .0001));
      const distance = length(d.sub(direction));
      const disc = smoothstep(pixel.add(.00465), float(.00465).sub(pixel), distance);
      const solar = disc.mul(9).add(float(.85).div(distance.mul(distance).mul(1870).add(1)));
      const out = vec3(1, .85, .64).mul(solar).mul(smoothstep(.955, 1, power)).mul(smoothstep(1.48, .91, cloud)).toVar('skyLights');
      If(this.night.greaterThan(.001).and(d.y.greaterThan(0)), () => {
        const offset = d.sub(this.moon), r = length(offset);
        const edge = smoothstep(pixel.add(RADIUS), float(RADIUS).sub(pixel), r);
        const disc = offset.div(RADIUS);
        const n = disc.sub(this.moon.mul(sqrt(max(0, dot(disc, disc).oneMinus()))));
        const lit = smoothstep(-.09, .09, dot(n, this.source));
        const phase = dot(this.source, this.moon).oneMinus().mul(.5);
        const haze = phase.mul(.105).div(r.mul(r).mul(1800).add(1));
        const moon = edge.mul(lit.mul(2.2).add(.018)).add(haze).mul(this.visible);
        const footprint = pixel.mul(pixel).mul(5.8);
        let stars = float(0);
        for (let i = 0; i < this.stars.length; i++) {
          const star = this.table.element(i), delta = d.sub(star.xyz);
          const point = max(0, dot(delta, delta).div(footprint).oneMinus());
          stars = stars.add(point.mul(point).mul(star.w));
        }
        const clear = smoothstep(1.43, .83, cloud);
        out.addAssign(vec3(.9, .95, 1).mul(moon.add(stars.mul(this.night))).mul(clear));
      });
      return out;
    })();
  }
}
