// A contact shadow along the apron of a wall or the foot of a post survives
// even when it is outside the reflection pass, the shadow map or the camera.
// This covers only the common wet paving plane. Upper walks cast no second
// contact on the road underneath.
import * as T from 'three/webgpu';
import type { PlaceInput } from './place';

export interface Footprints {
  map: T.DataTexture;
  origin: T.Vector2;
  scale: T.Vector2;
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
  const map = new T.DataTexture(data, w, h, T.RedFormat, T.UnsignedByteType);
  map.name = 'Paving contact';
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return { map, origin: new T.Vector2(x0, z0), scale: new T.Vector2(rate / w, rate / h) };
}
