// Sky screens: the underside of each slab is a city-sized display showing that level's sky.
// The image is projected by view direction, so the moon and horizon sit at infinity like a real sky.
import * as THREE from 'three';
import { shared, GLSL_COMMON, GLSL_FRAG_OUT } from './shared';
import type { Theme } from '../world/theme';

const VERT = /* glsl */ `
${GLSL_COMMON}
out vec3 vWorld;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const FRAG = /* glsl */ `
${GLSL_COMMON}
${GLSL_FRAG_OUT}
in vec3 vWorld;
uniform vec3 uTop;
uniform vec3 uHorizon;
uniform vec3 uGlow;
uniform float uStyle;
uniform float uDome; // 1 = real sky dome (crown), 0 = ceiling screen

void main() {
  vec3 V = normalize(vWorld - uCamPos);
  float el = clamp(V.y, 0.0, 1.0);
  vec2 dirUV = V.xz / max(V.y, 0.08);
  // gradient: zenith overhead, horizon far away
  float hz = pow(1.0 - el, 2.2);
  vec3 col = mix(uTop, uHorizon, hz);
  // a band of warm light low on the horizon (blue hour afterglow)
  col += uGlow * pow(1.0 - el, 7.0) * 0.55;

  float st = uStyle;
  float t = uTime;
  // ink-wash clouds drifting at infinity
  vec2 cuv = dirUV * 0.55 + vec2(t * 0.006, t * 0.003);
  float cl = fbm2(cuv * 1.3) * 0.6 + fbm2(cuv * 3.1 + 5.0) * 0.4;
  float cloud = smoothstep(0.42, 0.74, cl);
  float cloudEdge = smoothstep(0.42, 0.5, cl) - smoothstep(0.5, 0.74, cl);
  vec3 cloudCol = mix(uHorizon * 0.55, uGlow * 0.6, hz * 0.6);
  float cloudAmt = 0.75;
  if (st > 1.5 && st < 4.5) cloudAmt = 0.25;
  col = mix(col, cloudCol, cloud * cloudAmt * (0.35 + 0.65 * (1.0 - hz)));
  col += uGlow * cloudEdge * 0.12;

  // moon (styles 0,1,5,7) at a fixed direction
  if (st < 1.5 || (st > 4.5 && st < 5.5) || (st > 6.5 && st < 7.5)) {
    vec3 md = normalize(vec3(-0.32, 0.62, -0.72));
    float mdot = dot(V, md);
    float disc = smoothstep(0.9965, 0.9972, mdot);
    float halo = pow(max(mdot, 0.0), 90.0) * 0.5 + pow(max(mdot, 0.0), 14.0) * 0.12;
    vec3 mc = st > 4.5 && st < 5.5 ? vec3(1.6, 1.1, 0.75) : vec3(1.25, 1.3, 1.45);
    float mare = 0.82 + 0.18 * vnoise(V.xz * 60.0);
    col += mc * (disc * mare * (1.0 - cloud * 0.7) + halo);
  }
  // stars
  if (st > 0.5 && st < 1.5 || st > 6.5 && st < 7.5) {
    vec2 su = dirUV * 26.0;
    float sh = hash21(floor(su));
    float star = step(0.985, sh) * smoothstep(0.35, 0.0, length(fract(su) - 0.5)) * (0.6 + 0.4 * sin(t * 2.0 + sh * 90.0));
    col += vec3(0.9, 0.95, 1.2) * star * (1.0 - cloud) * 1.4;
    // aurora ribbons
    float au = sin(dirUV.x * 1.4 + fbm2(dirUV * 0.7 + t * 0.02) * 5.0);
    col += uGlow * smoothstep(0.75, 1.0, au) * 0.25 * (1.0 - hz);
  }

  // the screen itself: panel seams every 12.5 m and some tired panels
  vec2 pg = vWorld.xz / 12.5;
  vec2 pi = floor(pg), pf = fract(pg);
  float pfw = max(fwidth(pg.x), fwidth(pg.y));
  float seam = 1.0 - smoothstep(0.0, 0.012 + pfw, min(min(pf.x, 1.0 - pf.x), min(pf.y, 1.0 - pf.y)));
  seam *= 1.0 - smoothstep(0.05, 0.5, pfw);
  float ph = hash21(pi);
  float dead = 0.0;
  float deadP = 0.015;
  if (st > 1.5 && st < 2.5) deadP = 0.55;       // ghost alleys: mostly dead
  if (st > 2.5 && st < 4.5) deadP = 0.9;        // foundry / sump: the screens are long gone
  dead = step(1.0 - deadP, ph);
  float flick = step(0.97, hash21(pi + floor(t * 9.0))) * step(0.9, hash21(pi * 3.3));
  if (uDome < 0.5) {
    col *= 1.0 - seam * 0.35;
    vec3 deadCol = uTop * 0.25 + uGlow * 0.05 * step(0.6, hash21(pi * 7.7)) * (0.5 + 0.5 * sin(t * 3.0 + ph * 50.0));
    col = mix(col, deadCol, dead);
    col = mix(col, col * 1.8 + 0.1, flick * (1.0 - dead));
    // scanline shimmer when you look closely
    col *= 0.97 + 0.03 * sin(vWorld.x * 9.0);
  }
  // furnace glow veins (style 3) and dripping light (style 4)
  if (st > 2.5 && st < 3.5) {
    float vein = smoothstep(0.47, 0.5, fbm2(vWorld.xz * 0.05)) - smoothstep(0.5, 0.53, fbm2(vWorld.xz * 0.05));
    col += vec3(1.6, 0.45, 0.08) * vein * (0.6 + 0.4 * sin(t * 1.5 + vWorld.x * 0.1));
  }
  // rail city: advertising ticker bands sweep across the sky (style 6)
  if (st > 5.5 && st < 6.5) {
    float band = smoothstep(0.96, 1.0, sin(vWorld.z * 0.05 + t * 0.25));
    col += uGlow * band * 0.35 * step(0.5, fract(vWorld.x * 0.11 - t * 0.6));
  }
  col *= mix(0.25, 1.0, uWorldFx.x * 0.75 + 0.25);
  col += uWorldFx.w * vec3(0.8, 0.9, 1.0) * 0.8;

  float m = mistAmount(vWorld) * 0.55;
  col = mix(col, mistColor(vWorld), m);
  gl_FragColor = vec4(col, 1.0);
  gBuf = vec4(octEnc(vec3(0.0, -1.0, 0.0)), 0.5, 1.0);
}`;

const cache = new Map<number, THREE.ShaderMaterial>();

export function skyScreenMaterial(theme: Theme, dome = false): THREE.ShaderMaterial {
  const key = theme.skyStyle + (dome ? 100 : 0);
  let m = cache.get(key);
  if (m) return m;
  m = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: {
      ...shared,
      uTop: { value: new THREE.Color(theme.skyTop) },
      uHorizon: { value: new THREE.Color(theme.skyHorizon) },
      uGlow: { value: new THREE.Color(theme.skyGlow) },
      uStyle: { value: theme.skyStyle },
      uDome: { value: dome ? 1 : 0 },
    },
    side: THREE.DoubleSide,
  });
  cache.set(key, m);
  return m;
}
