// FX: GPU particles (sparks, embers, smoke, rings, flashes), blade trails that hang in the mist,
// beams (grapple rope, lightning, tracers) and dynamic point lights.
import * as THREE from 'three';
import { fxMaterial } from '../render/materials';
import { shared, GLSL_COMMON } from '../render/shared';

const MAXP = 6000;

export const enum PK { Spark = 0, Glow = 1, Smoke = 2, Ring = 3, Flash = 4, Ink = 5, Rain = 6, Petal = 7 }

export interface Burst {
  kind: PK;
  n: number;
  /** speed range */
  v0?: number; v1?: number;
  /** direction bias + cone: 0 = sphere, 1 = tight */
  dir?: THREE.Vector3 | null; cone?: number;
  life0?: number; life1?: number;
  size0?: number; size1?: number;
  color: number; color2?: number;
  /** gravity multiplier and drag */
  grav?: number; drag?: number;
  /** spawn radius */
  spread?: number;
  /** brightness */
  glow?: number;
  up?: number;
}

export class Fx {
  group = new THREE.Group();
  private pGeo: THREE.InstancedBufferGeometry;
  private aPos: Float32Array; private aVel: Float32Array; private aMeta: Float32Array; private aCol: Float32Array; private aPhys: Float32Array;
  private attrs: THREE.InstancedBufferAttribute[] = [];
  private head = 0;
  private dirtyFrom = -1; private dirtyTo = -1; private wrapped = false;
  private c1 = new THREE.Color(); private c2 = new THREE.Color();
  trails: Trail[] = [];
  beams: Beam[] = [];
  private lights: { pos: THREE.Vector3; col: THREE.Color; r: number; life: number; max: number; follow?: THREE.Object3D }[] = [];
  time = 0;

  constructor(scene: THREE.Scene) {
    scene.add(this.group);
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const mk = (n: number) => {
      const arr = new Float32Array(MAXP * n);
      const a = new THREE.InstancedBufferAttribute(arr, n);
      a.setUsage(THREE.DynamicDrawUsage);
      this.attrs.push(a);
      return arr;
    };
    this.aPos = mk(4); g.setAttribute('iPos', this.attrs[0]); // xyz, start time
    this.aVel = mk(4); g.setAttribute('iVel', this.attrs[1]); // xyz, life
    this.aMeta = mk(4); g.setAttribute('iMeta', this.attrs[2]); // size0, size1, kind, seed
    this.aCol = mk(4); g.setAttribute('iCol', this.attrs[3]); // rgb, glow
    this.aPhys = mk(2); g.setAttribute('iPhys', this.attrs[4]); // gravity, drag
    for (let i = 0; i < MAXP; i++) this.aPos[i * 4 + 3] = -1000;
    g.instanceCount = MAXP;
    this.pGeo = g;
    const mat = fxMaterial(
      /* glsl */ `
      in vec4 vCol; in float vT; in float vKind; in float vSeed;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float d = length(p);
        float a = 0.0;
        if (vKind < 0.5) { // spark: hot streak
          a = smoothstep(1.0, 0.0, abs(p.x)) * smoothstep(1.0, 0.2, abs(p.y));
          a *= 1.0 - vT * vT;
        } else if (vKind < 1.5) { // glow: soft dot
          a = exp(-d * d * 3.5) * (1.0 - vT);
        } else if (vKind < 2.5) { // smoke / mist puff (dark ink wash, alpha via premultiplied trick)
          float n = vnoise(p * 2.2 + vSeed * 17.0 + vT * 0.8);
          a = smoothstep(1.0, 0.25, d + n * 0.45) * (1.0 - vT) * smoothstep(0.0, 0.12, vT) * 0.5;
        } else if (vKind < 3.5) { // ring: expanding shock
          float w = mix(0.22, 0.04, vT);
          a = smoothstep(w, 0.0, abs(d - (1.0 - w))) * (1.0 - vT) * (1.0 - vT);
        } else if (vKind < 4.5) { // flash: star burst
          float star = max(0.0, 1.0 - abs(p.x * p.y) * 22.0) * smoothstep(1.0, 0.0, d);
          a = (exp(-d * d * 6.0) + star * 0.8) * (1.0 - vT) * (1.0 - vT);
        } else if (vKind < 5.5) { // ink blot: brush splash
          float n = vnoise(p * 3.0 + vSeed * 31.0);
          a = smoothstep(0.75, 0.35, d + n * 0.5) * (1.0 - vT * vT);
        } else if (vKind < 6.5) { // rain streak
          a = smoothstep(1.0, 0.0, abs(p.x)) * 0.5;
        } else { // petal / paper scrap
          a = smoothstep(1.0, 0.7, d) * (1.0 - smoothstep(0.8, 1.0, vT));
        }
        if (a < 0.003) discard;
        vec3 c = vCol.rgb * vCol.a;
        float m = mistAmount(vWorld);
        a *= 1.0 - m * 0.7;
        gl_FragColor = vec4(c * a, (vKind > 1.5 && vKind < 2.5) || vKind > 6.5 || (vKind > 4.5 && vKind < 5.5) ? a : 0.0);
        gBuf = vec4(0.0);
      }`,
      {},
      true,
      /* glsl */ `
      ${GLSL_COMMON}
      in vec4 iPos; in vec4 iVel; in vec4 iMeta; in vec4 iCol; in vec2 iPhys;
      out vec2 vUv; out vec3 vWorld; out vec4 vCol; out float vT; out float vKind; out float vSeed;
      void main() {
        float age = uTime - iPos.w;
        float life = iVel.w;
        float t = clamp(age / life, 0.0, 1.0);
        vT = t; vKind = iMeta.z; vSeed = iMeta.w; vCol = iCol; vUv = position.xy * 0.5 + 0.5;
        if (age < 0.0 || age > life) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        float drag = iPhys.y;
        // closed-form drag integration
        float k = drag > 0.001 ? (1.0 - exp(-drag * age)) / drag : age;
        vec3 c = iPos.xyz + iVel.xyz * k + vec3(0.0, -0.5 * iPhys.x * age * age, 0.0);
        vec3 vel = iVel.xyz * exp(-drag * age) + vec3(0.0, -iPhys.x * age, 0.0);
        float size = mix(iMeta.x, iMeta.y, iMeta.z > 2.5 && iMeta.z < 3.5 ? 1.0 - (1.0 - t) * (1.0 - t) : t);
        vec3 toCam = normalize(uCamPos - c);
        vec3 right, upv;
        if (iMeta.z < 0.5 || (iMeta.z > 5.5 && iMeta.z < 6.5)) {
          // velocity-aligned streak
          vec3 vd = normalize(vel + vec3(0.0, 0.0001, 0.0));
          right = vd * (size * (1.0 + length(vel) * 0.045) * 3.0);
          upv = normalize(cross(vd, toCam)) * size * 0.35;
        } else if (iMeta.z > 2.5 && iMeta.z < 3.5) {
          // ground ring: flat in XZ unless seeded to face the camera
          if (iMeta.w > 0.5) { right = normalize(cross(vec3(0.0, 1.0, 0.0), toCam)) * size; upv = cross(toCam, normalize(right)) * size; }
          else { right = vec3(size, 0.0, 0.0); upv = vec3(0.0, 0.0, size); }
        } else {
          float rot = iMeta.w * 6.283 + (iMeta.z > 6.5 ? age * (2.0 + iMeta.w * 4.0) : 0.0);
          vec3 r0 = normalize(cross(vec3(0.0, 1.0, 0.0), toCam));
          vec3 u0 = cross(toCam, r0);
          right = (r0 * cos(rot) + u0 * sin(rot)) * size;
          upv = (u0 * cos(rot) - r0 * sin(rot)) * size * (iMeta.z > 6.5 ? 0.6 + 0.4 * sin(age * 7.0 + iMeta.w * 9.0) : 1.0);
        }
        vec3 wp = c + right * position.x + upv * position.y;
        vWorld = wp;
        gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
      }`,
    );
    // premultiplied: additive where alpha = 0, alpha-blended where alpha = a
    mat.blending = THREE.CustomBlending;
    mat.blendEquation = THREE.AddEquation;
    mat.blendSrc = THREE.OneFactor;
    mat.blendDst = THREE.OneMinusSrcAlphaFactor;
    const mesh = new THREE.Mesh(g, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 20;
    this.group.add(mesh);
  }

  private write(i: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, s0: number, s1: number, kind: number, seed: number, r: number, g: number, b: number, glow: number, grav: number, drag: number) {
    const j = i * 4;
    this.aPos[j] = x; this.aPos[j + 1] = y; this.aPos[j + 2] = z; this.aPos[j + 3] = shared.uTime.value;
    this.aVel[j] = vx; this.aVel[j + 1] = vy; this.aVel[j + 2] = vz; this.aVel[j + 3] = life;
    this.aMeta[j] = s0; this.aMeta[j + 1] = s1; this.aMeta[j + 2] = kind; this.aMeta[j + 3] = seed;
    this.aCol[j] = r; this.aCol[j + 1] = g; this.aCol[j + 2] = b; this.aCol[j + 3] = glow;
    this.aPhys[i * 2] = grav; this.aPhys[i * 2 + 1] = drag;
  }
  private alloc(): number {
    const i = this.head;
    this.head = (this.head + 1) % MAXP;
    if (this.dirtyFrom < 0) this.dirtyFrom = i;
    if (this.head === 0) this.wrapped = true;
    this.dirtyTo = i;
    return i;
  }

  burst(p: { x: number; y: number; z: number }, b: Burst) {
    this.c1.set(b.color);
    this.c2.set(b.color2 ?? b.color);
    const v0 = b.v0 ?? 2, v1 = b.v1 ?? 6;
    const cone = b.cone ?? 0;
    for (let n = 0; n < b.n; n++) {
      const i = this.alloc();
      // random unit vector
      const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2;
      const sr = Math.sqrt(1 - u * u);
      let dx = sr * Math.cos(th), dy = u, dz = sr * Math.sin(th);
      if (b.dir) {
        dx = dx * (1 - cone) + b.dir.x * cone; dy = dy * (1 - cone) + b.dir.y * cone; dz = dz * (1 - cone) + b.dir.z * cone;
        const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
      }
      const sp = v0 + Math.random() * (v1 - v0);
      const k = Math.random();
      const sprd = b.spread ?? 0;
      this.write(
        i,
        p.x + (Math.random() - 0.5) * sprd, p.y + (Math.random() - 0.5) * sprd, p.z + (Math.random() - 0.5) * sprd,
        dx * sp, dy * sp + (b.up ?? 0), dz * sp,
        (b.life0 ?? 0.3) + Math.random() * ((b.life1 ?? 0.6) - (b.life0 ?? 0.3)),
        b.size0 ?? 0.05, b.size1 ?? b.size0 ?? 0.05, b.kind, Math.random(),
        this.c1.r + (this.c2.r - this.c1.r) * k, this.c1.g + (this.c2.g - this.c1.g) * k, this.c1.b + (this.c2.b - this.c1.b) * k,
        b.glow ?? 3, b.grav ?? 0, b.drag ?? 0,
      );
    }
  }
  /** a single particle with explicit velocity */
  one(kind: PK, x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, s0: number, s1: number, color: number, glow = 3, grav = 0, drag = 0, seed = Math.random()) {
    this.c1.set(color);
    this.write(this.alloc(), x, y, z, vx, vy, vz, life, s0, s1, kind, seed, this.c1.r, this.c1.g, this.c1.b, glow, grav, drag);
  }

  // ---- canned effects
  /** blade hit: sparks along the cut, a flash, an ink splash */
  hit(p: THREE.Vector3, dir: THREE.Vector3, color = 0x66e8ff, heavy = false) {
    const k = heavy ? 1.6 : 1;
    this.one(PK.Flash, p.x, p.y, p.z, 0, 0, 0, 0.13, 0.22 * k, 0.6 * k, 0xffffff, 2.6);
    this.burst(p, { kind: PK.Spark, n: Math.round(14 * k), v0: 4, v1: 15 * k, dir, cone: 0.55, life0: 0.18, life1: 0.45, size0: 0.035, color: 0xffffff, color2: color, grav: 14, drag: 2.5, glow: 5 });
    this.burst(p, { kind: PK.Ink, n: Math.round(5 * k), v0: 1, v1: 5, dir, cone: 0.4, life0: 0.3, life1: 0.6, size0: 0.1, size1: 0.3, color: 0x05070c, grav: 9, drag: 2, glow: 1 });
    this.one(PK.Ring, p.x, p.y, p.z, 0, 0, 0, 0.22, 0.1, 0.8 * k, color, 1.8, 0, 0, 0.9);
    this.light(p, color, 6 * k, 0.16, 5);
  }
  /** spark shower off stone / metal */
  clang(p: THREE.Vector3, n: THREE.Vector3, color = 0xffc878) {
    this.burst(p, { kind: PK.Spark, n: 10, v0: 3, v1: 9, dir: n, cone: 0.5, life0: 0.2, life1: 0.5, size0: 0.03, color: 0xffffff, color2: color, grav: 16, drag: 1.5, glow: 4 });
    this.one(PK.Flash, p.x, p.y, p.z, 0, 0, 0, 0.1, 0.2, 0.5, color, 4);
  }
  /** landing / slam: ground ring + dust + splash on wet stone */
  slam(p: { x: number; y: number; z: number }, r = 2.5, color = 0x9fd8ff) {
    this.one(PK.Ring, p.x, p.y + 0.06, p.z, 0, 0, 0, 0.45, 0.3, r, color, 2.5, 0, 0, 0.1);
    this.one(PK.Ring, p.x, p.y + 0.06, p.z, 0, 0, 0, 0.3, 0.2, r * 0.6, 0xffffff, 2, 0, 0, 0.1);
    this.burst(p, { kind: PK.Smoke, n: 10, v0: 1.5, v1: r * 2, dir: new THREE.Vector3(0, 0.25, 0), cone: 0.2, life0: 0.5, life1: 1.1, size0: 0.3, size1: 1.3, color: 0x8ea0c0, drag: 3, glow: 0.5, spread: 0.4 });
    this.burst(p, { kind: PK.Spark, n: 16, v0: 2, v1: 7, dir: new THREE.Vector3(0, 1, 0), cone: 0.5, life0: 0.25, life1: 0.6, size0: 0.025, color: 0xcfe8ff, grav: 18, drag: 1, glow: 2.5, spread: r * 0.5 });
  }
  /** footstep splash */
  step(p: { x: number; y: number; z: number }, strength = 1) {
    this.burst(p, { kind: PK.Spark, n: Math.round(3 * strength), v0: 0.8, v1: 2.6 * strength, dir: new THREE.Vector3(0, 1, 0), cone: 0.6, life0: 0.15, life1: 0.32, size0: 0.016, color: 0xa8c8f0, grav: 14, glow: 1.4 });
    if (strength > 1.2) this.one(PK.Ring, p.x, p.y + 0.04, p.z, 0, 0, 0, 0.35, 0.05, 0.4, 0x8fb0e0, 1.0, 0, 0, 0.1);
  }
  /** dash / dodge afterimage puff */
  puff(p: { x: number; y: number; z: number }, color = 0x9fb4d8, n = 6, size = 0.9) {
    this.burst(p, { kind: PK.Smoke, n, v0: 0.3, v1: 1.6, life0: 0.35, life1: 0.8, size0: size * 0.35, size1: size, color, drag: 2, glow: 0.6, spread: 0.5 });
  }
  /** death: the body bursts into ink and embers */
  death(p: THREE.Vector3, color = 0xff5a36, big = false) {
    const k = big ? 2.2 : 1;
    this.burst(p, { kind: PK.Ink, n: Math.round(22 * k), v0: 1, v1: 7 * k, life0: 0.5, life1: 1.1, size0: 0.14, size1: 0.6 * k, color: 0x05070c, grav: 6, drag: 2.2, glow: 1, spread: 0.6, up: 2 });
    this.burst(p, { kind: PK.Glow, n: Math.round(26 * k), v0: 0.5, v1: 4 * k, life0: 0.6, life1: 1.6, size0: 0.06, size1: 0.01, color, color2: 0xffd27a, grav: -2.5, drag: 1.6, glow: 3, spread: 0.8 });
    this.one(PK.Flash, p.x, p.y, p.z, 0, 0, 0, 0.2, 0.35 * k, 1.2 * k, color, 2.2);
    this.one(PK.Ring, p.x, p.y, p.z, 0, 0, 0, 0.4, 0.2, 2.4 * k, color, 2.5, 0, 0, 0.9);
    this.light(p, color, 9 * k, 0.4, 7);
  }
  /** firework burst: gold and cinnabar chrysanthemum */
  firework(p: THREE.Vector3, scale = 1) {
    this.one(PK.Flash, p.x, p.y, p.z, 0, 0, 0, 0.22, 1.5 * scale, 5 * scale, 0xfff0c0, 6);
    this.burst(p, { kind: PK.Spark, n: Math.round(70 * scale), v0: 9, v1: 15 * scale, life0: 0.7, life1: 1.25, size0: 0.05, color: 0xffc850, color2: 0xffe9a0, grav: 5, drag: 2.6, glow: 6 });
    this.burst(p, { kind: PK.Spark, n: Math.round(50 * scale), v0: 4, v1: 9 * scale, life0: 0.6, life1: 1.1, size0: 0.05, color: 0xff4028, color2: 0xff7a3a, grav: 5, drag: 2.4, glow: 6 });
    this.burst(p, { kind: PK.Glow, n: Math.round(40 * scale), v0: 3, v1: 13 * scale, life0: 0.9, life1: 1.9, size0: 0.09, size1: 0.0, color: 0xffd27a, color2: 0xff5a36, grav: 3.5, drag: 2.8, glow: 5 });
    this.burst(p, { kind: PK.Smoke, n: 8, v0: 0.5, v1: 3, life0: 0.8, life1: 1.8, size0: 0.6, size1: 2.6 * scale, color: 0xc08a70, drag: 2, glow: 0.7, spread: 0.6 });
    this.one(PK.Ring, p.x, p.y, p.z, 0, 0, 0, 0.5, 0.4, 6 * scale, 0xffc850, 3, 0, 0, 0.9);
    this.light(p, 0xffb040, 26 * scale, 0.6, 14);
  }
  /** pickup / level-up sparkle column */
  sparkle(p: { x: number; y: number; z: number }, color = 0xffd27a, n = 18, h = 2) {
    this.burst(p, { kind: PK.Glow, n, v0: 0.2, v1: 1.2, life0: 0.6, life1: 1.4, size0: 0.06, size1: 0.0, color, grav: -h * 1.6, drag: 1, glow: 4, spread: 0.9 });
  }

  light(p: { x: number; y: number; z: number }, color: number, radius: number, life: number, _power = 4, follow?: THREE.Object3D) {
    this.lights.push({ pos: new THREE.Vector3(p.x, p.y, p.z), col: new THREE.Color(color), r: radius, life, max: life, follow });
    if (this.lights.length > 12) this.lights.shift();
  }
  /** persistent lights owned by callers (weapon glow etc.): set each frame */
  private held: { pos: THREE.Vector3; col: THREE.Color; r: number; k: number }[] = [];
  hold(p: { x: number; y: number; z: number }, color: number, radius: number, k = 1) {
    this.held.push({ pos: new THREE.Vector3(p.x, p.y, p.z), col: new THREE.Color(color), r: radius, k });
  }

  trail(color: number, width = 1, life = 0.5): Trail {
    const t = new Trail(color, width, life);
    this.trails.push(t);
    this.group.add(t.mesh);
    return t;
  }
  beam(color: number, width = 0.05, kind: 'rope' | 'bolt' | 'tracer' = 'rope'): Beam {
    const b = new Beam(color, width, kind);
    this.beams.push(b);
    this.group.add(b.mesh);
    return b;
  }
  removeBeam(b: Beam) {
    const i = this.beams.indexOf(b);
    if (i >= 0) this.beams.splice(i, 1);
    this.group.remove(b.mesh);
    b.mesh.geometry.dispose();
  }
  removeTrail(t: Trail) {
    const i = this.trails.indexOf(t);
    if (i >= 0) this.trails.splice(i, 1);
    this.group.remove(t.mesh);
    t.mesh.geometry.dispose();
  }

  update(dt: number, camPos: THREE.Vector3) {
    this.time += dt;
    if (this.dirtyFrom >= 0) {
      for (const a of this.attrs) {
        a.clearUpdateRanges();
        if (this.wrapped || this.dirtyTo < this.dirtyFrom) a.addUpdateRange(0, MAXP * a.itemSize);
        else a.addUpdateRange(this.dirtyFrom * a.itemSize, (this.dirtyTo - this.dirtyFrom + 1) * a.itemSize);
        a.needsUpdate = true;
      }
      this.dirtyFrom = -1; this.wrapped = false;
    }
    for (const t of this.trails) t.update(dt);
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.update(dt);
      if (b.autoRemove && b.life <= 0) this.removeBeam(b);
    }
    // choose the 4 strongest lights near the camera
    for (let i = this.lights.length - 1; i >= 0; i--) {
      const l = this.lights[i];
      l.life -= dt;
      if (l.follow) l.follow.getWorldPosition(l.pos);
      if (l.life <= 0) this.lights.splice(i, 1);
    }
    const cand: { pos: THREE.Vector3; col: THREE.Color; r: number; k: number; score: number }[] = [];
    for (const l of this.lights) {
      const k = (l.life / l.max) ** 1.5;
      cand.push({ pos: l.pos, col: l.col, r: l.r, k, score: (k * l.r) / (1 + l.pos.distanceTo(camPos) * 0.05) });
    }
    for (const h of this.held) cand.push({ pos: h.pos, col: h.col, r: h.r, k: h.k, score: (h.k * h.r) / (1 + h.pos.distanceTo(camPos) * 0.05) });
    this.held.length = 0;
    cand.sort((a, b) => b.score - a.score);
    for (let i = 0; i < 4; i++) {
      const c = cand[i];
      const pp = shared.uPLPos.value[i], pc = shared.uPLCol.value[i];
      if (c) { pp.set(c.pos.x, c.pos.y, c.pos.z, c.r); pc.set(c.col.r * c.k, c.col.g * c.k, c.col.b * c.k); }
      else { pp.set(0, -9999, 0, 1); pc.set(0, 0, 0); }
    }
  }
}

// ---------------------------------------------------------------- blade trail
const TR_N = 56;
/** A ribbon swept by a blade edge. Strokes fade slowly: they "hang glowing in the mist". */
export class Trail {
  mesh: THREE.Mesh;
  private pos: Float32Array;
  private meta: Float32Array; // birth time, v (0 base .. 1 tip), u along stroke
  private count = 0;
  private head = 0;
  private lastB = new THREE.Vector3(); private lastT = new THREE.Vector3();
  private prevB = new THREE.Vector3(); private prevT = new THREE.Vector3();
  private has = 0;
  private u = 0;
  active = false;
  private mat: THREE.ShaderMaterial;
  constructor(color: number, width: number, public life: number) {
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(TR_N * 2 * 3);
    this.meta = new Float32Array(TR_N * 2 * 3);
    for (let i = 0; i < TR_N * 2; i++) this.meta[i * 3] = -1000;
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aMeta', new THREE.BufferAttribute(this.meta, 3).setUsage(THREE.DynamicDrawUsage));
    const idx: number[] = [];
    for (let i = 0; i < TR_N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setIndex(idx);
    this.mat = fxMaterial(
      /* glsl */ `
      uniform vec3 uColor; uniform float uLife; uniform float uWidth;
      in vec3 vMeta;
      void main() {
        float age = (uTime - vMeta.x) / uLife;
        if (age > 1.0 || age < 0.0) discard;
        float v = vMeta.y;
        // brush stroke: bright leading edge at the tip, dry-brush streaks toward the base that eat in as it ages
        float streak = vnoise(vec2(v * 26.0, vMeta.z * 0.9)) * 0.6 + vnoise(vec2(v * 70.0, vMeta.z * 2.2)) * 0.4;
        float body = smoothstep(0.0, 0.35, v) * smoothstep(1.0, 0.86, v);
        float eat = smoothstep(age * 1.25 - 0.1, age * 1.25 + 0.3, streak * (0.3 + 0.7 * v));
        float edge = smoothstep(0.72, 0.97, v) * smoothstep(1.0, 0.97, v);
        float fresh = exp(-age * 9.0);
        float a = (body * eat * (0.16 + 0.34 * v) + edge * 1.25) * pow(1.0 - age, 1.6) * uWidth;
        vec3 c = mix(uColor, vec3(1.0), clamp(fresh * 0.5 + edge * 0.45 * (1.0 - age), 0.0, 1.0));
        float m = mistAmount(vWorld);
        gl_FragColor = vec4(c * a * (1.25 + fresh * 1.5) * (1.0 - m * 0.6), 0.0);
        gBuf = vec4(0.0);
      }`,
      { uColor: { value: new THREE.Color(color) }, uLife: { value: life }, uWidth: { value: width } },
      true,
      /* glsl */ `
      ${GLSL_COMMON}
      in vec3 aMeta; out vec3 vMeta; out vec2 vUv; out vec3 vWorld;
      void main() { vMeta = aMeta; vUv = vec2(0.0); vWorld = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    );
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 18;
  }
  setColor(c: number) {
    (this.mat.uniforms.uColor.value as THREE.Color).set(c);
  }
  private push(b: THREE.Vector3, t: THREE.Vector3, time: number) {
    // shift ring: we keep an ordered strip, so write at head and rotate by copying (N is small)
    if (this.count === TR_N) {
      this.pos.copyWithin(0, 6);
      this.meta.copyWithin(0, 6);
      this.count--;
    }
    const j = this.count * 6;
    this.pos[j] = b.x; this.pos[j + 1] = b.y; this.pos[j + 2] = b.z;
    this.pos[j + 3] = t.x; this.pos[j + 4] = t.y; this.pos[j + 5] = t.z;
    this.meta[j] = time; this.meta[j + 1] = 0; this.meta[j + 2] = this.u;
    this.meta[j + 3] = time; this.meta[j + 4] = 1; this.meta[j + 5] = this.u;
    this.count++;
    void this.head;
  }
  /** feed the blade's base and tip once per frame while the stroke is live */
  feed(base: THREE.Vector3, tip: THREE.Vector3) {
    const now = shared.uTime.value;
    if (!this.active) {
      // start a new stroke: a degenerate break so strokes do not connect
      this.active = true;
      this.has = 0;
      if (this.count > 0) { this.push(base, base, -1000); }
      this.push(base, base, -1000);
    }
    if (this.has >= 1) {
      // Catmull-Rom between the last and the new sample for a smooth arc
      const steps = Math.min(5, Math.max(1, Math.ceil(tip.distanceTo(this.lastT) / 0.22)));
      for (let s = 1; s <= steps; s++) {
        const k = s / steps;
        const b = _a.copy(this.lastB), t = _b.copy(this.lastT);
        if (this.has >= 2 && steps > 1) {
          cr(this.prevB, this.lastB, base, k, b);
          cr(this.prevT, this.lastT, tip, k, t);
        } else { b.lerp(base, k); t.lerp(tip, k); }
        this.u += 0.2;
        this.push(b, t, now - (1 - k) * 0.012);
      }
    } else this.push(base, tip, now);
    this.prevB.copy(this.lastB); this.prevT.copy(this.lastT);
    this.lastB.copy(base); this.lastT.copy(tip);
    this.has++;
    this.mesh.geometry.attributes.position.needsUpdate = true;
    this.mesh.geometry.attributes.aMeta.needsUpdate = true;
    this.mesh.geometry.setDrawRange(0, Math.max(0, (this.count - 1) * 6));
  }
  end() {
    this.active = false;
  }
  update(_dt: number) {}
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
/** quadratic-ish Catmull-Rom through p1..p2 using p0 as the incoming tangent */
function cr(p0: THREE.Vector3, p1: THREE.Vector3, p2: THREE.Vector3, t: number, out: THREE.Vector3) {
  const t2 = t * t, t3 = t2 * t;
  // p3 extrapolated
  const x3 = p2.x * 2 - p1.x, y3 = p2.y * 2 - p1.y, z3 = p2.z * 2 - p1.z;
  out.set(
    0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - x3) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + x3) * t3),
    0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - y3) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + y3) * t3),
    0.5 * (2 * p1.z + (-p0.z + p2.z) * t + (2 * p0.z - 5 * p1.z + 4 * p2.z - z3) * t2 + (-p0.z + 3 * p1.z - 3 * p2.z + z3) * t3),
  );
}

// ---------------------------------------------------------------- beam
const BM_N = 24;
/** camera-facing strip between two points: grapple rope (sags), lightning bolt (jitters), tracer (fades). */
export class Beam {
  mesh: THREE.Mesh;
  a = new THREE.Vector3(); b = new THREE.Vector3();
  life = 1; max = 1; autoRemove = false;
  sag = 0; jitter = 0;
  private mat: THREE.ShaderMaterial;
  constructor(color: number, public width: number, public kind: 'rope' | 'bolt' | 'tracer') {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(BM_N * 2 * 3);
    const uv = new Float32Array(BM_N * 2 * 2);
    for (let i = 0; i < BM_N; i++) { uv[i * 4] = i / (BM_N - 1); uv[i * 4 + 1] = -1; uv[i * 4 + 2] = i / (BM_N - 1); uv[i * 4 + 3] = 1; }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const idx: number[] = [];
    for (let i = 0; i < BM_N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setIndex(idx);
    this.mat = fxMaterial(
      /* glsl */ `
      uniform vec3 uColor; uniform float uFade; uniform float uKind;
      void main() {
        float core = smoothstep(1.0, 0.0, abs(vUv.y));
        float a = core * core * uFade;
        vec3 c = mix(uColor, vec3(1.0), core * core * 0.7);
        if (uKind > 1.5) a *= smoothstep(0.0, 0.3, vUv.x) ; // tracer: tail fades
        gl_FragColor = vec4(c * a * 3.0, 0.0);
        gBuf = vec4(0.0);
      }`,
      { uColor: { value: new THREE.Color(color) }, uFade: { value: 1 }, uKind: { value: kind === 'rope' ? 0 : kind === 'bolt' ? 1 : 2 }, uA: { value: this.a }, uB: { value: this.b }, uWidth: { value: width }, uSag: { value: 0 }, uJit: { value: 0 } },
      true,
      /* glsl */ `
      ${GLSL_COMMON}
      uniform vec3 uA; uniform vec3 uB; uniform float uWidth; uniform float uSag; uniform float uJit;
      out vec2 vUv; out vec3 vWorld;
      void main() {
        vUv = uv;
        float t = uv.x;
        vec3 c = mix(uA, uB, t);
        c.y -= sin(t * 3.14159) * uSag;
        if (uJit > 0.0) {
          float e = sin(t * 3.14159);
          float tt = floor(uTime * 30.0);
          c += (vec3(hash11(t * 31.0 + tt), hash11(t * 17.0 + tt + 3.0), hash11(t * 23.0 + tt + 7.0)) - 0.5) * uJit * e;
        }
        vec3 dir = normalize(uB - uA + vec3(0.0001));
        vec3 side = normalize(cross(dir, normalize(uCamPos - c)));
        c += side * uv.y * uWidth;
        vWorld = c;
        gl_Position = projectionMatrix * viewMatrix * vec4(c, 1.0);
      }`,
    );
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 19;
  }
  set(a: THREE.Vector3, b: THREE.Vector3) {
    this.a.copy(a); this.b.copy(b);
  }
  update(dt: number) {
    if (this.autoRemove) this.life -= dt;
    this.mat.uniforms.uFade.value = this.autoRemove ? Math.max(0, this.life / this.max) : 1;
    this.mat.uniforms.uSag.value = this.sag;
    this.mat.uniforms.uJit.value = this.jitter;
    this.mat.uniforms.uWidth.value = this.width;
  }
}
