// The ink material family. One shader, compiled in a handful of variants.
import * as THREE from 'three';
import { shared, GLSL_COMMON, GLSL_FRAG_OUT } from './shared';

export type InkKind = 'solid' | 'facade' | 'ground' | 'neon' | 'sign' | 'char';

const VERT = /* glsl */ `
${GLSL_COMMON}
in vec4 aColorId;
in vec4 aParams;
out vec3 vWorld;
out vec3 vNormal;
out vec3 vColor;
out vec2 vUv;
out float vId;
out vec4 vParams;
#ifdef USE_SKINNING
  uniform mat4 bindMatrix;
  uniform mat4 bindMatrixInverse;
  uniform highp sampler2D boneTexture;
  mat4 getBoneMatrix(const in float i) {
    int size = textureSize(boneTexture, 0).x;
    int j = int(i) * 4;
    int x = j % size;
    int y = j / size;
    vec4 v1 = texelFetch(boneTexture, ivec2(x, y), 0);
    vec4 v2 = texelFetch(boneTexture, ivec2(x + 1, y), 0);
    vec4 v3 = texelFetch(boneTexture, ivec2(x + 2, y), 0);
    vec4 v4 = texelFetch(boneTexture, ivec2(x + 3, y), 0);
    return mat4(v1, v2, v3, v4);
  }
#endif
#ifdef SWAY
  uniform float uSway;
#endif
void main() {
  vec3 p = position;
  vec3 nrm = normal;
  #ifdef USE_SKINNING
    mat4 bX = getBoneMatrix(skinIndex.x), bY = getBoneMatrix(skinIndex.y);
    mat4 bZ = getBoneMatrix(skinIndex.z), bW = getBoneMatrix(skinIndex.w);
    mat4 sm = skinWeight.x * bX + skinWeight.y * bY + skinWeight.z * bZ + skinWeight.w * bW;
    sm = bindMatrixInverse * sm * bindMatrix;
    p = (sm * vec4(p, 1.0)).xyz;
    nrm = mat3(sm) * nrm;
  #endif
  vec4 wp = vec4(p, 1.0);
  vec3 tint = vec3(1.0);
  float idAdd = 0.0;
  #ifdef USE_INSTANCING
    wp = instanceMatrix * wp;
    nrm = mat3(instanceMatrix) * nrm;
    idAdd = fract(float(gl_InstanceID) * 0.6180339);
  #endif
  #ifdef USE_INSTANCING_COLOR
    tint = instanceColor;
  #endif
  wp = modelMatrix * wp;
  #ifdef SWAY
    // cloth / lantern / banner sway: aParams.w is the sway weight
    float ph = uTime * 1.3 + wp.x * 0.21 + wp.z * 0.17;
    wp.x += sin(ph) * aParams.w * uSway;
    wp.z += cos(ph * 0.8 + 1.3) * aParams.w * uSway * 0.7;
  #endif
  vWorld = wp.xyz;
  vNormal = normalize(mat3(modelMatrix) * nrm);
  vColor = aColorId.rgb * tint;
  vUv = uv;
  vId = fract(aColorId.a + idAdd);
  vParams = aParams;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const FRAG = /* glsl */ `
${GLSL_COMMON}
${GLSL_FRAG_OUT}
in vec3 vWorld;
in vec3 vNormal;
in vec3 vColor;
in vec2 vUv;
in float vId;
in vec4 vParams;
#ifdef SIGN
  uniform sampler2D uAtlas;
#endif
#ifdef CHAR
  uniform vec3 uFlash; // hit flash
  uniform float uDissolve;
  uniform float uNear;
#endif

void main() {
  vec3 n = normalize(vNormal);
  bool backFace = !gl_FrontFacing;
  if (backFace) n = -n;
  vec3 albedo = vColor;
  vec3 emissive = vec3(0.0);
  vec3 spec = vec3(0.0);
  float flags = 0.0;
  vec3 V = normalize(vWorld - uCamPos);

  #if defined(SOLID) || defined(FACADE)
    vec2 q = abs(n.y) > 0.5 ? vWorld.xz : vec2(vWorld.x + vWorld.z, vWorld.y);
    float wash = fbm2(q * 0.35);
    albedo *= 0.8 + 0.42 * wash;
  #endif
  #ifdef SOLID
    if (vParams.z > 0.5) {
      // roof tiles: ruled ribs down the slope, courses across it
      float rx = vUv.x / 0.42;
      float rib = abs(fract(rx) - 0.5);
      float rfw = fwidth(rx);
      albedo *= mix(0.86, 0.6 + 0.4 * smoothstep(0.06, 0.2 + rfw, rib), 1.0 - smoothstep(0.3, 0.9, rfw));
      albedo *= 0.9 + 0.1 * step(0.2, fract(vUv.y / 0.55));
      if (backFace) albedo = vColor * 0.3; // dark timber underside of the eaves
    }
    emissive += vColor * vParams.x * mix(0.15, 1.0, uWorldFx.x); // lit paper (lanterns, screens)
  #endif

  #ifdef FACADE
    float seed = vParams.x;
    vec2 cs = vec2(2.4, 3.0);
    vec2 g = vUv / cs;
    vec2 ci = floor(g), cf = fract(g);
    float fw = max(fwidth(g.x), fwidth(g.y));
    float lod = 1.0 - smoothstep(0.2, 0.6, fw);
    float h1 = hash21(ci + seed);
    float h2 = hash21(ci * 1.7 + seed + 9.1);
    float h3 = hash21(ci * 3.1 + seed + 4.7);
    float colH = hash21(vec2(ci.x, seed));            // per window column
    float isWall = step(vParams.z, 0.5) * step(abs(n.y), 0.5);
    // every building has its own window proportions; some columns are enclosed balconies painted another wash
    float bstyle = hash11(seed * 1.37);
    vec2 lo = vec2(mix(0.14, 0.26, bstyle), 0.3), hi = vec2(mix(0.86, 0.74, bstyle), mix(0.8, 0.88, hash11(seed * 2.1)));
    float encl = step(0.78, colH) * isWall;
    albedo = mix(albedo, albedo * (0.7 + 0.6 * hash11(colH * 9.0 + seed)), encl * lod);
    lo.x = mix(lo.x, 0.08, encl); hi.x = mix(hi.x, 0.92, encl);
    vec2 e = smoothstep(lo - fw, lo + fw, cf) * smoothstep(hi + fw, hi - fw, cf);
    float win = e.x * e.y * step(0.1, h2) * isWall;
    float lit = step(1.0 - vParams.y, h1);
    vec3 wc = h2 > 0.82 ? vec3(0.4, 0.75, 1.0) : (h2 > 0.72 ? vec3(1.0, 0.3, 0.5) : (h2 > 0.66 ? vec3(0.3, 1.0, 0.7) : vec3(1.0, 0.62, 0.26)));
    // a few televisions flicker
    float tv = step(0.9, h1) * step(0.5, h3) * (0.6 + 0.4 * sin(uTime * (7.0 + h2 * 9.0) + h2 * 40.0));
    float blind = mix(1.0, smoothstep(0.86, 0.4 + 0.35 * h3, cf.y), step(0.35, h3));
    float mull = 1.0 - smoothstep(0.0, fw + 0.004, abs(cf.x - mix(0.5, 0.36, step(0.5, bstyle))) - 0.012);
    mull = max(mull, (1.0 - smoothstep(0.0, fw + 0.004, abs(cf.y - 0.66) - 0.01)) * step(0.5, h3));
    // cage bars: the Kowloon balcony cage, drawn in ink
    float cage = step(0.62, hash21(ci + seed * 3.0)) * isWall;
    vec2 cg = fract(cf * vec2(9.0, 7.0));
    float bars = (1.0 - smoothstep(0.08, 0.16 + fw * 9.0, min(cg.x, cg.y))) * cage * (1.0 - smoothstep(0.03, 0.12, fw));
    vec3 glass = vec3(0.03, 0.045, 0.07);
    albedo = mix(albedo, glass, win * lod);
    // most lit rooms are dim; a few blaze
    float glow = (0.12 + 0.5 * h3 + 1.6 * step(0.86, h3)) * blind * (1.0 - 0.75 * mull) * (1.0 - 0.6 * bars) * (1.0 + tv);
    emissive += wc * win * lit * glow * lod * (0.25 + 0.75 * uWorldFx.x);
    emissive += wc * lit * 0.11 * (1.0 - lod) * step(0.1, h2) * isWall * uWorldFx.x;
    albedo *= 1.0 - 0.55 * bars * win * (1.0 - lit) - 0.3 * bars * (1.0 - win) * e.y * step(lo.x - 0.06, cf.x) * step(cf.x, hi.x + 0.06);
    // air conditioner under some windows
    vec2 ac = (cf - vec2(0.62, 0.1)) / vec2(0.26, 0.15);
    float acBox = step(0.0, ac.x) * step(ac.x, 1.0) * step(0.0, ac.y) * step(ac.y, 1.0) * step(0.7, hash21(ci + seed * 5.0)) * isWall * lod;
    albedo = mix(albedo, vec3(0.5, 0.53, 0.56) * (0.6 + 0.4 * ac.y), acBox);
    albedo *= 1.0 - 0.5 * acBox * step(0.82, max(abs(ac.x - 0.5), abs(ac.y - 0.5)) * 2.0);
    // ruled floor line + sill shadow + drip stains under sills
    float ledge = 1.0 - smoothstep(0.035, 0.04 + fw, cf.y);
    albedo *= 1.0 - 0.42 * ledge * lod * isWall;
    float sill = smoothstep(0.3, 0.25, cf.y) * smoothstep(0.2, 0.24, cf.y) * e.x;
    albedo *= 1.0 - 0.38 * sill * lod * isWall;
    float drip = smoothstep(0.3, 0.0, cf.y) * e.x * (0.5 + 0.5 * vnoise(vec2(vUv.x * 9.0, seed))) * step(0.4, h2);
    albedo *= 1.0 - 0.22 * drip * lod * isWall;
    // grime runs down the wall
    albedo *= 0.78 + 0.34 * vnoise(vec2(vUv.x * 1.1 + seed, vUv.y * 0.07));
  #endif

  #ifdef GROUND
    vec2 gp = vWorld.xz;
    float gstyle = vParams.x;
    // style 0: long street flags in running bond; style 1: big plaza flagstones, every row its own width
    vec2 sg = gp / mix(vec2(1.9, 0.95), vec2(2.6, 1.3), step(0.5, gstyle));
    float rowH = hash11(floor(sg.y) + 3.0);
    sg.x = sg.x * mix(1.0, 0.75 + 0.5 * rowH, step(0.5, gstyle)) + floor(sg.y) * (0.37 + rowH);
    vec2 sf = fract(sg), si = floor(sg);
    float gfw = fwidth(sg.x) + fwidth(sg.y);
    float jd = min(min(sf.x, 1.0 - sf.x) * 2.0, min(sf.y, 1.0 - sf.y));
    float joint = (1.0 - smoothstep(0.006, 0.02 + gfw, jd)) * (1.0 - smoothstep(0.2, 0.7, gfw));
    float sv = hash21(si);
    albedo *= 0.78 + 0.36 * sv;
    albedo *= 0.8 + 0.4 * fbm2(gp * 0.22);
    albedo *= 1.0 - 0.45 * joint;
    // worn, chipped stone edges catch a little light
    albedo *= 1.0 + 0.1 * smoothstep(0.06, 0.02, jd) * (1.0 - joint) * step(gfw, 0.2);
    float pn = fbm2(gp * 0.09 + 3.0) + (sv - 0.5) * 0.06;
    float pud = smoothstep(0.52, 0.57, pn) * uWorldFx.y;
    // vParams.y = 1: still liquid (black water, coolant); vParams.z: it glows
    float water = step(0.5, vParams.y);
    pud = max(pud, water);
    float wet = max(clamp(uWorldFx.y * 0.3 + pud, 0.0, 1.0), water) * step(0.5, n.y);
    albedo *= mix(1.0, 0.36, wet);
    float flow = fbm2(gp * 0.22 + vec2(uTime * 0.05, uTime * 0.02));
    albedo = mix(albedo, vColor * (0.55 + 0.9 * flow), water);
    // rain ripples in the puddles
    vec2 rc = gp * 3.1;
    vec2 ri = floor(rc);
    float rph = fract(uTime * 0.9 + hash21(ri) * 7.0);
    float rr = length(fract(rc) - 0.5 - (hash22(ri) - 0.5) * 0.5);
    float ripple = smoothstep(0.035, 0.0, abs(rr - rph * 0.4)) * (1.0 - rph) * (1.0 - rph) * uWorldFx.z * pud * (1.0 - smoothstep(0.1, 0.6, gfw));
    vec3 R = reflect(V, vec3(0.0, 1.0, 0.0));
    vec2 rdir = R.xz / max(R.y, 0.12);
    vec3 refl = vec3(0.0);
    for (int i = 1; i <= 4; i++) {
      float t = float(i) * 2.2;
      refl += neonAt(vec3(vWorld.x + rdir.x * t, vWorld.y + 2.0, vWorld.z + rdir.y * t));
    }
    refl *= 0.25;
    float fres = pow(1.0 - max(dot(-V, vec3(0.0, 1.0, 0.0)), 0.0), 2.5);
    spec = refl * (0.2 + 1.9 * fres) * wet + vec3(0.5, 0.65, 0.9) * ripple * 0.22;
    spec += uSkyColor * fres * wet * 0.16;
    float glint = smoothstep(0.6, 0.78, fbm2(gp * vec2(0.8, 2.1) + vec2(uTime * 0.22, uTime * 0.07)));
    spec += (uSkyColor * 0.35 + refl * 1.5) * glint * water * (0.25 + fres);
    emissive += vColor * vParams.z * (0.7 + 0.6 * flow);
    flags = 0.5 * wet;
  #endif

  #ifdef NEON
    float fl = 1.0;
    float fs = vParams.y;
    if (fs > 0.5) {
      float t = uTime * (5.0 + fs * 3.0) + fs * 31.0;
      fl = 0.55 + 0.45 * step(0.2, fract(sin(floor(t) * 12.9898) * 43758.5453));
      fl *= 0.8 + 0.2 * sin(uTime * 60.0);
    }
    emissive = vColor * vParams.x * fl * mix(0.03, 1.0, uWorldFx.x);
    albedo = vColor * 0.08;
    flags = 1.0;
  #endif

  #ifdef SIGN
    vec3 tx = texture(uAtlas, vUv).rgb;
    float fl = 1.0;
    float fs = vParams.y;
    if (fs > 0.5) {
      float t = uTime * (4.0 + fs * 2.0) + fs * 17.0;
      fl = 0.35 + 0.65 * step(0.25, fract(sin(floor(t) * 78.233) * 43758.5453));
    }
    float pw = mix(0.02, 1.0, uWorldFx.x);
    vec3 c2 = mix(vColor.brg, vec3(1.0), 0.35);
    emissive = (vColor * tx.r + vec3(1.0) * smoothstep(0.7, 1.0, tx.r) * 0.5 + c2 * tx.g * 0.8 + vColor * tx.b * 0.6) * vParams.x * fl * pw;
    float gm = max(tx.r, max(tx.g, tx.b));
    albedo = vec3(0.02, 0.025, 0.04);
    flags = step(0.3, gm);
  #endif

  #ifdef CHAR
    flags = 0.75;
  #endif

  // ---- ink wash lighting
  float ndl = dot(n, uKeyDir);
  float w = smoothstep(-0.4, 0.8, ndl);
  float band = mix(w, floor(w * 3.0 + 0.5) / 3.0, 0.55);
  vec3 hemi = mix(uGroundColor, uSkyColor, n.y * 0.5 + 0.5);
  vec3 neon = neonAt(vWorld);
  vec3 light = hemi + uKeyColor * band + neon * (0.5 + 0.5 * (1.0 - n.y)) + pointLights(vWorld, n);
  light += uWorldFx.w * vec3(0.75, 0.85, 1.0) * (0.4 + 0.6 * max(n.y, 0.0));
  #ifdef CHAR
    // rim so characters read against the mist
    float rim = pow(1.0 - max(dot(-V, n), 0.0), 3.0);
    light += (neon * 1.5 + uSkyColor * 0.6) * rim;
    albedo = mix(albedo, vec3(1.0), clamp(uFlash.x, 0.0, 1.0));
    emissive += uFlash * 0.55;
    emissive += vColor * vParams.x; // glowing trims (visors, seals)
    // somebody standing between the lens and the Courier thins to a screen-door, then to nothing
    if (uNear > 0.0) {
      float cd = distance(vWorld, uCamPos);
      float th = fract(dot(floor(gl_FragCoord.xy), vec2(0.7548776662, 0.5698402910)));
      if (cd < uNear * (0.72 + 0.28 * th)) discard;
    }
    if (uDissolve > 0.0) {
      float dn = vnoise(vWorld.xy * 9.0 + vWorld.z * 7.0);
      if (dn < uDissolve) discard;
      emissive += vec3(1.0, 0.45, 0.2) * smoothstep(uDissolve + 0.12, uDissolve, dn) * 3.0;
    }
  #endif
  vec3 col = albedo * light + spec;
  float m = mistAmount(vWorld);
  col = mix(col, mistColor(vWorld), m);
  col += emissive * pow(1.0 - m, 0.55);
  gl_FragColor = vec4(col, m);
  gBuf = vec4(octEnc(n), vId, flags);
}
`;

export interface InkOpts {
  kind: InkKind;
  atlas?: THREE.Texture;
  sway?: number;
  doubleSide?: boolean;
}

const cache = new Map<string, THREE.ShaderMaterial>();

export function inkMaterial(opts: InkOpts): THREE.ShaderMaterial {
  const key = `${opts.kind}|${opts.atlas?.uuid ?? ''}|${opts.sway ?? 0}|${opts.doubleSide ? 1 : 0}`;
  if (opts.kind !== 'char') {
    const hit = cache.get(key);
    if (hit) return hit;
  }
  const defines: Record<string, string> = { [opts.kind.toUpperCase()]: '' };
  const uniforms: Record<string, THREE.IUniform> = { ...shared };
  if (opts.kind === 'sign') uniforms.uAtlas = { value: opts.atlas ?? null };
  if (opts.kind === 'char') {
    uniforms.uFlash = { value: new THREE.Vector3() };
    uniforms.uDissolve = { value: 0 };
    uniforms.uNear = { value: 0 };
  }
  if (opts.sway) {
    defines.SWAY = '';
    uniforms.uSway = { value: opts.sway };
  }
  const mat = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms,
    defines,
    side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
  });
  if (opts.kind !== 'char') cache.set(key, mat);
  return mat;
}

/** Simple additive / alpha material for FX. Writes nothing to the G-buffer. */
export function fxMaterial(frag: string, uniforms: Record<string, THREE.IUniform> = {}, _additive = true, vert?: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    uniforms: { ...shared, ...uniforms },
    vertexShader:
      vert ??
      /* glsl */ `
      ${GLSL_COMMON}
      out vec2 vUv; out vec3 vWorld;
      void main() {
        vUv = uv;
        vec4 wp = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          wp = instanceMatrix * wp;
        #endif
        wp = modelMatrix * wp;
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `${GLSL_COMMON}\n${GLSL_FRAG_OUT}\nin vec2 vUv; in vec3 vWorld;\n${frag}`,
    transparent: true,
    depthWrite: false,
    // premultiplied: rgb is added, alpha says how much of the scene behind is covered (0 = pure glow).
    // Keeps the mist alpha and the G-buffer intact under both draw buffers.
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    side: THREE.DoubleSide,
  });
}
