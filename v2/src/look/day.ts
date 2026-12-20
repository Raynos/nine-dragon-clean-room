// Day: the light of the open city, chosen by height and never by a switch. From DAY.full metres
// up the city stands in sun: one sun with a real shadow near the hero and a cheap one far off, the
// sky's own light, a sky with tall white clouds, and haze that pales far towers to blue. Below
// DAY.dark the night rig (lamps, neon, mist) is all there is; between the two, both.
//
// Two measures of "how much day": `k` is the hero's (exposure, sun, sky and haze are one per
// frame), `at(p)` is a surface's own (a lamp deep in a well still glows while the roofs are in sun).
import * as THREE from 'three/webgpu';
import { shadowGeometry } from './detail';
import {
  abs, atan, attribute, cameraPosition, clamp, dot, exp, float, length, max, min, mix, normalWorldGeometry, normalize, positionWorld, pow, smoothstep, step,
  texture, uniform, uv, vec2, vec3, vec4,
  floor, fract,
} from './tsl';

type N = any;

/** The day, as data. */
export const DAY = {
  /** where the sun stands: degrees clockwise from north (north is -z, east is +x), and degrees above the horizon.
   *  The planner's: south-west and 60 degrees up, the same for the whole city. */
  sun: { bearing: 225, height: 60 },
  /** metres: at and below `dark` it is night; at and above `full` it is day */
  dark: 150,
  full: 240,
  sunColor: [1.0, 0.93, 0.82] as const,
  sunPower: 5.8,
  /** the late, gold day (Day.gold): the sun, the horizon, the zenith, the sky's fill and the bounce at their warmest */
  gold: { sun: [1.0, 0.7, 0.38], horizon: [1.0, 0.68, 0.4], zenith: [0.17, 0.25, 0.58], sky: [0.82, 0.66, 0.66], bounce: [0.52, 0.36, 0.2] } as const,
  /** the picture's exposure by day, and how far its tones are pulled apart (post.ts) */
  exposure: 0.68,
  depth: 0.5,
  /** the sky's light on an upward face and the bounce on a downward one, as radiance */
  sky: [0.58, 0.7, 1.0] as const,
  bounce: [0.42, 0.36, 0.29] as const,
  skyPower: 1.5,
  /** what the sunlit paving throws back up at walls and the undersides of things */
  ground: [1.0, 0.84, 0.62] as const,
  groundPower: 0.62,
  /** what sunlit walls throw into a street that lies in shadow under them, onto its floor most */
  streetPower: 0.85,
  /** how much of the sun comes through a cloth roof */
  veil: 0.46,
  zenith: [0.06, 0.2, 0.7] as const,
  horizon: [0.42, 0.64, 1.0] as const,
  /** haze: share of light lost per metre at the hero's own height, and the height over which it thins by e */
  haze: 0.0012,
  hazeHeight: 150,
  /** the real shadow reaches this far from the hero; the cheap one this far */
  near: 36,
  far: 320,
};

export function sunDirection(bearing: number, height: number, out = new THREE.Vector3()): THREE.Vector3 {
  const b = (bearing * Math.PI) / 180, h = (height * Math.PI) / 180;
  return out.set(Math.sin(b) * Math.cos(h), Math.sin(h), -Math.cos(b) * Math.cos(h));
}

/** How much day there is at a height, 0 to 1. */
export function dayAt(y: number): number {
  const t = Math.min(1, Math.max(0, (y - DAY.dark) / (DAY.full - DAY.dark)));
  return t * t * (3 - 2 * t);
}

const FAR_LAYER = 5;
/** the picture from above holds heights from its base to this far over it (m); taller things read as that tall */
const TOP_RANGE = 160;

/**
 * The city cut open to the sun, until the opened plan is built: nothing of the old massing is drawn above
 * `floor` metres inside `rect` unless it stands in one of the planner's named blocks, which keep their own
 * tops (docs/v2/city-plan.json `mass`, as of the opened plan). Only what is drawn changes; what is solid does not.
 */
export const OPEN = {
  /** x0, z0, x1, z1: where the cut applies */
  rect: [-130, -160, 250, 250] as const,
  /** the fifth floor over Dragon Gate Square's ground at 260 m */
  floor: 278,
  /** x0, z0, x1, z1, top */
  blocks: [
    [74, -150, 200, -50, 330], [40, -245, 200, -175, 328], [25, -125, 85, -50, 430], [52, -103, 68, -87, 500],
    [50, 75, 200, 160, 326], [105, -50, 250, -12, 290], [105, 12, 250, 75, 282], [20, 90, 50, 230, 280],
    [-245, -150, -155, -40, 400], [-130, -130, -30, -70, 284], [-35, -172, 11, -150, 325],
  ] as const,
  on: true,
};

/** The height above which nothing of the old city is drawn at (x, z). */
export function limitAt(x: number, z: number): number {
  const r = OPEN.rect;
  if (!OPEN.on || x < r[0] || x > r[2] || z < r[1] || z > r[3]) return 510;
  let top: number = OPEN.floor;
  for (const b of OPEN.blocks) if (x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3]) top = Math.max(top, b[4]);
  return top;
}

/** limitAt as a texture: 2 m a texel over the city's 512 m; a byte holds half the height. */
function limitTexture(): THREE.DataTexture {
  const n = 256, data = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const v = Math.min(255, Math.round(limitAt(-256 + (i + 0.5) * 2, -256 + (j + 0.5) * 2) / 2));
    data.set([v, v, v, 255], (j * n + i) * 4);
  }
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
}

export class Day {
  /**
   * Set before any material is made: the day is then by openness and not by height. How much of the sky a place sees
   * comes from this field (lamps.ts, bakeDay), the sun's bounce is in the field's own light, and lamps are lit where
   * the sky is not. For a deep street cut by shafts of sun.
   */
  field: { skyAt(p: N): N; cell: number } | null = null;
  /** the hero's day, 0 night to 1 day: set by apply() */
  readonly k = uniform(0);
  /** 1: day by height; 0: always night (the proof corner) */
  readonly on = uniform(1);
  readonly band = uniform(new THREE.Vector2(DAY.dark, DAY.full));
  /** towards the sun */
  readonly sunDir = uniform(sunDirection(DAY.sun.bearing, DAY.sun.height));
  readonly sunColor = uniform(new THREE.Color(...DAY.sunColor));
  readonly zenith = uniform(new THREE.Color(...DAY.zenith));
  readonly horizon = uniform(new THREE.Color(...DAY.horizon));
  readonly haze = uniform(DAY.haze);
  /** 0 the blue day, 1 the gold one: clouds take it here, the rest in applyLight */
  readonly warm = uniform(0);
  /**
   * Turn the day towards a late, warm gold: `k` from 0 (the blue day) to 1. The sun's colour, the horizon, the zenith,
   * the clouds' lit sides, the sky's fill and the bounce move; the sun stays where it is, so no shadow is drawn
   * again. A caller eases `k` itself. It is a handful of numbers a frame and builds nothing.
   */
  gold(k: number): void { this.warm.value = Math.min(1, Math.max(0, k)); }
  /** the height the haze is measured from: the hero's */
  readonly ref = uniform(260);
  /** the height of the paving the hero stands on: what the sun bounces off */
  readonly ground = uniform(260);
  /** how much of the lamps' light is left in full day */
  readonly lampsLeft = uniform(0.1);

  // ---- the far shadow: the city's blocks drawn once from the sun, kept until the hero has moved on ----
  private farRT: THREE.RenderTarget;
  private farCam: THREE.OrthographicCamera;
  private farScene = new THREE.Scene();
  private farMat: THREE.MeshBasicNodeMaterial;
  private farM = uniform(new THREE.Matrix4());
  private farOn = uniform(0);
  private twins = new Map<THREE.Mesh, THREE.Mesh>();
  private farAtPos = new THREE.Vector3(1e9, 0, 0);
  /** set by hold(): the far shadow covers one place and is drawn once */
  private held: THREE.Vector3 | null = null;
  private reach = DAY.far;
  /** the far shadow's offsets and softness, in metres: they shrink with its reach */
  private farBias = uniform(new THREE.Vector3(0.9, 1.2, 2.2));
  /** how many metres of the sun's ray the far shadow's depth runs over: the fewer, the finer its half floats */
  private farRange = uniform(1599);
  private farSig = '';
  // ---- the picture from above: how high the built city stands over each spot, drawn once, and from it how much
  // of the sky the open ground sees. One read of each gives a surface its shade under a balcony, an awning or a
  // deck, the dark where a wall meets the floor, and the dusk of a narrow lane: on the phone too, which has no
  // screen-space shade.
  private topRT: THREE.RenderTarget;
  private airRT: THREE.RenderTarget;
  private topCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 2000);
  private topMat: THREE.MeshBasicNodeMaterial;
  /** the same for cloth roofs, written below zero: what lies under one keeps half its sky */
  private topVeil: THREE.MeshBasicNodeMaterial;
  private clothRT: THREE.RenderTarget;
  private clothMat: THREE.MeshBasicNodeMaterial;
  // ---- cloth roofs in the far shadow: a picture of their own from the sun, since part of the sun comes through ----
  private veilRT: THREE.RenderTarget;
  private veilScene = new THREE.Scene();
  private veilTwins = new Map<THREE.Mesh, THREE.Mesh>();
  private topM = uniform(new THREE.Matrix4());
  private topBase = uniform(0);
  private topMetre = uniform(1 / 600);
  private topOn = uniform(0);
  private low = 0;
  farMs = 0;
  farCount = 0;

  constructor(private noise: THREE.Texture, private time: N, phone: boolean, bakedOpenness = false) {
    const size = phone ? 1024 : 2048;
    const depthless = phone && bakedOpenness;
    // These Stack maps only sample one ordered quantity. A reduction in
    // the colour attachment keeps the nearest shadow caster or highest roof
    // with no separate depth storage.
    const reduce = (equation: typeof THREE.MinEquation | typeof THREE.MaxEquation) => depthless ? {
      transparent: true, forceSinglePass: true, depthTest: false, depthWrite: false,
      blending: THREE.CustomBlending, blendEquation: equation,
      blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    } : {};
    this.farRT = new THREE.RenderTarget(size, size, { type: THREE.HalfFloatType, format: THREE.RedFormat, depthBuffer: !depthless, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.farRT.texture.name = 'far-shadow';
    this.farCam = new THREE.OrthographicCamera(-DAY.far, DAY.far, DAY.far, -DAY.far, 1, 1600);
    this.farCam.layers.set(FAR_LAYER);
    this.farMat = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false, ...reduce(THREE.MinEquation) });
    // what is stored is how far along the sun's ray the surface is, 0 at the sun's end to 1
    const d = this.farM.mul(vec4(positionWorld, 1)).z;
    this.farMat.colorNode = vec4(d, d, d, 1);
    this.farMat.opacityNode = this.below(positionWorld);
    this.farMat.alphaTest = 0.5;
    // (red is the height; green is 1 where the highest thing is a cloth roof. Two numbers that each blend from one
    // texel to the next: a height with its sign turned for cloth did not, and drew a wavy line round every cloth)
    // With a baked openness field, the roof image is read only for the
    // height of a cloth reflection. Its material flag is unused.
    this.topRT = new THREE.RenderTarget(2048, 2048, {
      type: THREE.HalfFloatType, format: depthless ? THREE.RedFormat : THREE.RGFormat,
      depthBuffer: !depthless, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
    });
    this.topRT.texture.name = 'top-height';
    this.airRT = new THREE.RenderTarget(1024, 1024, { depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.airRT.texture.name = 'top-air';
    this.topCam.layers.set(FAR_LAYER);
    this.topMat = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false, ...reduce(THREE.MaxEquation) });
    const hgt = clamp(positionWorld.y.sub(this.topBase).div(TOP_RANGE), 0, 1);
    this.topMat.colorNode = vec4(hgt, 0, 0, 1);
    this.topMat.opacityNode = this.below(positionWorld);
    this.topMat.alphaTest = 0.5;
    this.topVeil = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false, ...reduce(THREE.MaxEquation) });
    this.topVeil.colorNode = vec4(hgt, 1, 0, 1);
    // the cloth roofs' own colours from above: what a pool under them has in it
    this.clothRT = new THREE.RenderTarget(1024, 1024, { depthBuffer: true, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.clothRT.texture.name = 'top-cloth';
    this.clothMat = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false });
    this.clothMat.colorNode = vec4(attribute('aCol', 'vec4').rgb, 1);
    this.veilRT = new THREE.RenderTarget(size, size, { type: THREE.HalfFloatType, format: THREE.RedFormat, depthBuffer: !depthless, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.veilRT.texture.name = 'far-veil';
  }

  /** TSL: where (x, z) falls in the picture from above */
  private topUV(x: N, z: N): N { return this.topM.mul(vec4(x, 0, z, 1)).xy; }
  /**
   * TSL: how open to the sky a surface at `p` facing `n` is, 1 in the open. Less under a balcony, an awning, a tree
   * or a deck (the lower the cover the darker), low on a wall where it meets a floor, and on paving beside walls.
   */
  openAt(p: N, n: N): N {
    // (the deepest lane still has the light of the walls of the walls: a quarter)
    if (this.field) return mix(float(1), clamp(this.field.skyAt(p.add(n.mul(this.field.cell * 0.75))).mul(1.6), 0.3, 1), this.k);
    // (a wall is asked 1.3 m out from itself: past its own roof's edge, which shades it in the kit's own way)
    const at = this.topUV(p.x.add(n.x.mul(1.3)), p.z.add(n.z.mul(1.3)));
    const top = texture(this.topRT.texture, at).level(0), above = top.r.mul(TOP_RANGE).add(this.topBase).sub(p.y);
    // (under cloth half the sky is still there)
    const cover = smoothstep(0.25, 0.8, above).mul(exp(max(above, 0).div(-7)).mul(0.42).add(0.36)).mul(mix(float(1), float(0.45), top.g));
    const wall = clamp(float(1).sub(abs(n.y).mul(1.5)), 0, 1);
    const foot = wall.mul(float(1).sub(smoothstep(0.0, 1.1, above.negate()))).mul(step(above, 0.25)).mul(0.42);
    // (0.7 m before a wall half the ways round are the wall itself: what is left over says how narrow the lane is)
    const seen = texture(this.airRT.texture, at).level(0).r;
    const air = mix(float(1), mix(seen, clamp(seen.mul(1.75), 0, 1), wall), step(above, 0.5).mul(step(-0.2, n.y)));
    const open = float(1).sub(cover).mul(float(1).sub(foot)).mul(air);
    return mix(float(1), open, this.topOn.mul(this.at(p)));
  }

  private limit = limitTexture();
  /** TSL: 1 where the old city is still drawn at `p`, 0 where it is cut away to let the sun in */
  below(p: N): N { return step(p.y, texture(this.limit, p.xz.add(256).div(512)).level(0).r.mul(510).add(0.02)); }

  /** TSL: how much day there is at `p`, 0 to 1 */
  at(p: N): N {
    if (this.field) return smoothstep(0.05, 0.32, this.field.skyAt(p)).mul(this.k).mul(this.on);
    return smoothstep(this.band.x, this.band.y, p.y).mul(this.on);
  }
  /** TSL: what is left of the lamps' light at `p` (by openness it is baked into the field) */
  lamps(p: N): N { return this.field ? float(1) : mix(float(1), this.lampsLeft, this.at(p)); }

  /** TSL: 1 where the sun reaches `p` past the far city, 0 in a tower's shadow */
  farAt(p: N, n: N, fine = true): N {
    const c = this.farM.mul(vec4(p.add(n.mul(this.farBias.x)).add(this.sunDir.mul(this.farBias.y)), 1));
    const one = (uv: N): N => clamp(texture(this.farRT.texture, uv).level(0).r.sub(c.z).mul(this.farRange.div(this.farBias.z)).add(1), 0, 1);
    // four texels, each compared and then blended: an edge is a slope a texel wide and not a staircase
    const size = this.farRT.width, st = c.xy.mul(size).sub(0.5), at = floor(st), f = fract(st);
    const tap = (i: number, j: number): N => one(at.add(vec2(i + 0.5, j + 0.5)).div(size));
    const lit = fine ? mix(mix(tap(0, 0), tap(1, 0), f.x), mix(tap(0, 1), tap(1, 1), f.x), f.y) : one(c.xy);
    const inside = step(0.002, c.x).mul(step(c.x, 0.998)).mul(step(0.002, c.y)).mul(step(c.y, 0.998));
    // under a cloth roof part of the sun is still there
    const oneV = (uv: N): N => clamp(texture(this.veilRT.texture, uv).level(0).r.sub(c.z).mul(this.farRange.div(this.farBias.z)).add(1), 0, 1);
    const tapV = (i: number, j: number): N => oneV(at.add(vec2(i + 0.5, j + 0.5)).div(size));
    const veil = fine ? mix(mix(tapV(0, 0), tapV(1, 0), f.x), mix(tapV(0, 1), tapV(1, 1), f.x), f.y) : oneV(at.add(0.5).div(size));
    return mix(float(1), lit.mul(mix(float(DAY.veil), float(1), veil)), inside.mul(this.farOn));
  }

  /**
   * TSL: the sun come back up off the paving, on a surface at `p` facing `n`: most on the undersides of things and
   * low on walls, none on what faces up, and only where the paving in front of the wall is itself in sun.
   */
  bounceAt(p: N, n: N): N {
    if (this.field) return vec3(0, 0, 0);
    const face = clamp(float(0.5).sub(n.y.mul(0.6)), 0, 1);
    const fall = exp(max(p.y.sub(this.ground), 0).div(-12)).mul(0.64).add(0.36);
    const before = vec3(p.x.add(n.x.mul(4)), this.ground.add(0.4), p.z.add(n.z.mul(4)));
    const sun = this.farAt(before, vec3(0, 1, 0), false).mul(0.8).add(0.2);
    return vec3(DAY.ground[0], DAY.ground[1], DAY.ground[2]).mul(DAY.groundPower).mul(face).mul(fall).mul(sun).mul(this.at(p)).add(this.streetAt(p, n));
  }
  /**
   * TSL: the light a shaded street has from the sunlit walls over it. Where the air two storeys up is in the sun,
   * so are the walls there, and they light the floor below: a street under a beam or a row of houses is in soft
   * warm light and not in a hole.
   */
  streetAt(p: N, n: N): N {
    if (this.field) return vec3(0, 0, 0);
    const over = this.farAt(vec3(p.x.add(n.x.mul(2.5)), p.y.add(7), p.z.add(n.z.mul(2.5))), vec3(0, 1, 0), false);
    // The houses across the street from the sun stand in it when the street does not, and so do the upper storeys
    // of a deep court: a road under a railway or between tall rows has their light, a little less of it.
    const from = normalize(this.sunDir.xz);
    const across = this.sunAt(vec3(p.x.sub(from.x.mul(8)), p.y.add(6), p.z.sub(from.y.mul(8))));
    const high = this.sunAt(vec3(p.x.sub(from.x.mul(7)), p.y.add(24), p.z.sub(from.y.mul(7))));
    const lit = max(over, max(across.mul(0.85), high.mul(0.62)));
    const face = clamp(n.y.mul(0.3).add(0.7), 0, 1);
    // (and a street under a deck has the light of its two open ends)
    return vec3(DAY.ground[0], DAY.ground[1], DAY.ground[2]).mul(DAY.streetPower).mul(face).mul(lit.mul(0.68).add(0.32)).mul(this.at(p));
  }
  /** TSL: 1 where the sun reaches the open air at `p` past the far city, by one read: no cloth, no blend */
  sunAt(p: N): N {
    const c = this.farM.mul(vec4(p.add(this.sunDir.mul(this.farBias.y)), 1));
    const lit = clamp(texture(this.farRT.texture, c.xy).level(0).r.sub(c.z).mul(this.farRange.div(this.farBias.z)).add(1), 0, 1);
    const inside = step(0.002, c.x).mul(step(c.x, 0.998)).mul(step(0.002, c.y)).mul(step(c.y, 0.998));
    return mix(float(1), lit, inside.mul(this.farOn));
  }
  /**
   * TSL: the cloth roof that a ray from `p` going up along `d` meets, as its colour and (in a) how much of the ray
   * meets cloth at all. The cloths hang some 8 m over a road: the ray is taken to that height, then to the height
   * the picture from above has there.
   */
  clothOver(p: N, d: N): N {
    const run = d.xz.div(max(d.y, 0.14));
    const first = texture(this.topRT.texture, this.topUV(p.x.add(run.x.mul(8)), p.z.add(run.y.mul(8)))).level(0);
    const up = clamp(first.r.mul(TOP_RANGE).add(this.topBase).sub(p.y), 3, 16);
    const hit = this.topUV(p.x.add(run.x.mul(up)), p.z.add(run.y.mul(up)));
    const c = texture(this.clothRT.texture, hit).level(0);
    return vec4(c.rgb.div(max(c.a, 0.05)), c.a.mul(this.topOn));
  }
  /** TSL: the sun through something thin (cloth, a leaf, paper) seen from its shaded side */
  throughAt(p: N, n: N): N {
    const back = max(dot(n.negate(), this.sunDir), 0);
    return this.sunColor.mul((DAY.sunPower / Math.PI) * 0.6).mul(back).mul(this.farAt(p, n.negate(), false)).mul(this.at(p));
  }

  /**
   * How much of its own glow a lit thing keeps at `p` by day (`low` is its share in the open sun). In a city by
   * openness the deep keeps its lamps on: windows, shop rooms and neon burn all day there.
   */
  kept(p: N, low: number): N { return mix(float(1), float(this.field ? low + (1 - low) * 0.6 : low), this.at(p)); }

  /** for a material's receivedShadowNode: the real shadow times the far one */
  readonly received = (shadow: N): N => shadow.mul(this.farAt(positionWorld, normalWorldGeometry));

  /** TSL: the day sky in direction `d` */
  skyAt(d: N): N {
    const s = this.sunDir, t = this.time, nz = this.noise;
    const up = max(d.y, 0);
    const mu = max(dot(d, s), 0);
    // deep blue overhead, pale at the horizon, a warm veil round the sun
    let col: N = mix(this.horizon, this.zenith, pow(up, 0.5));
    col = col.add(this.sunColor.mul(pow(mu, 6).mul(0.1).add(pow(mu, 90).mul(0.5))));
    col = col.add(this.sunColor.mul(smoothstep(0.99955, 0.9998, mu).mul(40)));
    // tall cumulus, drawn on a far wall round the city: flat bases, towers that thin as they rise
    const az = atan(d.x, d.z).mul(1 / (2 * Math.PI));
    const h = d.y.div(length(d.xz).add(1e-3));
    const tap = (u: N, v: N): N => {
      const big = texture(nz, vec2(u.mul(2).add(t.mul(0.0004)), v.mul(0.36).add(0.31))).level(0).g;
      const mid = texture(nz, vec2(u.mul(5).add(t.mul(0.0007)), v.mul(1.1).add(0.07))).level(0).r;
      return big.mul(0.62).add(mid.mul(0.38));
    };
    const fine = texture(nz, vec2(az.mul(14), h.mul(4.5))).level(0).r.sub(0.5).mul(0.09);
    const shape = tap(az, h).add(fine);
    const thr = mix(float(0.45), float(0.74), smoothstep(0.0, 1.5, h));
    const dens = smoothstep(thr, thr.add(0.05), shape).mul(smoothstep(0.0, 0.035, h));
    // lit from the sun's side and from above: a second read a step towards the sun says how much cloud is in the way
    const dAz = az.sub(atan(s.x, s.z).mul(1 / (2 * Math.PI)));
    const wrap = dAz.sub(dAz.add(0.5).floor());
    const toward = tap(az.sub(wrap.sign().mul(0.006)), h.add(0.05)).add(fine);
    const shade = smoothstep(thr.sub(0.02), thr.add(0.16), toward);
    const body = smoothstep(thr, thr.add(0.3), shape);
    const white = mix(vec3(1.7, 1.64, 1.54), vec3(1.95, 1.3, 0.72), this.warm), grey = mix(vec3(0.42, 0.52, 0.76), vec3(0.6, 0.4, 0.44), this.warm);
    let cloud: N = mix(white, grey, clamp(shade.mul(0.75).add(body.mul(0.3)), 0, 1));
    // the base is in its own shade; the far ones sink into the haze
    cloud = mix(cloud, this.horizon.mul(1.05), exp(h.mul(-9)).mul(0.75));
    col = mix(col, cloud, dens);
    // a few combed wisps high up
    const pl = d.xz.div(up.add(0.2));
    const wisp = smoothstep(0.5, 0.85, texture(nz, pl.mul(vec2(0.035, 0.09)).add(vec2(t.mul(0.0012), 0))).level(0).g).mul(smoothstep(0.25, 0.7, up)).mul(0.3);
    col = mix(col, mix(vec3(1.25, 1.25, 1.25), vec3(1.5, 1.0, 0.62), this.warm), wisp);
    // below the horizon the city's own haze
    return mix(col, this.horizon.mul(0.82), smoothstep(0.0, -0.12, d.y));
  }

  /** TSL: the day's haze between the eye and `p`: colour, and how much of it */
  hazeAt(p: N): N {
    const d = p.sub(cameraPosition), dist = length(d), dir = d.div(dist.add(1e-4));
    const mid = p.y.add(cameraPosition.y).mul(0.5).sub(this.ref);
    const thick = clamp(exp(mid.negate().div(DAY.hazeHeight)), 0.3, 3);
    const f = float(1).sub(exp(max(dist.sub(30), 0).mul(this.haze).mul(thick).negate()));
    const mu = max(dot(dir, this.sunDir), 0);
    // a warm milk, bluer away from the sun: far towers pale into sunlit air
    const col = mix(this.horizon.mul(0.95), vec3(1.0, 0.95, 0.86), pow(mu, 5).mul(0.3).add(0.25));
    return vec4(col, min(f, 0.93));
  }

  /** Mark a mesh as one that throws the far shadow (a city block; not dressing). */
  private twin(src: THREE.Mesh): void {
    if (this.twins.has(src)) return;
    // (an instanced mesh's twin shares its places too)
    const inst = src as THREE.InstancedMesh;
    const m = inst.isInstancedMesh ? new THREE.InstancedMesh(src.geometry, this.farMat, inst.count) : new THREE.Mesh(shadowGeometry(src.geometry), this.farMat);
    if (inst.isInstancedMesh) (m as THREE.InstancedMesh).instanceMatrix = inst.instanceMatrix;
    m.matrixAutoUpdate = false;
    m.matrix.copy(src.matrixWorld);
    m.layers.set(FAR_LAYER);
    m.frustumCulled = false;
    this.farScene.add(m);
    this.twins.set(src, m);
  }

  /**
   * Draw the far shadow again if the hero has left the middle of it or the blocks have changed.
   * `blocks` are the city's own meshes (they stay where they are; a copy that shares their geometry is drawn).
   */
  far(renderer: THREE.WebGPURenderer, hero: { x: number; y: number; z: number }, blocks: readonly THREE.Mesh[], veils: readonly THREE.Mesh[] = []): boolean {
    if (this.k.value <= 0.001) { this.farOn.value = 0; return false; }
    const sig = blocks.length + ':' + (blocks.length ? blocks[0].id + blocks[blocks.length - 1].id : 0);
    const moved = !this.held && (Math.hypot(hero.x - this.farAtPos.x, hero.z - this.farAtPos.z) > 48 || Math.abs(hero.y - this.farAtPos.y) > 40);
    if (!moved && sig === this.farSig) return false;
    const t0 = performance.now();
    this.farSig = sig;
    const live = new Set(blocks);
    for (const [src, m] of this.twins) if (!live.has(src)) { this.farScene.remove(m); this.twins.delete(src); }
    for (const b of blocks) this.twin(b);
    for (const v of veils) if (!this.veilTwins.has(v)) {
      const m = new THREE.Mesh(v.geometry, this.farMat);
      m.matrixAutoUpdate = false; m.matrix.copy(v.matrixWorld); m.layers.set(FAR_LAYER); m.frustumCulled = false;
      this.veilScene.add(m); this.veilTwins.set(v, m);
    }
    // the map's middle sits on a 16 m grid, so it does not creep as the hero walks
    const cx = this.held ? this.held.x : Math.round(hero.x / 16) * 16, cy = this.held ? this.held.y : Math.round(hero.y / 16) * 16, cz = this.held ? this.held.z : Math.round(hero.z / 16) * 16;
    this.farAtPos.set(hero.x, hero.y, hero.z);
    const s = this.sunDir.value as THREE.Vector3, cam = this.farCam;
    cam.position.set(cx + s.x * 800, cy + s.y * 800, cz + s.z * 800);
    cam.lookAt(cx, cy, cz);
    cam.updateMatrixWorld(true);
    const half = this.reach;
    cam.left = -half; cam.right = half; cam.top = half; cam.bottom = -half;
    // a held place is a known size: the depth runs over it alone
    if (this.held) { cam.near = 800 - half - 90; cam.far = 800 + half + 90; }
    this.farRange.value = cam.far - cam.near;
    cam.updateProjectionMatrix();
    const near = cam.near, far = cam.far;
    (this.farM.value as THREE.Matrix4).set(
      0.5 / half, 0, 0, 0.5,
      0, -0.5 / half, 0, 0.5,
      0, 0, -1 / (far - near), -near / (far - near),
      0, 0, 0, 1,
    ).multiply(cam.matrixWorldInverse);
    const r: any = renderer, was = r.getRenderTarget(), col = new THREE.Color(), a = r.getClearAlpha();
    r.getClearColor(col);
    r.setClearColor(0xffffff, 1);
    r.setRenderTarget(this.farRT);
    r.render(this.farScene, cam);
    r.setRenderTarget(this.veilRT);
    r.render(this.veilScene, cam);
    r.setRenderTarget(was);
    r.setClearColor(col, a);
    this.farOn.value = 1;
    if (this.held) this.top(r, cx, cz, half);
    this.farMs = performance.now() - t0;
    this.farCount++;
    return true;
  }

  /** The picture from above, of the same blocks, and the open ground's share of the sky worked out from it. */
  private top(r: any, cx: number, cz: number, half: number): void {
    const cam = this.topCam, base = this.low - 1;
    cam.position.set(cx, base + TOP_RANGE + 700, cz);
    cam.up.set(0, 0, -1);
    cam.lookAt(cx, base, cz);
    cam.left = -half; cam.right = half; cam.top = half; cam.bottom = -half; cam.near = 1; cam.far = TOP_RANGE + 760;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
    (this.topM.value as THREE.Matrix4).set(0.5 / half, 0, 0, 0.5, 0, -0.5 / half, 0, 0.5, 0, 0, 1, 0, 0, 0, 0, 1).multiply(cam.matrixWorldInverse);
    this.topBase.value = base;
    this.topMetre.value = 0.5 / half;
    const was = r.getRenderTarget(), col = new THREE.Color(), a = r.getClearAlpha();
    r.getClearColor(col);
    r.setClearColor(0x000000, 1);
    // (the same twins in the height's material: the scene's overrideMaterial draws nothing here)
    for (const m of this.twins.values()) m.material = this.topMat;
    for (const m of this.veilTwins.values()) m.material = this.topVeil;
    r.setRenderTarget(this.topRT);
    r.render(this.farScene, cam);
    // (the cloth roofs over the same picture: whichever is higher stays)
    const auto = r.autoClear;
    r.autoClear = false;
    r.render(this.veilScene, cam);
    r.autoClear = auto;
    for (const m of this.twins.values()) m.material = this.farMat;
    // (and their colours, on a clear ground)
    for (const m of this.veilTwins.values()) m.material = this.clothMat;
    r.setClearColor(0x000000, 0);
    r.setRenderTarget(this.clothRT);
    r.render(this.veilScene, cam);
    r.setClearColor(0x000000, 1);
    for (const m of this.veilTwins.values()) m.material = this.farMat;
    // The Stack already has a baked sky field. The height and cloth
    // targets still supply fabric reflections, but their air pass is unused.
    if (!this.field) this.bakeAir(r);
    r.setRenderTarget(was);
    r.setClearColor(col, a);
    this.topOn.value = 1;
  }

  /** The sky over open ground: eight ways round, four reaches. */
  private bakeAir(r: THREE.WebGPURenderer): void {
    if (!this.airQuad) {
      const m = new THREE.MeshBasicNodeMaterial({ fog: false }), u = uv(), h0 = abs(texture(this.topRT.texture, u).level(0).r);
      let shut: N = float(0);
      for (let k = 0; k < 8; k++) {
        const an = ((k + 0.5) / 8) * Math.PI * 2, dx = Math.cos(an), dz = Math.sin(an);
        let steep: N = float(0);
        for (const reach of [0.8, 2, 4.5, 11]) {
          const h = abs(texture(this.topRT.texture, u.add(vec2(dx * reach, dz * reach).mul(this.topMetre))).level(0).r);
          steep = max(steep, clamp(h.sub(h0).mul(TOP_RANGE).sub(0.25).div(reach * 1.15 + 0.4), 0, 1));
        }
        shut = shut.add(steep);
      }
      const air = float(1).sub(shut.div(8).mul(0.95));
      m.colorNode = vec4(air, air, air, 1);
      this.airQuad = new THREE.QuadMesh(m);
    }
    r.setRenderTarget(this.airRT);
    this.airQuad.render(r);
  }
  private airQuad: THREE.QuadMesh | null = null;

  /**
   * A hand-built place: the far shadow covers `reach` metres each way from `mid`, is drawn once, and is as sharp
   * as its map allows (a tenth of a metre at 100 m on the desktop). `low` is its lowest floor.
   */
  hold(mid: THREE.Vector3, reach: number, low = mid.y - 40): void {
    this.held = mid.clone(); this.reach = reach; this.farSig = ''; this.low = low;
    const k = reach / DAY.far;
    (this.farBias.value as THREE.Vector3).set(Math.max(0.12, 0.9 * k), Math.max(0.2, 1.2 * k), Math.max(0.35, 2.2 * k));
  }

  /** Put the sun somewhere else (the planner's, or a quest's): degrees, as in DAY.sun. */
  setSun(bearing: number, height: number): void {
    sunDirection(bearing, height, this.sunDir.value as THREE.Vector3);
    this.farSig = '';
  }
}

/** what the light of a height is set on: the page's sun and fill, the scene, and the look's post chain once it exists */
export interface LightRig {
  day: Day;
  sun: THREE.DirectionalLight; fill: THREE.HemisphereLight; sunFrom: THREE.Vector3; scene: THREE.Scene;
  post?: { exposure: N; depth?: N; vignette: N; bloomNode: N } | null;
  envIntensity: number;
  phone: boolean;
  /** 0..1: somebody is being looked at closely (a character screen): the sky's fill on people is at least this much of a day's */
  lift?: number;
}

/**
 * The light for the height `y` the hero stands at, eased in: the sun, the sky's fill, the exposure and the weather.
 * `held` holds the day at one value whatever the height. Nothing here builds a shader: the sun's shadow is always
 * on, and at night the sun is just dark.
 */
export function applyLight(r: LightRig, y: number, ground: number, ease: number, held: number | null = null): number {
  const day = r.day, want = held ?? dayAt(y);
  const k0 = (day.k.value as number) + (want - (day.k.value as number)) * ease, k = Math.abs(want - k0) < 0.002 ? want : k0;
  day.k.value = k;
  if (held !== null) (day.band.value as THREE.Vector2).set(held > 0.5 ? -1e5 : 1e6, held > 0.5 ? -1e5 + 1 : 1e6 + 1);
  day.ref.value = y;
  day.ground.value = ground;
  const lerp = (a: number, b: number) => a + (b - a) * k;
  const s = day.sunDir.value as THREE.Vector3;
  r.sunFrom.set(s.x * 170, s.y * 170, s.z * 170);
  // the gold day (Day.gold): every colour of the sky and the sun a part of the way to its warm one
  const g = day.warm.value as number, G = DAY.gold, to = (a: readonly number[], b: readonly number[], i: number) => a[i] + (b[i] - a[i]) * g;
  (day.sunColor.value as THREE.Color).setRGB(to(DAY.sunColor, G.sun, 0), to(DAY.sunColor, G.sun, 1), to(DAY.sunColor, G.sun, 2));
  (day.horizon.value as THREE.Color).setRGB(to(DAY.horizon, G.horizon, 0), to(DAY.horizon, G.horizon, 1), to(DAY.horizon, G.horizon, 2));
  (day.zenith.value as THREE.Color).setRGB(to(DAY.zenith, G.zenith, 0), to(DAY.zenith, G.zenith, 1), to(DAY.zenith, G.zenith, 2));
  r.sun.color.copy(day.sunColor.value as THREE.Color);
  r.sun.intensity = DAY.sunPower * k;
  // the sun's shadow: once for each call of this, so once a frame. Left to itself three draws it again for every
  // eye in the frame, the mirror's among them
  r.sun.shadow.autoUpdate = false;
  r.sun.shadow.needsUpdate = k > 0.001;
  r.fill.color.setRGB(lerp(0.5, to(DAY.sky, G.sky, 0)), lerp(0.66, to(DAY.sky, G.sky, 1)), lerp(1.0, to(DAY.sky, G.sky, 2)));
  r.fill.groundColor.setRGB(lerp(0.5, to(DAY.bounce, G.bounce, 0)), lerp(0.33, to(DAY.bounce, G.bounce, 1)), lerp(0.26, to(DAY.bounce, G.bounce, 2)));
  r.fill.intensity = Math.max(lerp(r.phone ? 0.16 : 0.1, DAY.skyPower), (r.lift ?? 0) * DAY.skyPower * 0.85);
  // (in a deep street the room's picture is the sky's slit and little else: by openness it gives half as much)
  r.scene.environmentIntensity = lerp(r.envIntensity, day.field ? 0.25 : 0.5);
  // no rain by day: the stone is wet from the shower that has passed
  const rain = r.scene.getObjectByName('rain'), splashes = r.scene.getObjectByName('splashes');
  if (rain) rain.visible = k < 0.5;
  if (splashes) splashes.visible = k < 0.5;
  if (r.post) {
    r.post.exposure.value = lerp(r.phone ? 1.18 : 1.06, DAY.exposure);
    if (r.post.depth) r.post.depth.value = lerp(0, DAY.depth);
    r.post.bloomNode.threshold.value = lerp(1.1, 1.9);
    r.post.vignette.value = lerp(0.32, 0.14);
  }
  return k;
}

void abs;
