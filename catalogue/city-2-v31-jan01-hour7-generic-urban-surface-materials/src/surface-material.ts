/** Pure linear-colour material treatment for authored paving, roofs and structural faces.
 * It deliberately knows nothing about mesh topology, world identities, renderers or placement.
 * All inputs describe a generic caller-owned surface; no asset files or texture reads are required.
 */
export type RGB = readonly [number, number, number];
export type UV = readonly [number, number];
export type SurfaceInput = {
  /** Stable shared surface coordinate. A connected area should use one continuous coordinate system. */
  uv: UV;
  /** Distance to a genuine existing edge, in the same normalized material units as footprint. */
  edgeDistance: number;
  /** Up-facing normal component, [-1,1]; sides are styled as a separate material family. */
  normalY: number;
  /** Approximate pixel footprint in the same normalized units as uv/edgeDistance. */
  footprint: number;
  /** Stable artist-assigned unsigned 32-bit variation seed. */
  seed: number;
};
export type SurfacePalette = {
  field: RGB;
  edge: RGB;
  upright: RGB;
  weatherLow: RGB;
  weatherHigh: RGB;
};
export type SurfaceStyle = {
  palette: SurfacePalette;
  edgeWidth: number;
  edgeFeather: number;
  slopeStart: number;
  slopeEnd: number;
  weatherFrequency: number;
  weatherStrength: number;
  grainFrequency: number;
  grainStrength: number;
};
export type SurfaceTreatment = {
  /** RGB only. Geometry, alpha, normals, roughness and emission are caller-owned and not modified. */
  colour: RGB;
  gain: RGB;
  edgeWeight: number;
  horizontalWeight: number;
  weatherVisibility: number;
  grainVisibility: number;
};
const UNIT: RGB = Object.freeze([1, 1, 1] as RGB);
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));
const clamp01 = (x: number): number => clamp(x, 0, 1);
const smooth = (lo: number, hi: number, value: number): number => {
  if (hi <= lo) return value >= hi ? 1 : 0;
  const t = clamp01((value - lo) / (hi - lo)); return t * t * (3 - 2 * t);
};
const lerpRGB = (a: RGB, b: RGB, t: number): RGB => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const product = (a: RGB, b: RGB): RGB => [a[0] * b[0], a[1] * b[1], a[2] * b[2]];
const scale = (a: RGB, s: number): RGB => [a[0] * s, a[1] * s, a[2] * s];
const isUnit = (a: RGB): boolean => a[0] === 1 && a[1] === 1 && a[2] === 1;
const requireFinite = (name: string, v: number, lo: number, hi: number): void => {
  if (!Number.isFinite(v) || v < lo || v > hi) throw new RangeError(`${name} must lie in [${lo}, ${hi}]`);
};
const checkRGB = (name: string, values: RGB, ceiling: number): void => {
  if (!values || values.length !== 3) throw new RangeError(`${name} must be an RGB triplet`);
  values.forEach((v, i) => requireFinite(`${name}[${i}]`, v, 0, ceiling));
};
/** Coordinate-keyed, deterministic unsigned integer hash. No random state. */
function latticeHash(x: number, y: number, seed: number): number {
  let h = (seed ^ Math.imul(x, 0x9e3779b1) ^ Math.imul(y, 0x85ebca77)) >>> 0;
  h ^= h >>> 16; h = Math.imul(h, 0x7feb352d) >>> 0;
  h ^= h >>> 15; h = Math.imul(h, 0x846ca68b) >>> 0;
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}
/** Continuous cubic interpolation of a deterministic value field, including negative coordinates. */
function noiseUnchecked(uv: UV, frequency: number, seed: number): number {
  const p = uv[0] * frequency, q = uv[1] * frequency;
  const ix = Math.floor(p), iy = Math.floor(q), fx = p - ix, fy = q - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return lerp(lerp(latticeHash(ix, iy, seed), latticeHash(ix + 1, iy, seed), sx),
    lerp(latticeHash(ix, iy + 1, seed), latticeHash(ix + 1, iy + 1, seed), sx), sy);
}
/** Public checked noise evaluator; material sampling already validates its parameters once. */
export function coherentNoise(uv: UV, frequency: number, seed: number): number {
  requireFinite('uv.x', uv[0], -1_000_000, 1_000_000);
  requireFinite('uv.y', uv[1], -1_000_000, 1_000_000);
  requireFinite('frequency', frequency, 0.001, 256);
  requireFinite('seed', seed, 0, 0xffff_ffff);
  if (!Number.isInteger(seed)) throw new RangeError('seed must be an unsigned integer');
  return noiseUnchecked(uv, frequency, seed);
}
function detailVisibility(footprint: number, frequency: number): number {
  // Fade subpixel noise rather than letting short patterns shimmer as the footprint increases.
  return 1 - smooth(0.2, 1.2, footprint * frequency);
}
export const NEUTRAL_STYLE: Readonly<SurfaceStyle> = Object.freeze({
  palette: Object.freeze({ field: UNIT, edge: UNIT, upright: UNIT, weatherLow: UNIT, weatherHigh: UNIT }),
  edgeWidth: 0, edgeFeather: 0.015, slopeStart: 0.2, slopeEnd: 0.8,
  weatherFrequency: 3.4, weatherStrength: 0, grainFrequency: 46, grainStrength: 0,
});
/** Optional generic artist examples, relative gains in linear RGB rather than absolute painted colours. */
export const MATERIAL_STYLES: Readonly<Record<string, Readonly<SurfaceStyle>>> = Object.freeze({
  limestone: Object.freeze({
    palette: Object.freeze({ field: [0.96, 0.86, 0.71] as RGB, edge: [0.55, 0.61, 0.65] as RGB,
      upright: [0.74, 0.71, 0.64] as RGB, weatherLow: [0.77, 0.83, 0.87] as RGB,
      weatherHigh: [1.08, 1.02, 0.92] as RGB }),
    edgeWidth: 0.055, edgeFeather: 0.014, slopeStart: 0.18, slopeEnd: 0.77,
    weatherFrequency: 3.8, weatherStrength: 0.45, grainFrequency: 37, grainStrength: 0.1,
  }),
  slate: Object.freeze({
    palette: Object.freeze({ field: [0.67, 0.74, 0.81] as RGB, edge: [0.44, 0.5, 0.58] as RGB,
      upright: [0.61, 0.65, 0.7] as RGB, weatherLow: [0.64, 0.72, 0.79] as RGB,
      weatherHigh: [1.12, 1.08, 1.02] as RGB }),
    edgeWidth: 0.043, edgeFeather: 0.017, slopeStart: 0.15, slopeEnd: 0.65,
    weatherFrequency: 2.6, weatherStrength: 0.35, grainFrequency: 41, grainStrength: 0.12,
  }),
  brick: Object.freeze({
    palette: Object.freeze({ field: [1.02, 0.7, 0.53] as RGB, edge: [0.72, 0.73, 0.73] as RGB,
      upright: [0.92, 0.66, 0.54] as RGB, weatherLow: [0.7, 0.76, 0.8] as RGB,
      weatherHigh: [1.08, 0.97, 0.87] as RGB }),
    edgeWidth: 0.064, edgeFeather: 0.013, slopeStart: 0.23, slopeEnd: 0.85,
    weatherFrequency: 4.2, weatherStrength: 0.4, grainFrequency: 48, grainStrength: 0.08,
  }),
});
/** Validate author parameters once at material creation. Runtime sampling also validates inputs by default. */
export function validateStyle(style: SurfaceStyle): void {
  for (const k of ['field', 'edge', 'upright', 'weatherLow', 'weatherHigh'] as const) checkRGB(`palette.${k}`, style.palette[k], 4);
  requireFinite('edgeWidth', style.edgeWidth, 0, 1);
  requireFinite('edgeFeather', style.edgeFeather, 0, 1);
  requireFinite('slopeStart', style.slopeStart, 0, 1);
  requireFinite('slopeEnd', style.slopeEnd, 0, 1);
  if (style.slopeEnd <= style.slopeStart) throw new RangeError('slopeEnd must exceed slopeStart');
  requireFinite('weatherFrequency', style.weatherFrequency, 0.001, 256);
  requireFinite('grainFrequency', style.grainFrequency, 0.001, 256);
  requireFinite('weatherStrength', style.weatherStrength, 0, 1);
  requireFinite('grainStrength', style.grainStrength, 0, 1);
}
/** Create a checked, deterministic evaluator. Base RGB is assumed linear and retained without clipping.
 * `amount=0` is an explicit exact identity, not a recomputed approximate blend. A completely neutral
 * style is also exact identity at every amount. The edge is a material tint, never a generated object.
 */
export function createSurfaceTreatment(style: SurfaceStyle): (base: RGB, input: SurfaceInput, amount?: number) => SurfaceTreatment {
  validateStyle(style);
  // Snapshot values so artist UI edits cannot mutate an evaluator while a frame is being sampled.
  const copyRGB = (x: RGB): RGB => [x[0], x[1], x[2]];
  const palette = Object.fromEntries(Object.entries(style.palette).map(([k, v]) => [k, copyRGB(v)])) as SurfacePalette;
  const s = { ...style, palette };
  const neutral = Object.values(palette).every(isUnit) && s.grainStrength === 0;
  return (base, input, amount = 1) => {
    // A deliberately generous finite linear colour domain keeps even extreme valid gains finite.
    checkRGB('base', base, 1e12);
    requireFinite('uv.x', input.uv[0], -1_000_000, 1_000_000);
    requireFinite('uv.y', input.uv[1], -1_000_000, 1_000_000);
    requireFinite('edgeDistance', input.edgeDistance, 0, 1_000_000);
    requireFinite('normalY', input.normalY, -1, 1);
    requireFinite('footprint', input.footprint, 0, 1_000_000);
    requireFinite('seed', input.seed, 0, 0xffff_ffff);
    if (!Number.isInteger(input.seed)) throw new RangeError('seed must be an unsigned integer');
    requireFinite('amount', amount, 0, 1);
    const feather = Math.max(s.edgeFeather, input.footprint * 0.5, 1e-9);
    const edgeWeight = s.edgeWidth === 0 ? 0 : 1 - smooth(s.edgeWidth - feather, s.edgeWidth + feather, input.edgeDistance);
    const horizontalWeight = smooth(s.slopeStart, s.slopeEnd, clamp01(input.normalY));
    const weatherVisibility = detailVisibility(input.footprint, s.weatherFrequency);
    const grainVisibility = detailVisibility(input.footprint, s.grainFrequency);
    const diagnostics = { edgeWeight, horizontalWeight, weatherVisibility, grainVisibility };
    if (amount === 0 || neutral) return { colour: copyRGB(base), gain: UNIT, ...diagnostics };
    const horizontal = lerpRGB(palette.field, palette.edge, edgeWeight);
    const material = lerpRGB(palette.upright, horizontal, horizontalWeight);
    const broad = noiseUnchecked(input.uv, s.weatherFrequency, input.seed);
    const detail = noiseUnchecked(input.uv, s.grainFrequency, (input.seed ^ 0x43b0d7e5) >>> 0);
    const weather = lerpRGB(UNIT, lerpRGB(palette.weatherLow, palette.weatherHigh, broad), s.weatherStrength * weatherVisibility);
    const grain = 1 + (detail * 2 - 1) * s.grainStrength * grainVisibility;
    const requested = scale(product(material, weather), grain);
    const gain = lerpRGB(UNIT, requested, amount);
    return { colour: product(base, gain), gain, ...diagnostics };
  };
}
