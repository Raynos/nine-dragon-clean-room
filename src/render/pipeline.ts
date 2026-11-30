// Render pipeline: scene -> HDR + G-buffer -> bloom chain -> ink/wash composite.
import * as THREE from 'three';
import { shared } from './shared';

const FS_VERT = /* glsl */ `
out vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

function fsMat(frag: string, uniforms: Record<string, THREE.IUniform>): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: FS_VERT,
    fragmentShader: 'layout(location = 0) out highp vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor\n' + frag,
    uniforms,
    depthTest: false,
    depthWrite: false,
  });
}

const PREFILTER = /* glsl */ `
precision highp float;
in vec2 vUv;
uniform sampler2D tColor;
uniform vec2 uTexel;
void main() {
  vec3 c = vec3(0.0);
  c += texture(tColor, vUv + uTexel * vec2(-1.0, -1.0)).rgb;
  c += texture(tColor, vUv + uTexel * vec2(1.0, -1.0)).rgb;
  c += texture(tColor, vUv + uTexel * vec2(-1.0, 1.0)).rgb;
  c += texture(tColor, vUv + uTexel * vec2(1.0, 1.0)).rgb;
  c *= 0.25;
  float l = max(c.r, max(c.g, c.b));
  float k = max(l - 0.95, 0.0) / max(l, 1e-4);
  gl_FragColor = vec4(min(c * k, vec3(12.0)), 1.0);
}`;

const DOWN = /* glsl */ `
precision highp float;
in vec2 vUv;
uniform sampler2D tColor;
uniform vec2 uTexel;
void main() {
  vec3 c = texture(tColor, vUv).rgb * 4.0;
  c += texture(tColor, vUv + uTexel * vec2(-1.0, -1.0)).rgb;
  c += texture(tColor, vUv + uTexel * vec2(1.0, -1.0)).rgb;
  c += texture(tColor, vUv + uTexel * vec2(-1.0, 1.0)).rgb;
  c += texture(tColor, vUv + uTexel * vec2(1.0, 1.0)).rgb;
  gl_FragColor = vec4(c / 8.0, 1.0);
}`;

const UP = /* glsl */ `
precision highp float;
in vec2 vUv;
uniform sampler2D tColor;
uniform sampler2D tAdd;
uniform vec2 uTexel;
uniform float uMix;
void main() {
  vec3 c = vec3(0.0);
  c += texture(tColor, vUv + uTexel * vec2(-1.0, 0.0)).rgb * 2.0;
  c += texture(tColor, vUv + uTexel * vec2(1.0, 0.0)).rgb * 2.0;
  c += texture(tColor, vUv + uTexel * vec2(0.0, -1.0)).rgb * 2.0;
  c += texture(tColor, vUv + uTexel * vec2(0.0, 1.0)).rgb * 2.0;
  c += texture(tColor, vUv + uTexel * vec2(-1.0, -1.0)).rgb;
  c += texture(tColor, vUv + uTexel * vec2(1.0, -1.0)).rgb;
  c += texture(tColor, vUv + uTexel * vec2(-1.0, 1.0)).rgb;
  c += texture(tColor, vUv + uTexel * vec2(1.0, 1.0)).rgb;
  c /= 12.0;
  gl_FragColor = vec4(texture(tAdd, vUv).rgb + c * uMix, 1.0);
}`;

const COMPOSITE = /* glsl */ `
precision highp float;
in vec2 vUv;
uniform sampler2D tColor;
uniform sampler2D tG;
uniform sampler2D tDepth;
uniform sampler2D tBloom;
uniform vec2 uTexel;
uniform vec2 uRes;
uniform vec2 uNearFar;
uniform float uTime;
uniform float uInk;
uniform float uLineW;
uniform float uBloom;
uniform float uExposure;
uniform vec3 uInkColor;
uniform vec4 uVignette; // rgb tint, a strength
uniform float uDamage; // red pulse at screen edges
uniform float uSpeed; // speed lines / radial smear
uniform float uFade; // fade to ink
uniform float uSat;
uniform mat4 uInvViewProj;
uniform vec3 uCamPos;
uniform mat4 uViewProj;

float hash21(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1, 0)), u.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), u.x), u.y);
}
float lin(float d) {
  float z = d * 2.0 - 1.0;
  return 2.0 * uNearFar.x * uNearFar.y / (uNearFar.y + uNearFar.x - z * (uNearFar.y - uNearFar.x));
}
vec3 octDec(vec2 e) {
  e = e * 2.0 - 1.0;
  vec3 n = vec3(e.x, 1.0 - abs(e.x) - abs(e.y), e.y);
  if (n.y < 0.0) { vec2 s = vec2(n.x >= 0.0 ? 1.0 : -1.0, n.z >= 0.0 ? 1.0 : -1.0); n.xz = (1.0 - abs(n.zx)) * s; }
  return normalize(n);
}
vec3 tonemap(vec3 x) {
  // filmic curve with a soft shoulder that keeps neon saturated
  x *= uExposure;
  vec3 a = x * (2.51 * x + 0.03);
  vec3 b = x * (2.43 * x + 0.59) + 0.14;
  return clamp(a / b, 0.0, 1.0);
}

void main() {
  vec2 uv = vUv;
  // radial smear while falling / zipping
  vec2 dirC = uv - 0.5;
  vec4 c0 = texture(tColor, uv);
  vec3 col = c0.rgb;
  if (uSpeed > 0.01) {
    float r2 = dot(dirC, dirC);
    vec3 acc = col;
    for (int i = 1; i <= 5; i++) acc += texture(tColor, uv - dirC * (float(i) * 0.012 * uSpeed * r2 * 4.0)).rgb;
    col = acc / 6.0;
  }
  float mist = c0.a;
  vec4 g0 = texture(tG, uv);
  float d0 = lin(texture(tDepth, uv).x);

  // ---- wet-stone reflections: march the mirrored view ray in screen space
  if (g0.a > 0.12 && g0.a < 0.6) {
    vec4 ndc = vec4(uv * 2.0 - 1.0, texture(tDepth, uv).x * 2.0 - 1.0, 1.0);
    vec4 wp4 = uInvViewProj * ndc;
    vec3 wp = wp4.xyz / wp4.w;
    vec3 V = normalize(wp - uCamPos);
    vec3 R = reflect(V, vec3(0.0, 1.0, 0.0));
    float jit = hash21(gl_FragCoord.xy);
    vec3 hitCol = vec3(0.0);
    float hitW = 0.0;
    float stepLen = 0.7 + d0 * 0.04;
    vec3 rp = wp + R * stepLen * (0.8 + 0.4 * jit);
    for (int i = 0; i < 14; i++) {
      vec4 cp = uViewProj * vec4(rp, 1.0);
      vec2 suv = cp.xy / cp.w * 0.5 + 0.5;
      if (cp.w <= 0.0 || suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) break;
      float sd = lin(texture(tDepth, suv).x);
      float rd = cp.w;
      if (sd < rd && rd - sd < stepLen * 3.0 + 2.0) {
        // refine: bisect between the last free sample and this one so reflections are crisp, not stepped
        vec3 lo = rp - R * stepLen, hi = rp;
        for (int k = 0; k < 5; k++) {
          vec3 mid = (lo + hi) * 0.5;
          vec4 mp = uViewProj * vec4(mid, 1.0);
          vec2 muv = mp.xy / mp.w * 0.5 + 0.5;
          if (lin(texture(tDepth, muv).x) < mp.w) hi = mid; else lo = mid;
        }
        vec4 hp = uViewProj * vec4(hi, 1.0);
        suv = hp.xy / hp.w * 0.5 + 0.5;
        // wet stone smears the image along the reflection: two taps up and down the streak
        vec2 smear = vec2(0.0, uTexel.y * (2.0 + 6.0 * jit));
        vec3 sc = texture(tColor, suv).rgb * 0.5 + texture(tColor, suv + smear).rgb * 0.25 + texture(tColor, suv - smear).rgb * 0.25;
        float edgeFade = smoothstep(0.0, 0.12, suv.y) * smoothstep(1.0, 0.88, suv.y) * smoothstep(0.0, 0.08, suv.x) * smoothstep(1.0, 0.92, suv.x);
        hitCol = sc; hitW = edgeFade;
        break;
      }
      stepLen *= 1.26;
      rp += R * stepLen;
    }
    float fres = pow(1.0 - max(dot(-V, vec3(0.0, 1.0, 0.0)), 0.0), 2.0);
    float wet = g0.a * 2.0;
    float lum = max(hitCol.r, max(hitCol.g, hitCol.b));
    col += hitCol * hitW * wet * (0.1 + 0.9 * fres) * (0.06 + 0.94 * smoothstep(0.55, 2.2, lum)) * (1.0 - mist);
  }

  // ---- ink lines from depth / normal / id discontinuities
  float wob = vnoise(uv * uRes * 0.035) - 0.5;
  float lw = uLineW * (1.0 + wob * 0.7);
  vec2 o = uTexel * lw;
  vec2 offs[4] = vec2[4](vec2(o.x, 0.0), vec2(-o.x, 0.0), vec2(0.0, o.y), vec2(0.0, -o.y));
  vec3 n0 = octDec(g0.rg);
  float eD = 0.0, eN = 0.0, eI = 0.0, emis = step(0.9, g0.a);
  for (int i = 0; i < 4; i++) {
    vec2 u2 = uv + offs[i];
    vec4 g = texture(tG, u2);
    float d = lin(texture(tDepth, u2).x);
    eD = max(eD, abs(d - d0) / (min(d, d0) * 0.045 + 0.06));
    eN = max(eN, 1.0 - dot(n0, octDec(g.rg)));
    eI = max(eI, step(0.004, abs(g.b - g0.b)));
    emis = max(emis, step(0.9, g.a));
  }
  float edge = max(smoothstep(0.6, 1.4, eD), max(smoothstep(0.25, 0.6, eN), eI * 0.85));
  // far lines thin out and dissolve into the mist like distant ridges in a scroll
  float ink = edge * uInk * (1.0 - smoothstep(0.35, 0.95, mist)) * (1.0 - 0.75 * emis);
  ink *= 0.75 + 0.5 * vnoise(uv * uRes * 0.11 + 7.0);

  // ---- bloom (neon bleeding into mist)
  vec3 bloom = texture(tBloom, uv).rgb;
  col += bloom * uBloom;

  // ink on top of light, but neon glow still bleeds over the line a little
  col = mix(col, uInkColor + bloom * uBloom * 0.5, clamp(ink, 0.0, 1.0));

  col = tonemap(col);

  // wash: blue-hour grade. Lift shadows toward indigo, keep highlights clean.
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(l), col, uSat);
  col = mix(col, col * vec3(0.9, 0.97, 1.1) + vec3(0.012, 0.018, 0.04), 0.6 * (1.0 - smoothstep(0.0, 0.7, l)));

  // silk / paper grain
  float fib = vnoise(vec2(uv.x * uRes.x * 0.5, uv.y * uRes.y * 0.045)) * 0.6 + vnoise(uv * uRes * 0.5) * 0.4;
  col *= 0.955 + 0.09 * fib;

  // vignette (ink pooled at the borders of the scroll)
  float vg = smoothstep(0.35, 1.05, length(dirC * vec2(1.0, 0.85)) * 1.35);
  col = mix(col, uVignette.rgb, vg * uVignette.a);
  col = mix(col, vec3(0.75, 0.05, 0.04), vg * uDamage);
  col = mix(col, uInkColor * 0.4, uFade);

  // dither to kill banding in the mist gradients
  col += (hash21(gl_FragCoord.xy + fract(uTime) * 13.0) - 0.5) / 255.0;
  gl_FragColor = vec4(pow(col, vec3(1.0 / 2.2)), 1.0);
}`;

export class Pipeline {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(60, 1, 0.15, 900);
  private rt!: THREE.WebGLRenderTarget;
  private bloomRT: THREE.WebGLRenderTarget[] = [];
  private bloomUp: THREE.WebGLRenderTarget[] = [];
  private fsScene = new THREE.Scene();
  private fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private quad: THREE.Mesh;
  private mPre = fsMat(PREFILTER, { tColor: { value: null }, uTexel: { value: new THREE.Vector2() } });
  private mDown = fsMat(DOWN, { tColor: { value: null }, uTexel: { value: new THREE.Vector2() } });
  private mUp = fsMat(UP, { tColor: { value: null }, tAdd: { value: null }, uTexel: { value: new THREE.Vector2() }, uMix: { value: 1 } });
  comp = fsMat(COMPOSITE, {
    tColor: { value: null },
    tG: { value: null },
    tDepth: { value: null },
    tBloom: { value: null },
    uTexel: { value: new THREE.Vector2() },
    uRes: { value: new THREE.Vector2() },
    uNearFar: { value: new THREE.Vector2(0.15, 900) },
    uTime: shared.uTime,
    uInk: { value: 0.92 },
    uLineW: { value: 1.0 },
    uBloom: { value: 0.85 },
    uExposure: { value: 1.0 },
    uInkColor: { value: new THREE.Color(0x05080f) },
    uVignette: { value: new THREE.Vector4(0.01, 0.02, 0.05, 0.62) },
    uDamage: { value: 0 },
    uSpeed: { value: 0 },
    uFade: { value: 0 },
    uSat: { value: 1.08 },
    uInvViewProj: { value: new THREE.Matrix4() },
    uViewProj: { value: new THREE.Matrix4() },
    uCamPos: shared.uCamPos,
  });
  width = 1;
  height = 1;
  /** render scale relative to CSS pixels (dynamic resolution) */
  scale = 2;
  maxScale = 2;
  minScale = 1;
  private frameAvg = 16;
  bloomLevels = 5;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false, depth: false });
    this.renderer.autoClear = true;
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.renderer.info.autoReset = false;
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    tri.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
    this.quad = new THREE.Mesh(tri, this.mPre);
    this.quad.frustumCulled = false;
    this.fsScene.add(this.quad);
    this.scene.matrixWorldAutoUpdate = true;
  }

  private cap = 2;
  private dpr = 2;
  setQuality(q: 'auto' | 'high' | 'low') {
    this.cap = q === 'low' ? 1.3 : q === 'high' ? 2.5 : 2;
    if (this.cssW) this.resize(this.cssW, this.cssH, this.dpr);
  }
  resize(cssW: number, cssH: number, dpr: number) {
    const prevMax = this.maxScale;
    this.dpr = dpr;
    this.maxScale = Math.min(dpr, this.cap);
    this.minScale = Math.min(1, this.maxScale);
    if (this.scale > this.maxScale || prevMax !== this.maxScale) this.scale = this.maxScale;
    this.cssW = cssW;
    this.cssH = cssH;
    this.applySize();
  }
  private cssW = 1;
  private cssH = 1;

  private applySize() {
    const w = Math.max(2, Math.round(this.cssW * this.scale));
    const h = Math.max(2, Math.round(this.cssH * this.scale));
    if (w === this.width && h === this.height && this.rt) return;
    this.width = w;
    this.height = h;
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(w, h, false);
    this.rt?.dispose();
    const depthTexture = new THREE.DepthTexture(w, h);
    depthTexture.type = THREE.UnsignedIntType;
    depthTexture.minFilter = depthTexture.magFilter = THREE.NearestFilter;
    this.rt = new THREE.WebGLRenderTarget(w, h, {
      count: 2,
      type: THREE.HalfFloatType,
      depthTexture,
      depthBuffer: true,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    });
    this.rt.textures[1].type = THREE.UnsignedByteType;
    this.rt.textures[1].minFilter = this.rt.textures[1].magFilter = THREE.NearestFilter;
    for (const r of [...this.bloomRT, ...this.bloomUp]) r.dispose();
    this.bloomRT = [];
    this.bloomUp = [];
    let bw = w >> 1, bh = h >> 1;
    for (let i = 0; i < this.bloomLevels; i++) {
      const opt = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
      this.bloomRT.push(new THREE.WebGLRenderTarget(Math.max(2, bw), Math.max(2, bh), opt));
      this.bloomUp.push(new THREE.WebGLRenderTarget(Math.max(2, bw), Math.max(2, bh), opt));
      bw >>= 1;
      bh >>= 1;
    }
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.comp.uniforms.uTexel.value.set(1 / w, 1 / h);
    this.comp.uniforms.uRes.value.set(w, h);
    // ink line width tracks resolution so lines stay ~1.3 css px
    this.comp.uniforms.uLineW.value = Math.max(1, this.scale * 0.62);
  }

  /** dynamic resolution: call with the measured frame time */
  adapt(frameMs: number) {
    this.frameAvg += (frameMs - this.frameAvg) * 0.05;
    this.adaptT++;
    if (this.adaptT < 45) return;
    if (this.frameAvg > 21 && this.scale > this.minScale) {
      this.scale = Math.max(this.minScale, this.scale - 0.15);
      this.adaptT = 0;
      this.applySize();
    } else if (this.frameAvg < 14.5 && this.scale < this.maxScale) {
      this.scale = Math.min(this.maxScale, this.scale + 0.1);
      this.adaptT = -60;
      this.applySize();
    }
  }
  private adaptT = 0;
  private vp = new THREE.Matrix4();

  private pass(mat: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null) {
    this.quad.material = mat;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.fsScene, this.fsCam);
  }

  render() {
    const r = this.renderer;
    r.info.reset();
    this.camera.updateMatrixWorld();
    shared.uCamPos.value.copy(this.camera.position);
    r.setRenderTarget(this.rt);
    r.setClearColor(shared.uFogColor.value, 1);
    r.render(this.scene, this.camera);

    // bloom
    this.mPre.uniforms.tColor.value = this.rt.textures[0];
    this.mPre.uniforms.uTexel.value.set(1 / this.width, 1 / this.height);
    this.pass(this.mPre, this.bloomRT[0]);
    for (let i = 1; i < this.bloomLevels; i++) {
      const src = this.bloomRT[i - 1];
      this.mDown.uniforms.tColor.value = src.texture;
      this.mDown.uniforms.uTexel.value.set(1 / src.width, 1 / src.height);
      this.pass(this.mDown, this.bloomRT[i]);
    }
    let prev = this.bloomRT[this.bloomLevels - 1];
    for (let i = this.bloomLevels - 2; i >= 0; i--) {
      this.mUp.uniforms.tColor.value = prev.texture;
      this.mUp.uniforms.tAdd.value = this.bloomRT[i].texture;
      this.mUp.uniforms.uTexel.value.set(1 / prev.width, 1 / prev.height);
      this.mUp.uniforms.uMix.value = 1.0;
      this.pass(this.mUp, this.bloomUp[i]);
      prev = this.bloomUp[i];
    }

    const u = this.comp.uniforms;
    u.tColor.value = this.rt.textures[0];
    u.tG.value = this.rt.textures[1];
    u.tDepth.value = this.rt.depthTexture;
    u.tBloom.value = prev.texture;
    u.uNearFar.value.set(this.camera.near, this.camera.far);
    this.vp.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
    u.uViewProj.value.copy(this.vp);
    u.uInvViewProj.value.copy(this.vp).invert();
    this.pass(this.comp, null);
  }
}
