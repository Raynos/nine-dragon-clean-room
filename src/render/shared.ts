// Shared uniforms + GLSL chunks used by every material in the game.
// All opaque materials write two targets: HDR colour (alpha = mist amount) and a G-buffer
// (rg = octahedral world normal, b = object id, a = surface flag) that the ink pass turns into ruled lines.
import * as THREE from 'three';

export const LIGHT_GRID_RES = 96; // texels per level tile
export const LIGHT_GRID_TILES = 3; // 3x3 atlas, one tile per level

export const shared = {
  uTime: { value: 0 },
  uCamPos: { value: new THREE.Vector3() },
  uFogColor: { value: new THREE.Color(0x4a5d7a) },
  // x: distance density, y: low mist height, z: vertical density (other levels through wells), w: edge mist start
  uFogParams: { value: new THREE.Vector4(0.0075, 5.0, 0.012, 150) },
  uSkyColor: { value: new THREE.Color(0x6f86a8) },
  uGroundColor: { value: new THREE.Color(0x232a3a) },
  uKeyDir: { value: new THREE.Vector3(0.35, 0.8, 0.45).normalize() },
  uKeyColor: { value: new THREE.Color(0x8fa6c8) },
  uLightGrid: { value: null as THREE.Texture | null },
  // x: neon power (blackout -> 0), y: wetness 0..1, z: rain 0..1, w: lightning flash
  uWorldFx: { value: new THREE.Vector4(1, 0.85, 0.6, 0) },
  // dynamic point lights (xyz, radius) + colour
  uPLPos: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] },
  uPLCol: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] },
};

export const GLSL_COMMON = /* glsl */ `
precision highp float;
uniform float uTime;
uniform vec3 uCamPos;
uniform vec3 uFogColor;
uniform vec4 uFogParams;
uniform vec3 uSkyColor;
uniform vec3 uGroundColor;
uniform vec3 uKeyDir;
uniform vec3 uKeyColor;
uniform sampler2D uLightGrid;
uniform vec4 uWorldFx;
uniform vec4 uPLPos[4];
uniform vec3 uPLCol[4];

float hash11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash21(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec2 hash22(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1, 0)), u.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), u.x), u.y);
}
float fbm2(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }

vec2 octEnc(vec3 n) {
  n /= (abs(n.x) + abs(n.y) + abs(n.z));
  vec2 o = n.y >= 0.0 ? n.xz : (1.0 - abs(n.zx)) * vec2(n.x >= 0.0 ? 1.0 : -1.0, n.z >= 0.0 ? 1.0 : -1.0);
  return o * 0.5 + 0.5;
}

// Neon light accumulated per level in a 3x3 atlas. Returns HDR-ish colour.
vec3 neonAt(vec3 wp) {
  float lv = clamp(floor((wp.y - 2.0) / 54.0), 0.0, 8.0);
  vec2 tile = vec2(mod(lv, 3.0), floor(lv / 3.0));
  vec2 uv = clamp(wp.xz / 500.0 + 0.5, 0.004, 0.996);
  vec3 c = texture(uLightGrid, (tile + uv) / 3.0).rgb;
  float h = wp.y - (6.0 + lv * 54.0);
  float att = 1.0 / (1.0 + h * h * 0.0018);
  return c * c * 5.0 * att * uWorldFx.x;
}

vec3 pointLights(vec3 wp, vec3 n) {
  vec3 s = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    vec3 d = uPLPos[i].xyz - wp;
    float r = uPLPos[i].w;
    float dist = length(d);
    float a = clamp(1.0 - dist / max(r, 0.001), 0.0, 1.0);
    s += uPLCol[i] * a * a * (0.35 + 0.65 * max(dot(n, d / max(dist, 0.001)), 0.0));
  }
  return s;
}

// Mist: distance + low ground mist + vertical (other levels seen through the wells) + cube-edge mist.
float mistAmount(vec3 wp) {
  vec3 d = wp - uCamPos;
  float dist = length(d);
  float f = 1.0 - exp(-dist * uFogParams.x);
  float lv = clamp(floor((wp.y - 2.0) / 54.0), 0.0, 8.0);
  float h = wp.y - (6.0 + lv * 54.0);
  // silk mist: drifting, patchy, lying low on the street
  float drift = vnoise(wp.xz * 0.03 + vec2(uTime * 0.025, uTime * 0.011) + wp.y * 0.04);
  f *= 0.8 + 0.4 * drift;
  float low = exp(-max(h, 0.0) / uFogParams.y) * (1.0 - exp(-dist * 0.022)) * (0.25 + 0.7 * drift);
  float vert = 1.0 - exp(-abs(d.y) * uFogParams.z * smoothstep(20.0, 60.0, abs(d.y)));
  float edge = smoothstep(uFogParams.w, 250.0, max(abs(wp.x), abs(wp.z))) * (1.0 - exp(-dist * 0.03));
  return clamp(max(max(f, low), max(vert, edge * 0.92)), 0.0, 1.0);
}
vec3 mistColor(vec3 wp) {
  vec3 mid = mix(uCamPos, wp, 0.7);
  return uFogColor + neonAt(vec3(mid.x, wp.y, mid.z)) * 0.42;
}
`;

export const GLSL_FRAG_OUT = /* glsl */ `
layout(location = 0) out highp vec4 pc_fragColor;
#define gl_FragColor pc_fragColor
layout(location = 1) out vec4 gBuf;
`;
