// How much of the present city can be walked into? Reads the real plan and the real solid mass. Writes nothing in the repo.
import { LEGS, ROOMS, WAYS } from './repo/docs/v2/stack-plan.data.mjs';
import { FLOORS } from './repo/src/ground/atlas';
import { BACKROOMS, ROOM_SHELL } from './repo/src/places/stack/backrooms';
import { WORKROOMS } from './repo/src/ground/shop-fronts';
import { citySkin, Skin } from './repo/src/cityscape/faces';
import { stackMass } from './repo/src/ground/stack-shell';

const area = (a: number[]) => (a[1] - a[0]) * (a[3] - a[2]);
export async function run() {
  const rooms = (ROOMS as any[]).filter((r) => r.place !== 'roofs');
  const open = rooms.filter((r) => r.sky || r.roof), covered = rooms.filter((r) => !r.sky && !r.roof);
  const skin = citySkin(), m = Skin.pitch; let filled = 0, all = 0;
  const [ox, oy, oz] = Skin.origin, n = Math.round(Skin.side / m);
  for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) { all++; if (skin.inside(ox + (x + .5) * m, oy + (y + .5) * m, oz + (z + .5) * m)) filled++; }
  const vol = filled * m ** 3;
  const back = BACKROOMS.reduce((s, r) => s + 2 * r.width * r.depth, 0);
  const sum = (l: any[]) => Math.round(l.reduce((s, r) => s + area(r.at), 0));
  const floorsArea = FLOORS.reduce((s, f) => s + area(f.floor as unknown as number[]), 0);
  // rooms within 24 m of any walked floor: the band a player is ever beside
  const near = new Set<number>(); let nearFilled = 0;
  for (const f of FLOORS) {
    const [x0, x1, z0, z1] = f.floor, y0 = Math.min(...f.y), y1 = Math.max(...f.y) + 7, pad = 25;
    const g = (v: number, o: number) => Math.max(0, Math.min(n - 1, Math.floor((v - o) / m)));
    for (let y = g(y0, oy); y <= g(y1, oy); y++) for (let z = g(z0 - pad, oz); z <= g(z1 + pad, oz); z++) for (let x = g(x0 - pad, ox); x <= g(x1 + pad, ox); x++) near.add((y * n + z) * n + x);
  }
  for (const c of near) { const x = c % n, z = Math.floor(c / n) % n, y = Math.floor(c / n / n); if (skin.inside(ox + (x + .5) * m, oy + (y + .5) * m, oz + (z + .5) * m)) nearFilled++; }
  return {
    plan: { legs: LEGS.length, ways: WAYS.length, rooms: rooms.length, covered: covered.length, coveredArea: sum(covered), open: open.length, openArea: sum(open), coveredNames: covered.map((r) => `${r.name} ${r.at[1] - r.at[0]}x${r.at[3] - r.at[2]}x${r.h}`).join('; ') },
    walked: { floorRects: FLOORS.length, areaWithOverlap: Math.round(floorsArea) },
    backrooms: { n: BACKROOMS.length, area: +back.toFixed(1), volume: Math.round(back * ROOM_SHELL.ceiling) },
    shopLeases: Object.values(WORKROOMS as any).flat().length, workroomsType: Array.isArray(WORKROOMS) ? WORKROOMS.length : Object.keys(WORKROOMS as any).length,
    mass: { cellPitch: m, side: Skin.side, cells: all, filled, share: +(filled / all).toFixed(3), volumeM3: vol, storeyAreaM2: Math.round(vol / 3.5), boxes: stackMass().length },
    besideStreets: { filledCells: nearFilled, storeyAreaM2: Math.round(nearFilled * m ** 3 / 3.5), flatsOf20m2: Math.round(nearFilled * m ** 3 / 3.5 * .7 / 20) },
    backroomShareOfBand: +(back / (nearFilled * m ** 3 / 3.5) * 100).toFixed(3) + '%', backroomShareOfAll: +(back / (vol / 3.5) * 100).toFixed(5) + '%',
  };
}
