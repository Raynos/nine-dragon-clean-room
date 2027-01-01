// The light over the whole city: the first mission's evening, or noon (hours.ts). One sun with one shadow map round him, the sky's light by
// how much sky each place sees, the light of shops and lanterns on the streets, hills and a low city behind it all, and haze between.
// What reaches where was worked out beforehand (tools/city-light.ts) and comes as two small pictures, so no lamp is lit here and no
// thread works. The picture itself is made by src/look/dark.ts: its shade in corners, its glow, its film.
//
// Cost: two reads of those pictures a dot and one in the haze; one shadow pass, by evening mostly only when he has gone 4 m.
import { common } from '../../src/look/common';
import * as THREE from 'three/webgpu';
import { bytesOf } from '../../src/core/base64';
import { If, attribute, emissive, floor, normalWorld as faces, normalWorldGeometry, select, step, varying } from 'three/tsl';
import { Fn, cameraPosition, dot, exp, float, length, max, min, mix, normalize, output, positionWorld, pow, smoothstep, sqrt, texture3D, vec3, vec4 } from '../../src/look/tsl';
import { dome } from './dome';
import { Clouds } from './clouds';
import { darkPicture, type Dark } from '../../src/look/dark';
import { inTurns, ShadeInTurns } from '../../src/draw/shade-turns';
import { softShade } from '../../src/look/light/soft-shade';
import { coast, oppositeBank, waterfront } from '../../src/look/light/harbour';
import { pavement } from '../../src/look/light/kowloon/pavement';
import { Firelight } from '../../src/look/light/firelight';
import { HarbourLight } from './harbour-light';
import type { Look } from '../../src/page/draw';
import type { Tier } from '../../src/render/tier';
import { HOURS, SUNS, type CityLightFile } from './hours';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** m round him with a shadow map; beyond it the pictures alone say where the sun gets to */
const NEAR = 48;
/** m from the lens without any haze */
const CLEAR = 45;
/** a city without its light: everything under the open sky */
const OPEN: CityLightFile = { cell: 1024, n: [1, 1, 1], low: [-512, -256, -512], lamps: 0, cells: btoa('\0\0\0\xff\xff\xff') };
const normalWorld: N = faces;
const colour = (): N => common(new THREE.Color());

/** four numbers a cell, in blocks of `by` cells a side: the mean of every second cell in each (of all it took 38 ms of the page's only thread; they are for haze). The first three are roots of light and are taken as light */
export function blocks(fine: Uint8Array, [nx, ny, nz]: readonly [number, number, number], by: number): { data: Uint8Array<ArrayBuffer>; n: [number, number, number] } {
  const n: [number, number, number] = [Math.ceil(nx / by), Math.ceil(ny / by), Math.ceil(nz / by)], sum = new Float32Array(n[0] * n[1] * n[2] * 4), data = new Uint8Array(sum.length), many = new Uint8Array(sum.length / 4);
  for (let k = 0; k < nz; k += 2) for (let j = 0; j < ny; j += 2) for (let i = 0; i < nx; i += 2) { const o = ((k * ny + j) * nx + i) * 4, to = ((Math.floor(k / by) * n[1] + Math.floor(j / by)) * n[0] + Math.floor(i / by)) * 4; for (let c = 0; c < 3; c++) { const v = fine[o + c]!; if (v) sum[to + c]! += v * v; } sum[to + 3]! += fine[o + 3]!; many[to / 4]!++; }
  for (let o = 0; o < data.length; o++) { const v = sum[o]! / many[o >> 2]!; data[o] = o % 4 === 3 ? v : Math.sqrt(v); } return { data, n };
}

/** 0 in the city up to its last wall, 1 from 60 m outside it on: so much does a house keep of its own colour for a lens out there (hours.ts, `kept`) */
export function outsideOf(eye: readonly [number, number, number], { low, n, cell }: Pick<CityLightFile, 'low' | 'n' | 'cell'>): number { return THREE.MathUtils.smoothstep(Math.hypot(...eye.map((v, i) => Math.max(low[i]! - v, v - low[i]! - n[i]! * cell, 0))), 0, 60); }

export class Day {
  now: keyof typeof HOURS = 'evening'; dark: Dark | null = null;
  /** lamps that stand still, drawn as pools in its walls (src/zone/city/pools.ts). Set before its look is made */ pools: { falls(p: N, n: N): N; follow(feet: { x: number; y: number; z: number }): void; dispose(): void } | null = null;
  /** the haze, row behind row, and what holds for people where no sky gets in (hours.ts, `rows`, `folk`) */ private readonly rows = common(new THREE.Vector4()); private readonly folk = common(1);
  /** the share of its own colour a house keeps in the haze (hours.ts), and how far the lens is outside the city (`outsideOf`) */ private readonly kept = common(0); private readonly outside = common(0);
  /** before the city's own walls: how much of the last sun is in the haze, and how bright it is in the open (hours.ts, `walls`) */ private readonly walls = common(new THREE.Vector2(0.45, 1));
  private readonly lit = common(1); private readonly homes = common(1); private readonly dusk = common(1);
  /** TSL: 0 up to 55 m from the lens, 1 from 160 on */
  private readonly afar: N = smoothstep(55, 160, length(positionWorld.sub(cameraPosition)));
  /** for the walls (look.ts): how strongly windows, signs and lanterns shine; those far off more than by themselves, for the evening sun on the walls round them drowns them */
  readonly shines: N = this.lit.mul(mix(1, this.homes, this.afar));
  private readonly sunColour = colour(); private readonly sky = colour(); private readonly ground = colour();
  readonly horizon = new HarbourLight();
  readonly firelight = new Firelight();
  private readonly skyline = this.horizon.skyline; private readonly under = this.horizon.under; private readonly glow = this.horizon.glow;
  private readonly way = common(new THREE.Vector3(0, 1, 0)); private readonly which = common(0); private readonly thrown = common(1); private readonly far = this.horizon.lamps; private readonly least = common(0.2); private readonly own = common(0); private readonly he = common(new THREE.Vector3()); private readonly haze = common(new THREE.Vector2());
  private readonly sun = new THREE.DirectionalLight(0xffffff, 1); private readonly at = new THREE.Vector3(1e9, 0, 0); private readonly gets: Uint8Array<ArrayBuffer>;
  readonly shade = new ShadeInTurns(this.sun);
  private readonly light: THREE.Data3DTexture; /** the same in blocks of 16 m: what the streets round a place shine with, for the haze */ private readonly streets: THREE.Data3DTexture; private readonly suns: THREE.Data3DTexture;
  private readonly lens: Record<string, number> = {};

  constructor(private readonly file: CityLightFile = OPEN, /** without these, to measure what each costs: shade, glow, sun */ private readonly without: ReadonlySet<string> = new Set()) {
    const make = (fine: Uint8Array<ArrayBuffer>, format: THREE.PixelFormat, by = 1): THREE.Data3DTexture => { const { data, n } = by > 1 ? blocks(fine, file.n, by) : { data: fine, n: file.n }, t = new THREE.Data3DTexture(data, ...n); t.format = format as never; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
    const all = typeof file.cells === 'string' ? bytesOf(file.cells) : file.cells, n = all.length / 6, some = (from: number, many: number): Uint8Array<ArrayBuffer> => { const to = new Uint8Array(n * many); for (let k = 0; k < many; k++) for (let i = 0, o = (from + k) * n; i < n; i++) to[i * many + k] = all[o + i]!; return to; };
    this.gets = some(4, 2); this.light = make(some(0, 4), THREE.RGBAFormat); this.suns = make(this.gets, THREE.RGFormat); this.streets = make(some(0, 4), THREE.RGBAFormat, 4);
  }
  /** TSL: a place in the two pictures */
  private where(p: N): N { const { low, n, cell } = this.file; return p.sub(vec3(...low)).div(vec3(...n).mul(cell)); }
  /** TSL: the light of lamps in the air there, and the share of open sky */
  air(p: N): { lamps: N; open: N } { const c: N = (texture3D(this.light, this.where(p)) as N).level(0).toVar(); const l: N = c.rgb.mul(c.rgb).mul(SUNS.most).toVar(); /* (right before a shop no more than the eye can take) */ return { lamps: l.div(max(l.r, max(l.g, l.b)).mul(0.35).add(1)), open: c.a }; }

  /** Seconds of simulation time at the wharves. */
  readonly tide = common(0);
  private bank: ReturnType<typeof oppositeBank> | null = null;
  private pavement?: THREE.DataTexture;
  private terrain: ReturnType<HarbourLight['terrain']> | null = null;
  private dome: ReturnType<typeof dome> | null = null;
  private clouds?: Clouds;

  private behind(d: N): N { return this.horizon.behind(d, cameraPosition, this.tide, this.clouds, !!this.terrain, this.pavement); }
  /** TSL: 1 where no sky gets in, 0 in the open */ private shut(open: N): N { return smoothstep(0.02, 0.3, open).oneMinus(); }
  /** TSL: 1 in the city, 0 from 8 m outside it on */
  private within(p: N): N { const { low, n, cell } = this.file, half = n.map((v) => (v * cell) / 2), off: N = p.sub(vec3(...low).add(vec3(...half))).abs().sub(vec3(...half)); return smoothstep(0, 8, max(off.x, max(off.y, off.z))).oneMinus(); }
  /** TSL: the haze before what stands there: thicker far down, dark where little sky gets in, the last sun in it, and the glow of the lamps that burn in it. Each row of houses farther back is lighter and cooler than the one before it, and what burns shines through */
  private veil(clarity?: N, audit = false): N {
    // (nothing of it nearer than CLEAR: there no sum is made and no picture read)
    const seen: N = (output as N).toVar(), to: N = positionWorld.sub(cameraPosition), long: N = length(to).toVar();
    if (audit && clarity) {
      const weight: N = this.farClarityWeight(long,this.within(positionWorld),clarity);
      // Diagnostic scene-pass fixed high-HDR IDs (never a gameplay image). At MSAA4 an eligible
      // source sample contributes red >=256 to the resolve; no protected far/near marker has red.
      // Codes: eligible magenta, <=130m green, emissive blue, other protected cyan.
      const glow: N = max(emissive.r,max(emissive.g,emissive.b));
      const id: N = select(weight.greaterThan(0),vec3(1024,0,1024),
        select(long.lessThanEqual(130),vec3(0,1024,0),
        select(glow.greaterThan(0),vec3(0,0,1024),vec3(0,1024,1024))));
      return vec4(id,output.a);
    }
    If(long.greaterThan(CLEAR), () => { seen.assign(this.hazed(to, long, clarity)); }); return seen;
  }
  private hazed(to: N, long: N, clarity?: N): N {
    const d: N = to.div(max(long, 1e-3)), height: N = positionWorld.y.add(cameraPosition.y).mul(0.5), thick: N = max(this.haze.x, this.haze.y.mul(exp(max(height.sub(120), 0).mul(-Math.LN2 / 130))));
    // (it has the colour of the streets nearest to what one sees: warm over shops, green by their signs. Asked some metres before the wall, on the eye's side, in blocks of 16 m)
    const round: N = (texture3D(this.streets, this.where(positionWorld.sub(d.mul(min(long.mul(0.3), 12))))) as N).level(0).toVar(), lamps: N = round.rgb.mul(round.rgb).mul(SUNS.most), open: N = round.a, sunward: N = max(dot(d, this.horizon.way), 0), own: N = this.within(positionWorld).toVar(), sun: N = this.glow.mul(pow(sunward, 5)).mul(mix(0.45, this.walls.x, own));
    // (before the city's own walls it is darker and has less of the sun: towards the sunset it lay before whole towers as one flat pink sheet, and their dark sides and windows were gone)
    // (in the open it goes over into what stands behind it all, the dark plain below the skyline and the sky above it (`behind`), or a tower far off is a piece of pale paper before it)
    const far: N = mix(this.under.mul(mix(1.25, 0.5, smoothstep(-0.05, -0.42, d.y))), this.skyline, smoothstep(-0.09, 0.14, d.y)).add(sun).mul(mix(1, this.walls.y, own)), near: N = mix(this.under, this.skyline, smoothstep(-0.25, 0.2, d.y)).add(sun).mul(this.rows.x);
    // (nothing up to CLEAR, then every row of houses clearly more; what burns loses half as much of its light as a wall does. From outside the whole city lay in one brown: there a share of each house stays, mixed in, so that the rows still part)
    const pass: N = mix(this.kept.mul(this.outside).mul(own), 1, exp(max(long.sub(CLEAR), 0).mul(thick).negate())).toVar(), burns: N = smoothstep(1, 3, max(output.r, max(output.g, output.b))).mul(this.rows.z), cool: N = mix(vec3(1), vec3(0.72, 0.92, 1.3), pass.oneMinus().mul(this.rows.w).mul(open.mul(0.7).oneMinus()));
    const from: N = this.horizon.lightning.city;
    const scatter = from.w.mul(open).mul(max(0, dot(d, from.xyz)).mul(.62).add(.16));
    const air: N = mix(near, far, open).mul(cool).add(lamps.mul(this.rows.y).mul(this.thrown)).add(vec3(.39, .58, .98).mul(scatter));
    // The unmodified source branch is still used by every material except the explicit optional far city variant.
    if (!clarity) return vec4(mix(air, output.rgb, mix(pass, sqrt(pass), burns)), output.a);
    const transmission: N = mix(pass, sqrt(pass), burns);
    const seen: N = vec4(mix(air, output.rgb, transmission), output.a).toVar();
    const strength: N = this.farClarityWeight(long, own, clarity);
    // The original source air/scatter/cool/height, lighting, film and stock burns term stay unchanged.
    // Retain a bounded fraction of original source wall signal, never more than 48% of the remaining veil.
    // Explicit branch avoids arithmetic changes for weight zero and all protected source fragments.
    If(strength.greaterThan(0), () => {
      seen.assign(vec4(mix(air,output.rgb,mix(transmission,1,strength)),output.a));
    });
    return seen;
  }

  /** TSL: what falls on a face that looks along `n`, but for the sun, in this `air`. The walls ask it at every dot, and everybody who stands before them with the air at their corners (src/look/light/light.ts, `plain`) */
  falls({ lamps, open }: { lamps: N; open: N }, n: N, /** on somebody who stands there, not on a wall */ somebody = false): N {
    const to: N = positionWorld.sub(this.he), d: N = length(to);
    // (and a weak warm light that goes with him: it falls from the eye's side, a little from above, and is gone after 9 m)
    const mine: N = vec3(1, 0.8, 0.6).mul(this.own).mul(smoothstep(9, 0, d)).mul(max(dot(n, normalize(cameraPosition.sub(positionWorld).add(vec3(0, 1.5, 0)))), 0).mul(0.75).add(0.25));
    const from: N = this.horizon.lightning.city;
    const pulse = max(0, dot(n, from.xyz)).mul(1.24).add(.19).mul(from.w).mul(open);
    const all: N = mix(this.ground, this.sky, n.y.mul(0.5).add(0.5)).mul(mix(this.least, 1, open)).add(vec3(.53, .79, 1.25).mul(pulse));
    return (somebody ? all.mul(mix(1, this.folk, this.shut(open))) : all).add(lamps.mul(this.thrown)).add(mine);
  }

  /** the city's look in this light, for Page.open */
  readonly look = (material: THREE.Material, roofs?: THREE.Texture) => (renderer: THREE.WebGPURenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, tier: Tier): Look => {
    this.firelight.mount(scene);
    renderer.toneMapping = THREE.NoToneMapping; scene.background = null; scene.fog = null;
    const phone = tier.name === 'phone', all = new THREE.AmbientLight(0xffffff, 1), s = this.sun, c = s.shadow.camera;
    s.castShadow = !this.without.has('sun'); s.shadow.mapSize.setScalar(tier.shadowMap); Object.assign(c, { left: -NEAR, right: NEAR, top: NEAR, bottom: -NEAR, near: 1, far: 320 }); s.shadow.normalBias = 0.06; s.shadow.bias = -0.0004; (s.shadow as N).filterNode = softShade(!phone); s.shadow.autoUpdate = false; (s.shadow as N).shadowNode = this.shade;
    // (a place is read half a cell off the wall, so that no wall reads its own inside)
    const off: N = positionWorld.add(normalWorld.mul(this.file.cell * 0.6));
    (all as N).colorNode = Fn(() => {
      const all: N = this.falls(this.air(off), normalWorld).add(this.firelight.falls(positionWorld, normalWorld));
      return this.pools ? all.add(this.pools.falls(positionWorld, normalWorld)) : all;
    })();
    (s as N).colorNode = Fn(() => { const two: N = (texture3D(this.suns, this.where(off)) as N).level(0); return this.sunColour.mul(smoothstep(0.08, 0.7, mix(two.r, two.g, this.which))).mul(mix(1, this.dusk, this.afar)); })();
    scene.add(all, s, s.target); (scene as N).backgroundNode = null; (scene as N).fogNode = Fn(() => this.veil())();
    this.dark = darkPicture(renderer, scene, camera, { phone, haze: this.firelight.air(camera, this.haze), shade: !this.without.has('shade'), glow: !this.without.has('glow') }); for (const k of ['exposure', 'saturation', 'contrast', 'eye']) this.lens[k] = this.dark.tone[k].value as number;
    this.clouds = new Clouds(phone);
    this.terrain = this.horizon.terrain(phone, renderer.reversedDepthBuffer);
    this.dark.clear(this.terrain.material); scene.add(this.terrain);
    const lots = waterfront(phone);
    this.pavement = pavement(lots,phone,coast);
    this.dome = dome(direction => this.behind(direction), renderer.reversedDepthBuffer);
    this.dark.clear(this.dome.material); scene.add(this.dome);
    this.bank = oppositeBank(this.horizon.way, this.under, this.far, phone, renderer.reversedDepthBuffer, this.tide, this.horizon.lightning.source, lots, roofs); this.dark.clear(this.bank.material); scene.add(this.bank);
    this.set(this.now);
    return { material, light: (feet) => { (this.he.value as THREE.Vector3).set(feet.x, feet.y + 1.1, feet.z); this.pools?.follow(feet); this.follow(feet); }, draw: () => { const e = camera.matrixWorld.elements; this.outside.value = outsideOf([e[12]!, e[13]!, e[14]!], this.file); this.dark!.render(); } };
  };

  /** Shared exact shader weight for the candidate and independent raw scene-pass audit marker. */
  private farClarityWeight(long: N, own: N, clarity: N): N {
    // +128 denotes upper corner, varying mixes the already decoded kind, exactly as native cityWalls.
    const byte: N = floor(attribute('tone', 'vec4').x.mul(255).add(.5)), hi: N = step(127.5, byte);
    const kind: N = floor(varying(byte.sub(hi.mul(128))).add(.5));
    const upright: N = smoothstep(.66,.48,normalWorldGeometry.y.abs());
    const housing: N = kind.greaterThanEqual(64).and(kind.lessThanEqual(80));
    const masonry: N = kind.equal(1).or(kind.equal(16)).or(kind.equal(17)).or(kind.equal(21));
    const material: N = kind.equal(19).or(kind.equal(25)).or(kind.equal(27));
    const family: N = select(housing, float(1), select(masonry, float(.88), select(kind.equal(4), float(.82), select(material, float(.65), float(0)))));
    const glow: N = max(emissive.r,max(emissive.g,emissive.b));
    const distance: N = smoothstep(130,280,long).mul(smoothstep(590,820,long).oneMinus());
    // Exact stock for any source emissive signal, including lit procedural windows.
    const strength: N = min(max(clarity,0),.48).mul(distance).mul(own).mul(upright).mul(family);
    return select(glow.lessThanEqual(0),strength,float(0));
  }

  /**
   * Diagnostic opt-in material only for existing far city Cells/Whole retained source geometry.
   * Near, horizon, sky, water, actors, district dressing and stock material keep original fogNode.
   * The clone uses the same original cityWalls material nodes, no extra vertex data or lighting.
   * Called after Day.look mounts original source fog. Explicit cache salt prevents reuse of stock pipeline.
   */
  farClarity(material: THREE.MeshStandardNodeMaterial, amount: N, audit = false): THREE.MeshStandardNodeMaterial {
    const far = material.clone(), cache = far.customProgramCacheKey.bind(far), stockFog = far.setupFog.bind(far);
    const veil: N = Fn(() => this.veil(amount,audit))();
    far.customProgramCacheKey = () => cache() + ':city-far-clarity-v2:' + Number(audit);
    far.setupFog = (builder: N, node: N): N => {
      if (!builder.fogNode) return stockFog(builder,node);
      output.assign(node);
      return vec4(veil.toVar());
    };
    far.name = 'Existing city FAR source veil retention (opt-in)';
    return far;
  }

  /** the city is left: its pictures and passes go */
  dispose(): void {
    this.clouds?.dispose(); this.clouds = undefined;
    this.pavement?.dispose(); this.pavement = undefined;
    this.terrain?.removeFromParent(); this.terrain?.geometry.dispose(); this.terrain?.material.dispose(); this.terrain = null;
    this.dome?.removeFromParent(); this.dome?.geometry.dispose(); this.dome?.material.dispose(); this.dome = null;
    this.bank?.removeFromParent(); this.bank?.geometry.dispose(); this.bank?.material.dispose(); this.bank = null; this.pools?.dispose(); this.firelight.dispose(); this.light.dispose(); this.suns.dispose(); this.streets.dispose(); this.sun.dispose(); this.dark?.dispose(); this.dark = null; }

  set(name: keyof typeof HOURS): void {
    const h = HOURS[name]; this.now = name; const put = (u: N, v: readonly number[]): void => { (u.value as THREE.Color).setRGB(v[0]!, v[1]!, v[2]!); };
    for (const [u, v] of [[this.sunColour, h.sun], [this.sky, h.sky], [this.ground, h.ground]] as const) put(u, v);
    this.horizon.fixed(name);
    (this.way.value as THREE.Vector3).set(...SUNS[name].dir); this.which.value = name === 'noon' ? 1 : 0; this.thrown.value = h.thrown; this.lit.value = h.lit; this.homes.value = h.homes; this.dusk.value = h.dusk; this.least.value = h.least; this.own.value = h.own; (this.haze.value as THREE.Vector2).set(...h.haze); (this.rows.value as THREE.Vector4).set(...h.rows); this.folk.value = h.folk; this.kept.value = h.kept; (this.walls.value as THREE.Vector2).set(...h.walls); this.at.setScalar(1e9);
    const { dark } = this; if (!dark) return; ['exposure', 'saturation', 'contrast', 'eye'].forEach((k, i) => { dark.tone[k].value = this.lens[k]! * [...h.lens, h.eye][i]!; }); if (dark.tone.glowFrom) dark.tone.glowFrom.value = h.glowFrom; dark.anew();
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
