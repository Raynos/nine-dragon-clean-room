// Where a great screen stands before its wall, and which film it shows. ./bake.ts lays them out with this.
const RAD = Math.PI / 180, dm = (v: number): number => Math.round(v * 10);
/** m that a great screen stands off its wall at most */ const ARM = 1.7;
/** A screen before all that the house has drawn on its wall there, sills and awnings and bays, on arms as long as that takes. null: it would stand too far out */
export function clears(row: readonly number[], /** what the city draws on its walls: middle, size, yaw in degrees */ drawn: readonly (readonly number[])[]): number[] | null {
  const [x, y, z, yaw, wide, high, film] = row as [number, number, number, number, number, number, number], X = x / 10, Y = y / 10, Z = z / 10, c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD), w = wide / 20 + .16, h = high / 20 + .16; let out = 0;
  for (const [rx, ry, rz, sx, sy, sz, ry2] of drawn as readonly [number, number, number, number, number, number, number][]) {
    const dx = rx - X, dy = ry - Y, dz = rz - Z; if (Math.abs(dy) > h + sy / 2 || Math.abs(dx) + Math.abs(dz) > 60) continue;
    const t = (ry2 - yaw) * RAD, a = c * dx - s * dz, d = s * dx + c * dz, ea = (Math.abs(Math.cos(t)) * sx + Math.abs(Math.sin(t)) * sz) / 2, ed = (Math.abs(Math.sin(t)) * sx + Math.abs(Math.cos(t)) * sz) / 2; if (Math.abs(a) < w + ea && d - ed < 1.6 && d + ed > -.25) out = Math.max(out, d + ed + .3);
  }
  const more = Math.ceil(out * 10) / 10; return .55 + more > ARM ? null : [dm(X + s * more), y, dm(Z + c * more), yaw, wide, high, film, Math.round((.55 + more) * 10)];
}
/** the film that is farthest off on another screen; the first `set` keep theirs */
export function mixes(screens: number[][], set = 0): void { screens.forEach((r, i) => { if (i < set) return; const far = [0, 1, 2, 3].map((f) => Math.min(1e6, ...screens.slice(0, i).filter((o) => o[6] === f).map((o) => Math.hypot(o[0]! - r[0]!, o[1]! - r[1]!, o[2]! - r[2]!)))), most = Math.max(...far), all = [0, 1, 2, 3].filter((f) => far[f] === most); r[6] = all.includes(r[6]!) ? r[6]! : all[0]!; }); }
