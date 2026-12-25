// The light over the whole city: the first mission's evening, or noon (hours.ts). One sun with one shadow map round him, the sky's light by
// how much sky each place sees, the light of shops and lanterns on the streets, hills and a low city behind it all, and haze between.
// What reaches where was worked out beforehand (tools/city-light.ts) and comes as two small pictures, so no lamp is lit here and no
// thread works. The picture itself is made by src/look/dark.ts: its shade in corners, its glow, its film.
//
// Cost: two reads of those pictures a dot and one in the haze; one shadow pass, by evening mostly only when he has gone 4 m.
import { common } from '../../src/look/common';
import * as THREE from 'three/webgpu';
import { bytesOf } from '../../src/core/base64';
import { mx_noise_float, normalWorld as faces } from 'three/tsl';
import { Fn, cameraPosition, clamp, dot, exp, float, length, max, mix, normalize, output, positionWorld, positionWorldDirection, pow, smoothstep, texture3D, vec2, vec3, vec4 } from '../../src/look/tsl';
import { darkPicture, type Dark } from '../../src/look/dark';
import { inTurns, ShadeInTurns } from '../../src/draw/shade-turns';
import { softShade } from '../../src/look/light/soft-shade';
import { farTowers, lowCity, withHills } from '../../src/look/light/hills';
import type { Look } from '../../src/page/draw';
import type { Tier } from '../../src/render/tier';
import { HOURS, SUNS, TITLE, type CityLightFile } from './hours';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** m round him with a shadow map; beyond it the pictures alone say where the sun gets to */
const NEAR = 48;
/** a city without its light: everything under the open sky */
const OPEN: CityLightFile = { cell: 1024, n: [1, 1, 1], low: [-512, -256, -512], lamps: 0, cells: btoa('\0\0\0\xff\xff\xff') };
const normalWorld: N = faces;
const colour = (): N => common(new THREE.Color());

export class Day {
  now: keyof typeof HOURS = 'evening'; dark: Dark | null = null;
  /** lamps that stand still, drawn as pools in its walls (src/zone/city/pools.ts). Set before its look is made */ pools: { falls(p: N, n: N): N; follow(feet: { x: number; y: number; z: number }): void; dispose(): void } | null = null;
  private readonly lit = common(1); private readonly homes = common(1); private readonly dusk = common(1);
  /** TSL: 0 up to 55 m from the lens, 1 from 160 on */
  private readonly afar: N = smoothstep(55, 160, length(positionWorld.sub(cameraPosition)));
  /** for the walls (look.ts): how strongly windows, signs and lanterns shine; behind the title those far off more than by themselves, for the evening sun on the walls round them drowns them */
  readonly shines: N = this.lit.mul(mix(1, this.homes, this.afar));
  private readonly sunColour = colour(); private readonly sky = colour(); private readonly ground = colour(); private readonly zenith = colour(); private readonly skyline = colour(); private readonly glow = colour(); private readonly strip = colour(); private readonly under = colour();
  private readonly way = common(new THREE.Vector3(0, 1, 0)); private readonly which = common(0); private readonly cloud = common(0); private readonly thrown = common(1); private readonly far = common(0); private readonly least = common(0.2); private readonly own = common(0); private readonly he = common(new THREE.Vector3()); private readonly haze = common(new THREE.Vector2());
  private readonly sun = new THREE.DirectionalLight(0xffffff, 1); private readonly at = new THREE.Vector3(1e9, 0, 0); private readonly gets: Uint8Array<ArrayBuffer>;
  private readonly light: THREE.Data3DTexture; private readonly suns: THREE.Data3DTexture;
  private readonly lens: Record<string, number> = {};

  constructor(private readonly file: CityLightFile = OPEN, /** without these, to measure what each costs: shade, glow, sun */ private readonly without: ReadonlySet<string> = new Set()) {
    const make = (data: Uint8Array<ArrayBuffer>, format: THREE.PixelFormat): THREE.Data3DTexture => { const t = new THREE.Data3DTexture(data, ...file.n); t.format = format as never; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
    const all = typeof file.cells === 'string' ? bytesOf(file.cells) : file.cells, n = all.length / 6, some = (from: number, many: number): Uint8Array<ArrayBuffer> => { const to = new Uint8Array(n * many); for (let k = 0; k < many; k++) for (let i = 0, o = (from + k) * n; i < n; i++) to[i * many + k] = all[o + i]!; return to; };
    this.gets = some(4, 2); this.light = make(some(0, 4), THREE.RGBAFormat); this.suns = make(this.gets, THREE.RGFormat);
  }
  /** TSL: a place in the two pictures */
  private where(p: N): N { const { low, n, cell } = this.file; return p.sub(vec3(...low)).div(vec3(...n).mul(cell)); }
  /** TSL: the light of lamps in the air there, and the share of open sky */
  air(p: N): { lamps: N; open: N } { const c: N = (texture3D(this.light, this.where(p)) as N).level(0).toVar(); const l: N = c.rgb.mul(c.rgb).mul(SUNS.most).toVar(); /* (right before a shop no more than the eye can take) */ return { lamps: l.div(max(l.r, max(l.g, l.b)).mul(0.35).add(1)), open: c.a }; }

  /** TSL: the sky along a way, as the first mission has it (src/look/light/hour-light.ts) */
  private behind(d: N): N {
    const up: N = clamp(d.y, 0, 1), to: N = max(dot(normalize(d), this.way), 0), low: N = exp(up.mul(-3.8)), at: N = d.xz.div(up.add(0.16));
    const bank: N = (mx_noise_float(at.mul(vec2(0.55, 1.3))) as N).add((mx_noise_float(at.mul(vec2(1.7, 3.4)).add(7)) as N).mul(0.5)).mul(this.cloud).mul(0.75).mul(smoothstep(0, 0.07, up)).add(1).max(0.2);
    const base: N = mix(this.zenith, this.skyline, low).mul(bank).add(this.strip.mul(exp(up.mul(-19))).mul(to.mul(0.75).add(0.25)).mul(bank).mul(smoothstep(-0.14, 0, d.y)));
    return withHills(farTowers(base, this.under, this.skyline, this.far, d), this.under, this.skyline, d).add(lowCity(d, float(0), this.far, this.skyline)).add(this.glow.mul(pow(to, 6).mul(0.55).add(pow(to, 90).mul(1.6))).mul(low.mul(0.8).add(0.2)));
  }
  /** TSL: the haze before what stands there: thicker far down, dark where little sky gets in, and the last sun in it */
  private veil(): N {
    const to: N = positionWorld.sub(cameraPosition), long: N = length(to), d: N = to.div(max(long, 1e-3)), height: N = positionWorld.y.add(cameraPosition.y).mul(0.5), thick: N = mix(this.haze.y, this.haze.x, smoothstep(20, 330, height));
    const { lamps, open } = this.air(positionWorld), sunward: N = max(dot(d, this.way), 0), air: N = mix(this.under, this.skyline, smoothstep(-0.25, 0.2, d.y)).add(this.glow.mul(pow(sunward, 5)).mul(0.45)).mul(open.mul(0.75).add(0.25)).add(lamps.mul(0.12).mul(this.thrown));
    return vec4(mix(air, output.rgb, exp(max(long.sub(20), 0).mul(thick).negate())), output.a);
  }

  /** TSL: what falls on a face that looks along `n`, but for the sun, in this `air`. The walls ask it at every dot, and everybody who stands before them with the air at their corners (src/look/light/light.ts, `plain`) */
  falls({ lamps, open }: { lamps: N; open: N }, n: N): N {
    const to: N = positionWorld.sub(this.he), d: N = length(to);
    // (and a weak warm light that goes with him: it falls from the eye's side, a little from above, and is gone after 9 m)
    const mine: N = vec3(1, 0.8, 0.6).mul(this.own).mul(smoothstep(9, 0, d)).mul(max(dot(n, normalize(cameraPosition.sub(positionWorld).add(vec3(0, 1.5, 0)))), 0).mul(0.75).add(0.25));
    return mix(this.ground, this.sky, n.y.mul(0.5).add(0.5)).mul(mix(this.least, 1, open)).add(lamps.mul(this.thrown)).add(mine);
  }

  /** the city's look in this light, for Page.open */
  readonly look = (material: THREE.Material) => (renderer: THREE.WebGPURenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, tier: Tier): Look => {
    renderer.toneMapping = THREE.NoToneMapping; scene.background = null; scene.fog = null;
    const phone = tier.name === 'phone', all = new THREE.AmbientLight(0xffffff, 1), s = this.sun, c = s.shadow.camera;
    s.castShadow = !this.without.has('sun'); s.shadow.mapSize.setScalar(tier.shadowMap); Object.assign(c, { left: -NEAR, right: NEAR, top: NEAR, bottom: -NEAR, near: 1, far: 320 }); s.shadow.normalBias = 0.06; s.shadow.bias = -0.0004; (s.shadow as N).filterNode = softShade(!phone); s.shadow.autoUpdate = false; (s.shadow as N).shadowNode = new ShadeInTurns(s);
    // (a place is read half a cell off the wall, so that no wall reads its own inside)
    const off: N = positionWorld.add(normalWorld.mul(this.file.cell * 0.6));
    (all as N).colorNode = Fn(() => { const all: N = this.falls(this.air(off), normalWorld); return this.pools ? all.add(this.pools.falls(positionWorld, normalWorld)) : all; })();
    (s as N).colorNode = Fn(() => { const two: N = (texture3D(this.suns, this.where(off)) as N).level(0); return this.sunColour.mul(smoothstep(0.08, 0.7, mix(two.r, two.g, this.which))).mul(mix(1, this.dusk, this.afar)); })();
    scene.add(all, s, s.target); (scene as N).backgroundNode = Fn(() => this.behind(positionWorldDirection))(); (scene as N).fogNode = Fn(() => this.veil())();
    this.dark = darkPicture(renderer, scene, camera, { phone, shade: !this.without.has('shade'), glow: !this.without.has('glow') }); for (const k of ['exposure', 'saturation', 'contrast', 'eye']) this.lens[k] = this.dark.tone[k].value as number;
    this.set(this.now);
    return { material, light: (feet) => { (this.he.value as THREE.Vector3).set(feet.x, feet.y + 1.1, feet.z); this.pools?.follow(feet); this.follow(feet); }, draw: () => this.dark!.render() };
  };

  /** the city is left: its pictures and passes go */
  dispose(): void { this.pools?.dispose(); this.light.dispose(); this.suns.dispose(); this.sun.dispose(); this.dark?.dispose(); this.dark = null; }

  set(name: keyof typeof HOURS): void {
    const h = HOURS[name]; this.now = name; const put = (u: N, v: readonly number[]): void => { (u.value as THREE.Color).setRGB(v[0]!, v[1]!, v[2]!); };
    for (const [u, v] of [[this.sunColour, h.sun], [this.sky, h.sky], [this.ground, h.ground], [this.zenith, h.zenith], [this.skyline, h.skyline], [this.glow, h.glow], [this.strip, h.strip], [this.under, h.under]] as const) put(u, v);
    (this.way.value as THREE.Vector3).set(...SUNS[name].dir); this.which.value = name === 'noon' ? 1 : 0; this.cloud.value = h.cloud; this.thrown.value = h.thrown; this.lit.value = h.lit; this.far.value = h.far; this.least.value = h.least; this.own.value = h.own; (this.haze.value as THREE.Vector2).set(...h.haze); this.at.setScalar(1e9); if (this.misty) this.mist(this.misty);
    const { dark } = this; if (!dark) return; ['exposure', 'saturation', 'contrast', 'eye'].forEach((k, i) => { dark.tone[k].value = this.lens[k]! * [...h.lens, h.eye][i]!; }); if (dark.tone.glowFrom) dark.tone.glowFrom.value = h.glowFrom; dark.anew();
  }
  private misty = 0;
  /** 0 to 1: so much of the title's haze lies over the evening's own (hours.ts, `TITLE`). Numbers only: no shader is made anew by it */
  mist(k: number): void {
    this.misty = k; const h = HOURS[this.now], mix = (a: number, b: number): number => a + (b - a) * (this.now === 'evening' ? k : 0); (this.haze.value as THREE.Vector2).set(mix(h.haze[0], TITLE.haze[0]), mix(h.haze[1], TITLE.haze[1])); this.lit.value = mix(h.lit, TITLE.lit); this.homes.value = mix(1, TITLE.homes); this.dusk.value = mix(1, TITLE.dusk);
    (this.skyline.value as THREE.Color).setRGB(mix(h.skyline[0], TITLE.skyline[0]), mix(h.skyline[1], TITLE.skyline[1]), mix(h.skyline[2], TITLE.skyline[2]));
  }
  /** He is in a district that is dressed. Its floor, its walls and everybody in it stand in the districts' own light (src/zone/city/dress.ts), and this sun's shadow
   *  falls only on the plain city behind: then it isn't drawn anew in every frame */
  dressed = false;
  /** Once a frame. Where the sun gets to him his shadow is drawn anew; in the shade only when he has gone 4 m, and in a dressed district 12: there it falls only on what is far off */
  private follow(feet: { x: number; y: number; z: number }): void {
    const { file: { low, n, cell }, sun: s, at } = this, [i, j, k] = [feet.x, feet.y + 1.2, feet.z].map((v, a) => Math.min(n[a]! - 1, Math.max(0, Math.floor((v - low[a]!) / cell)))) as [number, number, number], here = this.gets[((k * n[1] + j) * n[0] + i) * 2 + (this.now === 'noon' ? 1 : 0)]!;
    const still = here < 12 || this.dressed, gone = Math.hypot(at.x - feet.x, at.y - feet.y, at.z - feet.z) >= (this.dressed ? 12 : 4); if (still && !gone) return; if (still) inTurns(s); else s.shadow.needsUpdate = true;
    if (!gone) return; at.set(feet.x, feet.y, feet.z);
    // whole steps of the map's own grid, seen from the sun, so that edges do not crawl
    const w = this.way.value as THREE.Vector3, step = (NEAR * 2) / s.shadow.mapSize.x, right = new THREE.Vector3(0, 1, 0).cross(w).normalize(), up = w.clone().cross(right), a = at.dot(right), b = at.dot(up);
    s.target.position.copy(at).addScaledVector(right, Math.round(a / step) * step - a).addScaledVector(up, Math.round(b / step) * step - b); s.position.copy(s.target.position).addScaledVector(w, 200); s.target.updateMatrixWorld(); s.updateMatrixWorld();
  }
}
