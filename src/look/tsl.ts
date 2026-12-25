// TSL through one loose door. three's node types are strict about vector widths in
// ways the builder itself is not (a vec3 times a float, a swizzle on a mix), so the
// look kit reads the functions untyped and proves its shaders by running them on
// both backends.
import * as TSL from 'three/tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
const t = TSL as unknown as Record<string, any>;
export const {
  Fn, abs, atan, attribute, cameraPosition, cameraViewMatrix, clamp, dFdx, dFdy, dot, exp,
  float, floor, fract, fwidth, hash, instanceIndex, length, luminance, max, min,
  log2, materialReference, mix, mod, modelWorldMatrixInverse, mrt, normalGeometry, normalView, normalViewGeometry, normalWorldGeometry, normalize, output, packNormalToRGB,
  pass, positionGeometry, positionView, positionWorld, positionWorldDirection, pow, reflector, renderOutput, sample, screenCoordinate,
  screenUV, sin, smoothstep, sqrt, step, texture, texture3D, transformNormalToView, uniform, unpackRGBToNormal,
  uv, vec2, vec3, vec4, velocity,
} = t;
