// Air: one atmosphere for everything (bible law 8, 3.2). Height mist that takes
// its colour from the baked lamp field, so neon bleeds into it; an overcast night
// sky lit from below by the city; rain as instanced streaks wrapped round the
// camera; splash crowns on the open ground; steam off the stalls.
import * as THREE from 'three/webgpu';
import {
  Fn, positionWorld, cameraPosition, positionWorldDirection, positionGeometry, output, uniform, vec2, vec3, vec4, float, exp,
  length, max, mix, smoothstep, clamp, instanceIndex, attribute, hash, mod, normalize, uv, texture, fract, sin, step, abs, floor,
} from 'three/tsl';
import type { LookCtx } from './surface';
import { LAYER_SMALL } from './kit';

type N = any;

export interface Air {
  /** dials, live */
  density: N; floorDensity: N; mistHeight: N; glow: N; depthGlow: N;
  rain: THREE.Mesh;
  splashes: THREE.Mesh;
  steam: THREE.Mesh | null;
  /** the fog's colour and amount at a world point, for anything that must match it */
  fogAt: (p: N) => N;
  /** open ground where splashes may land: min x, max x, min z, max z */
  setOpenGround(x0: number, x1: number, z0: number, z1: number, y: number): void;
  addSteam(x: number, y: number, z: number, size?: number): void;
  buildSteam(scene: THREE.Scene): void;
}

export function makeAir(ctx: LookCtx, scene: THREE.Scene): Air {
  const density = uniform(0.011), floorDensity = uniform(0.0016), mistHeight = uniform(34);
  const glow = uniform(0.085), depthGlow = uniform(1);
  const { lamps, time } = ctx;

  // the sky: low cloud lit from below by the city, brighter than the walls that cut it
  const skyAt = (d: N): N => {
    const up = smoothstep(-0.15, 0.85, d.y);
    const cl = texture(ctx.noise, d.xz.div(d.y.abs().add(0.35)).mul(0.09).add(vec2(time.mul(0.002), 0)));
    const cloud = cl.r.mul(0.6).add(cl.g.mul(0.4));
    const base = mix(vec3(0.045, 0.05, 0.065), vec3(0.085, 0.105, 0.15), up);
    return base.mul(cloud.mul(0.9).add(0.55)).add(vec3(0.05, 0.02, 0.03).mul(smoothstep(0.55, 0.9, cloud)).mul(up));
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
    const col = vec3(0.035, 0.042, 0.055)
      .add(vec3(0.015, 0.085, 0.095).mul(deep))
      .add(vec3(0.03, 0.036, 0.055).mul(high))
      .add(g);
    return vec4(col, clamp(f, 0, 0.93));
  };

  scene.fogNode = Fn(() => {
    const f = fogAt(positionWorld);
    return vec4(mix(output.rgb, f.rgb, f.a), output.a);
  })();
  scene.backgroundNode = Fn(() => skyAt(positionWorldDirection))();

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
    rainMat.positionNode = world;
    const u = uv();
    const fade = smoothstep(0.0, 0.3, u.y).mul(smoothstep(1.0, 0.6, u.y)).mul(float(1).sub(abs(u.x.sub(0.5)).mul(2)));
    // a drop is a lens: it shows the lamps round it, plus a little of the sky
    const near = smoothstep(0.5, 3.0, length(wp.sub(cameraPosition)));
    rainMat.colorNode = vec3(0.07, 0.08, 0.1).add(lamps.at(wp).mul(0.11)).mul(fade).mul(near);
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
    const inside = step(open.x, xz.x).mul(step(xz.x, open.y)).mul(step(open.z, xz.y)).mul(step(xz.y, open.w));
    const toCam = normalize(vec3(cameraPosition.x.sub(xz.x), 0, cameraPosition.z.sub(xz.y)).add(vec3(1e-4, 0, 0)));
    const right = vec3(toCam.z, 0, toCam.x.negate());
    const grow = life.mul(0.9).add(0.25);
    const w = float(0.12).mul(grow).mul(h1.mul(0.6).add(0.7)), hgt = float(0.085).mul(sin(life.mul(Math.PI)).mul(0.8).add(0.3));
    const wp = vec3(xz.x, openY, xz.y).add(right.mul(positionGeometry.x.mul(w))).add(vec3(0, positionGeometry.y.add(0.5).mul(hgt), 0));
    spMat.positionNode = wp.mul(inside).add(vec3(0, -500, 0).mul(float(1).sub(inside)));
    const u = uv();
    // a crown: two tines leaning out, fading as it opens
    const tine = smoothstep(0.16, 0.0, abs(abs(u.x.sub(0.5)).sub(u.y.mul(0.42)))).mul(float(1).sub(u.y));
    const core = smoothstep(0.5, 0.0, length(vec2(u.x.sub(0.5).mul(2), u.y.mul(3))));
    const a = tine.add(core).mul(float(1).sub(life)).mul(float(1).sub(life));
    spMat.colorNode = vec3(0.05, 0.055, 0.065).add(lamps.at(vec3(xz.x, openY.add(0.3), xz.y)).mul(0.1)).mul(a);
  }
  const splashes = new THREE.Mesh(spGeo, spMat);
  splashes.frustumCulled = false;
  splashes.layers.set(LAYER_SMALL);
  splashes.name = 'splashes';
  scene.add(splashes);

  // ---- steam: soft cards rising from cooking pots, lit by the lamps ----
  const emitters: number[] = [];
  const PUFFS = 7;
  const air: Air = {
    density, floorDensity, mistHeight, glow, depthGlow, rain, splashes, steam: null, fogAt,
    setOpenGround(x0, x1, z0, z1, y) { open.value.set(x0, x1, z0, z1); openY.value = y; },
    addSteam(x, y, z, size = 1) { emitters.push(x, y, z, size); },
    buildSteam(sc) {
      const n = emitters.length / 4;
      if (!n) return;
      const geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1) as any);
      geo.instanceCount = n * PUFFS;
      const org = new Float32Array(n * PUFFS * 4);
      for (let i = 0; i < n; i++) for (let k = 0; k < PUFFS; k++) org.set(emitters.slice(i * 4, i * 4 + 4), (i * PUFFS + k) * 4);
      geo.setAttribute('aOrg', new THREE.InstancedBufferAttribute(org, 4));
      const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
      const o: N = attribute('aOrg', 'vec4');
      const id = float(instanceIndex);
      const h0 = hash(id.add(2.2)), h1 = hash(id.add(6.6));
      const life = fract(time.mul(0.22).mul(h1.mul(0.5).add(0.75)).add(h0));
      const rise = life.mul(2.6).mul(o.w);
      const drift = vec3(sin(life.mul(5).add(h0.mul(6))).mul(0.25).add(life.mul(0.5)), 0, sin(life.mul(4).add(h1.mul(6))).mul(0.2)).mul(o.w);
      const centre = o.xyz.add(vec3(0, rise, 0)).add(drift);
      const toCam = normalize(cameraPosition.sub(centre));
      const right = normalize(vec3(toCam.z, 0, toCam.x.negate()).add(vec3(1e-4, 0, 0)));
      const upv = right.cross(toCam).negate();
      const sz = life.mul(1.3).add(0.35).mul(o.w);
      m.positionNode = centre.add(right.mul(positionGeometry.x.mul(sz))).add(upv.mul(positionGeometry.y.mul(sz)));
      const u = uv();
      const r = length(u.sub(0.5)).mul(2);
      const nz = texture(ctx.noise, u.mul(0.35).add(vec2(h0, h1.add(time.mul(0.03))))).r;
      const a = smoothstep(1.0, 0.2, r).mul(nz.mul(1.2).add(0.15)).mul(smoothstep(0.0, 0.12, life)).mul(float(1).sub(life)).mul(0.34);
      const lit = lamps.at(centre).mul(0.12).add(vec3(0.02, 0.022, 0.026));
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
