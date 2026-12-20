// A contact shadow along the apron of a wall or the foot of a post survives
// even when it is outside the reflection pass, the shadow map or the camera.
// Each level has its own contact field. Upper walks cast no second contact
// on the road underneath.
import * as T from 'three/webgpu';
import type { PlaceInput } from './place';

export interface Footprints {
  map: T.DataTexture;
  origin: T.Vector2;
  scale: T.Vector2;
  pages?: ReadonlyMap<number, { origin: T.Vector2; scale: T.Vector2 }>;
}

export function footprints(builds: readonly PlaceInput[], y: number): Footprints | undefined {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const b of builds) for (const f of b.parts) {
    if (f.shade !== 'floor' || f.rot || f.ghost || f.hx < 1.5 || f.hz < 1.5 || Math.abs(f.y + f.hy - y) > 0.06) continue;
    x0 = Math.min(x0, f.x - f.hx - 1); z0 = Math.min(z0, f.z - f.hz - 1);
    x1 = Math.max(x1, f.x + f.hx + 1); z1 = Math.max(z1, f.z + f.hz + 1);
  }
  if (x0 >= x1 || z0 >= z1) return;
  const rate = Math.min(12, 1792 / Math.max(x1 - x0, z1 - z0));
  const w = Math.ceil((x1 - x0) * rate), h = Math.ceil((z1 - z0) * rate);
  const data = new Uint8Array(w * h);
  for (const b of builds) for (const f of b.parts) {
    if (f.shade === 'floor' || f.shade === 'folk' || f.ghost || f.rot || f.y - f.hy > y + 0.32 || f.y + f.hy < y + 0.16) continue;
    const span = Math.max(f.hx, f.hz), rise = f.y + f.hy - y, lift = Math.max(0, f.y - f.hy - y);
    const reach = Math.min(1.45, 0.22 + rise * 0.16, 0.23 + span * 1.18);
    const mix = Math.max(0.2, Math.min(1, 0.43 + span * 0.82, 0.51 + rise * 0.43)) * (1 - lift * 1.66);
    const u0 = Math.max(0, Math.floor((f.x - f.hx - reach - x0) * rate));
    const v0 = Math.max(0, Math.floor((f.z - f.hz - reach - z0) * rate));
    const u1 = Math.min(w, Math.ceil((f.x + f.hx + reach - x0) * rate));
    const v1 = Math.min(h, Math.ceil((f.z + f.hz + reach - z0) * rate));
    for (let j = v0; j < v1; j++) {
      const dz = Math.abs(z0 + (j + 0.5) / rate - f.z);
      for (let i = u0; i < u1; i++) {
        const dx = Math.abs(x0 + (i + 0.5) / rate - f.x);
        const d = f.drum ? Math.max(0, Math.sqrt(dx * dx + dz * dz) - f.hx) :
          Math.sqrt(Math.max(0, dx - f.hx) ** 2 + Math.max(0, dz - f.hz) ** 2);
        if (d >= reach) continue;
        const a = 1 - d / reach, b = Math.max(0, 1 - d / 0.29);
        const shade = mix * (0.58 * a ** 3 + 0.42 * b ** 2);
        const k = j * w + i;
        data[k] = Math.max(data[k], Math.round(shade * 255));
      }
    }
  }
  return { map: contactMap(data, w, h), origin: new T.Vector2(x0, z0), scale: new T.Vector2(rate / w, rate / h) };
}

function contactMap(data: Uint8Array, w: number, h: number): T.DataTexture {
  const map = new T.DataTexture(data, w, h, T.RedFormat, T.UnsignedByteType);
  map.name = 'Paving contact';
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

/** Keep the contact field for each level in a single texture. A metre of spare
 * ground around each page protects the edge when sampled with linear filtering. */
export function pavingContacts(builds: readonly PlaceInput[], home: number, levels: readonly number[]): Footprints | undefined {
  const base = footprints(builds, home);
  if (!base || !levels.length) return base;
  const fields = new Map([[home, base]]);
  let width = base.map.image.width, height = base.map.image.height;
  for (const y of levels) {
    if (fields.has(y)) continue;
    const page = footprints(builds, y);
    if (!page || height + page.map.image.height > 4096) continue;
    width = Math.max(width, page.map.image.width);
    height += page.map.image.height;
    fields.set(y, page);
  }
  if (fields.size === 1) return base;
  const pages = new Map<number, { origin: T.Vector2; scale: T.Vector2 }>();
  const data = new Uint8Array(width * height);
  let offset = 0;
  for (const [y, field] of fields) {
    const { width: w, height: h, data: src } = field.map.image;
    if (!src) throw Error('Paving level has no contact pixels');
    const origin = field.origin.clone(), scale = field.scale.clone();
    origin.y -= offset / (scale.y * h);
    scale.x *= w / width;
    scale.y *= h / height;
    pages.set(y, { origin, scale });
    for (let row = 0; row < h; row++) data.set(src.subarray(row * w, (row + 1) * w), (row + offset) * width);
    offset += h;
  }
  const { origin, scale } = pages.get(home)!;
  return { map: contactMap(data, width, height), pages, origin: origin.clone(), scale: scale.clone() };
}
