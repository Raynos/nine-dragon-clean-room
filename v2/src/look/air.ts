// Air: one atmosphere for everything (bible law 8, 3.2). Height mist that takes
// its colour from the baked lamp field, so neon bleeds into it; an overcast night
// sky lit from below by the city; rain as instanced streaks wrapped round the
// camera; splash crowns on the open ground; steam off the stalls.
import * as THREE from 'three/webgpu';
import {
  Fn, atan, dot, sqrt, positionWorld, cameraPosition, positionWorldDirection, positionGeometry, output, uniform, vec2, vec3, vec4, float, exp,
  length, max, mix, smoothstep, clamp, instanceIndex, attribute, hash, mod, normalize, uv, texture, fract, sin, step, abs, floor,
} from './tsl';
import type { LookCtx } from './surface';
import { LAYER_SMALL } from './kit';

type N = any;

export interface Air {
  /** dials, live */
  density: N; floorDensity: N; mistHeight: N; glow: N; depthGlow: N; scatter: N;
  rain: THREE.Mesh;
  splashes: THREE.Mesh;
  steam: THREE.Mesh | null;
  /** the fog's colour and amount at a world point, for anything that must match it */
  fogAt: (p: N) => N;
  /** open ground where splashes may land: min x, max x, min z, max z */
  setOpenGround(x0: number, x1: number, z0: number, z1: number, y: number): void;
  /** A big light the mist carries: a glowing well, a neon street behind a block. `size` is its core in metres. Up to 6 (3 on phone); later ones are dropped. */
  addGlow(x: number, y: number, z: number, r: number, g: number, b: number, size?: number): boolean;
  addSteam(x: number, y: number, z: number, size?: number, rise?: number, density?: number): void;
  /**
   * A column of steam that goes up and thins: from (x, y, z), `r` wide at its foot, to `top`. It climbs at about
   * `speed` metres a second (the speed of whoever rides it), and a puff near the eye is not drawn, so that from
   * inside it the walls go by.
   */
  addColumn(x: number, y: number, z: number, r: number, top: number, speed?: number): void;
  buildSteam(scene: THREE.Scene): void;
}

export function makeAir(ctx: LookCtx, scene: THREE.Scene): Air {
  const density = uniform(0.005), floorDensity = uniform(0.0012), mistHeight = uniform(34);
  const glow = uniform(0.007), depthGlow = uniform(1), scatter = uniform(0.16);
  const { lamps, time } = ctx;

  // the sky: low cloud lit from below by the city, brighter than the walls that cut it
  const skyAt = (d: N): N => {
    const o = lamps.opening;
    // the cloud deck: the ray carried to a plane overhead, two layers drifting across each other
    const pl = d.xz.div(d.y.abs().add(0.22));
    const c1 = texture(ctx.noise, pl.mul(0.06).add(vec2(time.mul(0.005), time.mul(0.002))));
    const c2 = texture(ctx.noise, pl.mul(0.17).add(vec2(time.mul(-0.008), time.mul(0.0035))));
    const cloud = c1.g.mul(0.62).add(c2.r.mul(0.38));
    const thick = smoothstep(0.42, 0.6, cloud);
    const up = smoothstep(-0.1, 0.9, d.y);
    // thin places show the night behind; thick ones carry the city's glow on their undersides
    const gap = o.color.mul(0.3);
    const lit = o.color.mul(c2.g.mul(1.5).add(0.55)).add(o.cityGlow.mul(smoothstep(0.4, 0.8, c1.r).mul(1.1).add(0.1)));
    return mix(mix(gap, lit, thick).mul(up.mul(0.5).add(0.5)), ctx.day.skyAt(d), ctx.day.k);
  };

  // lights the air carries: in-scatter along the view ray, in closed form (no march)
  const nGlow = ctx.tier.name === 'phone' ? 3 : 6;
  const glows = Array.from({ length: nGlow }, () => ({ pos: uniform(new THREE.Vector4(0, 0, 0, 6)), col: uniform(new THREE.Color(0, 0, 0)) }));
  let glowUsed = 0;
  const scatterAt = (dir: N, dist: N): N => {
    let sum: N = vec3(0);
    for (const gl of glows) {
      const q = cameraPosition.sub(gl.pos.xyz);
      const b = dot(dir, q);
      const h = sqrt(max(dot(q, q).add(gl.pos.w.mul(gl.pos.w)).sub(b.mul(b)), 0.05));
      sum = sum.add(gl.col.mul(atan(dist.add(b).div(h)).sub(atan(b.div(h))).div(h)));
    }
    return sum.mul(scatter).mul(mix(float(1), float(0.08), ctx.day.k));
  };

  const fogAt = (P: N): N => {
    const d = P.sub(cameraPosition);
    const dist = length(d);
    // thicker low down: the wells fill with mist
    const hc = exp(cameraPosition.y.negate().div(mistHeight)).min(6);
    const hp = exp(P.y.negate().div(mistHeight)).min(6);
    const dens = hc.add(hp).mul(0.5).mul(density).add(floorDensity);
    const f = float(1).sub(exp(max(dist.sub(4), 0).mul(dens).negate()));
    // neon in the mist: two reads of the lamp field along the ray
    const g = lamps.at(cameraPosition.add(d.mul(0.4))).add(lamps.at(cameraPosition.add(d.mul(0.8)))).mul(glow);
    // the wells glow from far below; the cloud glows above
    const deep = smoothstep(2, -60, P.y).mul(depthGlow);
    const high = smoothstep(30, 160, P.y);
    const col = vec3(0.018, 0.03, 0.042 + (ctx.salt ?? 0) * 1e-7)
      .add(vec3(0.012, 0.075, 0.09).mul(deep))
      .add(vec3(0.03, 0.036, 0.055).mul(high))
      .add(g);
    return mix(vec4(col, clamp(f, 0, 0.93)), ctx.day.hazeAt(P), ctx.day.k);
  };

  scene.fogNode = Fn(() => {
    const f = fogAt(positionWorld);
    const d = positionWorld.sub(cameraPosition);
    const dist = length(d);
    return vec4(mix(output.rgb, f.rgb, f.a).add(scatterAt(d.div(dist), dist)), output.a);
  })();
  scene.backgroundNode = Fn(() => skyAt(positionWorldDirection).add(scatterAt(normalize(positionWorldDirection), float(500))))();

  // ---- rain: streak quads wrapped round the camera, one draw ----
  const rainGeo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1) as any);
  rainGeo.instanceCount = ctx.tier.rain;
  const rainMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  {
    const id = float(instanceIndex);
    const size = vec3(26, 30, 26);
    const h0 = hash(id), h1 = hash(id.add(1.7)), h2 = hash(id.add(3.1)), h3 = hash(id.add(5.3));
    const speed = h3.mul(5).add(13);
    const wind = vec3(1.6, 0, 0.5);
    const base = vec3(h0, h1, h2).mul(size);
    const p = base.sub(vec3(0, time.mul(speed), 0)).add(wind.mul(time));
    const wp = mod(p.sub(cameraPosition).add(size.mul(0.5)), size).add(cameraPosition).sub(size.mul(0.5));
    const toCam = normalize(vec3(cameraPosition.x.sub(wp.x), 0, cameraPosition.z.sub(wp.z)).add(vec3(1e-4, 0, 0)));
    const right = vec3(toCam.z, 0, toCam.x.negate());
    const fall = normalize(vec3(0, speed, 0).sub(wind));
    const len = h3.mul(0.5).add(0.55);
    const wide = float(0.011).add(h2.mul(0.008));
    const world = wp.add(right.mul(positionGeometry.x.mul(wide))).add(fall.mul(positionGeometry.y.mul(len)));
    if (ctx.showers) {
      // Reject all four corners together, before rasterisation. Test the
      // lower end of the streak so long drops never poke through a ceiling.
      const open = step(ctx.showers.top(wp.xz), wp.y.sub(len.mul(.5)));
      const alive = step(hash(id.add(22.7)), ctx.showers.amount);
      rainMat.positionNode = mix(vec3(0, -500, 0), world, open.mul(alive));
    } else rainMat.positionNode = world;
    const u = uv();
    const fade = smoothstep(0.0, 0.3, u.y).mul(smoothstep(1.0, 0.6, u.y)).mul(float(1).sub(abs(u.x.sub(0.5)).mul(2)));
    // a drop is a lens: it shows the lamps round it, plus a little of the sky
    const near = smoothstep(0.5, 3.0, length(wp.sub(cameraPosition)));
    const glint = ctx.showers ? mix(vec3(.08,.1,.13), vec3(.38,.47,.55), ctx.day.k) : vec3(.07,.08,.1);
    rainMat.colorNode = glint.add(lamps.at(wp).add(lamps.actorAt(wp)).mul(0.11)).mul(fade).mul(near);
  }
  const rain = new THREE.Mesh(rainGeo, rainMat);
  rain.frustumCulled = false;
  rain.layers.set(LAYER_SMALL);
  rain.name = 'rain';
  scene.add(rain);

  // ---- splashes: small crowns where drops land on open ground ----
  const open = uniform(new THREE.Vector4(-1, 1, -1, 1)), openY = uniform(0);
  const spGeo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1) as any);
  spGeo.instanceCount = ctx.tier.splashes;
  const spMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  {
    const id = float(instanceIndex);
    const area = float(22);
    const h0 = hash(id.add(0.3)), h1 = hash(id.add(9.1)), h2 = hash(id.add(4.7));
    const life = fract(time.mul(h2.mul(0.8).add(2.2)).add(h0.mul(9)));
    const gen = floor(time.mul(h2.mul(0.8).add(2.2)).add(h0.mul(9)));
    const jx = hash(id.add(gen.mul(13.3))), jz = hash(id.mul(1.7).add(gen.mul(7.9)));
    const cell = vec2(jx, jz).mul(area);
    const c = vec2(cameraPosition.x, cameraPosition.z);
    const xz = mod(cell.sub(c).add(area.mul(0.5)), area).add(c).sub(area.mul(0.5));
    const surface = ctx.showers ? ctx.showers.top(xz).add(.035) : openY;
    const inside = ctx.showers
      ? step(abs(surface.sub(cameraPosition.y)), 15).mul(step(h0, ctx.showers.amount))
      : step(open.x, xz.x).mul(step(xz.x, open.y)).mul(step(open.z, xz.y)).mul(step(xz.y, open.w));
    const toCam = normalize(vec3(cameraPosition.x.sub(xz.x), 0, cameraPosition.z.sub(xz.y)).add(vec3(1e-4, 0, 0)));
    const right = vec3(toCam.z, 0, toCam.x.negate());
    const grow = life.mul(0.9).add(0.25);
    const w = float(0.12).mul(grow).mul(h1.mul(0.6).add(0.7)), hgt = float(0.085).mul(sin(life.mul(Math.PI)).mul(0.8).add(0.3));
    const wp = vec3(xz.x, surface, xz.y).add(right.mul(positionGeometry.x.mul(w))).add(vec3(0, positionGeometry.y.add(0.5).mul(hgt), 0));
    spMat.positionNode = wp.mul(inside).add(vec3(0, -500, 0).mul(float(1).sub(inside)));
    const u = uv();
    // a crown: two tines leaning out, fading as it opens
    const tine = smoothstep(0.16, 0.0, abs(abs(u.x.sub(0.5)).sub(u.y.mul(0.42)))).mul(float(1).sub(u.y));
    const core = smoothstep(0.5, 0.0, length(vec2(u.x.sub(0.5).mul(2), u.y.mul(3))));
    const a = tine.add(core).mul(float(1).sub(life)).mul(float(1).sub(life));
    const glint = ctx.showers ? mix(vec3(.06,.07,.08), vec3(.42,.50,.57), ctx.day.k) : vec3(.05,.055,.065);
    spMat.colorNode = glint.add(lamps.at(positionWorld.add(vec3(0,.3,0))).mul(0.1)).mul(a);
  }
  const splashes = new THREE.Mesh(spGeo, spMat);
  splashes.frustumCulled = false;
  splashes.layers.set(LAYER_SMALL);
  splashes.name = 'splashes';
  scene.add(splashes);

  // ---- steam: soft cards rising from cooking pots, lit by the lamps ----
  // an emitter: where, how big a puff; then how far its puffs rise, how far from its middle they start, how fast,
  // and how thick they are
  const emitters: number[] = [], ups: number[] = [];
  const PUFFS = 7;
  const air: Air = {
    density, floorDensity, mistHeight, glow, depthGlow, scatter, rain, splashes, steam: null, fogAt,
    setOpenGround(x0, x1, z0, z1, y) { open.value.set(x0, x1, z0, z1); openY.value = y; },
    addSteam(x, y, z, size = 1, rise = 2.6 * size, density = 2) {
      emitters.push(x, y, z, size);
      ups.push(rise, 0, 1, density);
    },
    addColumn(x, y, z, r, top, speed = 8) {
      // (a puff lives 4.5 s at rate 1: this many of them, each `r` across, fill the height without gaps)
      const rise = top - y, rate = Math.min(1, (speed * 4.5) / rise), n = ctx.tier.name === 'phone' ? 12 : 18;
      for (let i = 0; i < n; i++) { emitters.push(x, y, z, r * 0.8); ups.push(rise, r * 0.5, rate, 9); }
    },
    addGlow(x, y, z, r, g, b, size = 6) {
      if (glowUsed >= nGlow) return false;
      const gl = glows[glowUsed++];
      gl.pos.value.set(x, y, z, size); gl.col.value.setRGB(r, g, b);
      return true;
    },
    buildSteam(sc) {
      const n = emitters.length / 4;
      const old = air.steam;
      if (!n || (old?.geometry as THREE.InstancedBufferGeometry | undefined)?.instanceCount === n * PUFFS) return;
      const geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1) as any);
      geo.instanceCount = n * PUFFS;
      const org = new Float32Array(n * PUFFS * 4);
      for (let i = 0; i < n; i++) for (let k = 0; k < PUFFS; k++) org.set(emitters.slice(i * 4, i * 4 + 4), (i * PUFFS + k) * 4);
      geo.setAttribute('aOrg', new THREE.InstancedBufferAttribute(org, 4));
      const up = new Float32Array(n * PUFFS * 4);
      for (let i = 0; i < n; i++) for (let k = 0; k < PUFFS; k++) up.set(ups.slice(i * 4, i * 4 + 4), (i * PUFFS + k) * 4);
      geo.setAttribute('aUp', new THREE.InstancedBufferAttribute(up, 4));
      if (old) {
        old.geometry.dispose();
        old.geometry = geo;
        return;
      }
      const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
      const o: N = attribute('aOrg', 'vec4'), go: N = attribute('aUp', 'vec4');
      const id = float(instanceIndex);
      const h0 = hash(id.add(2.2)), h1 = hash(id.add(6.6));
      const life = fract(time.mul(0.22).mul(go.z).mul(h1.mul(0.5).add(0.75)).add(h0));
      const rise = life.mul(go.x);
      const drift = vec3(sin(life.mul(5).add(h0.mul(6))).mul(0.25).add(life.mul(0.5)), 0, sin(life.mul(4).add(h1.mul(6))).mul(0.2)).mul(o.w);
      // (a column's puffs start anywhere on its foot and turn slowly about its middle as they climb)
      const turn = h0.mul(6.283).add(life.mul(2.4)), out = go.y.mul(sqrt(h1));
      const centre = o.xyz.add(vec3(turn.cos().mul(out), rise, turn.sin().mul(out))).add(drift);
      const toCam = normalize(cameraPosition.sub(centre));
      const right = normalize(vec3(toCam.z, 0, toCam.x.negate()).add(vec3(1e-4, 0, 0)));
      const upv = right.cross(toCam).negate();
      // a puff the eye is inside of is not drawn at all (no fill for it), and one near it is faint
      const near = smoothstep(0.35, 1.5, length(cameraPosition.sub(centre)).div(life.mul(1.3).add(0.35).mul(o.w)));
      const sz = life.mul(1.3).add(0.35).mul(o.w).mul(step(0.001, near));
      // (a column's puffs are drawn out upwards: it reads as rising in a still picture too)
      m.positionNode = centre.add(right.mul(positionGeometry.x.mul(sz))).add(upv.mul(positionGeometry.y.mul(sz).mul(mix(float(1), float(1.8), step(0.01, go.y)))));
      const u = uv();
      const r = length(u.sub(0.5)).mul(2);
      // (a column holds its thickness to near its top and is there from the grating up; a pot's puff thins as it goes)
      const col = step(0.01, go.y);
      const nz = texture(ctx.noise, u.mul(0.35).add(vec2(h0, h1.add(time.mul(0.03))))).r;
      const a = smoothstep(1.0, 0.05, r).mul(smoothstep(0.38, 0.8, nz.add(float(1).sub(r).mul(0.3)))).mul(0.55).mul(mix(smoothstep(0.0, 0.12, life).mul(float(1).sub(life)), smoothstep(0.0, 0.03, life).mul(smoothstep(1.0, 0.7, life)).mul(0.8), col)).mul(0.2).mul(near).mul(go.w);
      // by the lamps where the city is dark; where the day reaches, white in the sky's light
      const lit = lamps.at(centre).add(lamps.actorAt(centre)).mul(0.6).add(vec3(0.42, 0.44, 0.48)).add(vec3(0.5, 0.52, 0.54).mul(ctx.day.at(centre)).mul(ctx.day.k));
      m.colorNode = lit;
      m.opacityNode = clamp(a, 0, 1);
      const mesh = new THREE.Mesh(geo, m);
      mesh.frustumCulled = false;
      mesh.layers.set(LAYER_SMALL);
      mesh.name = 'steam';
      air.steam = mesh;
      sc.add(mesh);
    },
  };
  return air;
}
