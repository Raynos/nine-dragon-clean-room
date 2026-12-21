// The reservation mesh packs solid five-metre cells into cuboids. Only the
// boundary between solid and air belongs on screen. Sweep adjacent slices,
// then merge the surviving coplanar patches before doing any material work.
import { BACKROOMS, local } from '../places/stack/backrooms';
import { SLICE } from '../../../docs/v2/stack-plan.slice.mjs';
import { SQUARE_Y } from '../ground/atlas';

export type Triple = readonly [number, number, number];
export interface Face {
  at: Triple;
  n: Triple;
  u: Triple;
  v: Triple;
  w: number;
  h: number;
}
const size = 100, pitch = 5;
const step = [1, size, size * size];
const base = [-190, 0, -295];
const index = (x: number, y: number, z: number) => x + size * (y + size * z);

// Height of the last occupied storey above the crossing. The west side
// steps down to the train, the east side rises to the foot of the Spire.
// The planted roofs are real top faces of the same blocks as the streets.
const terraces = [
  // x limits, z limits, roof
  [ 60,  90, -80, -45, 325], [ 45,  60, -70, -45, 320],
  [ 55,  85, -55, -30, 310], [ 40,  65, -45, -25, 310],
  [ 30,  50, -30, -10, 310], [ 20,  50, -20,   5, 305],
  [ 10,  40, -10,  15, 300], [  0,  20,   0,  20, 315],
  [ 25,  45, -55, -30, 315], [ 10,  30, -45, -20, 325],
  [  5,  30, -25,   5, 310], [-15,  10, -10,  25, 315],
  [-30,  -5,  10,  30, 325], [-50, -15,  15,  40, 345],
  [ 15,  55,   0,  25, 330], [  0,  35,  15,  40, 345],
  [ 35,  55,  15,  30, 360], [ 45,  75, -35,  10, 320],
  [ 75,  90, -50, -20, 320], [ 70,  90, -25,   5, 345],
  [ 90, 105, -55, -25, 350], [ 90, 115, -90, -55, 365],
  [ 55,  95, -95, -80, 350], [ 40,  65, -90, -60, 370],
  [ 10,  50, -70, -40, 350], [-10,  20, -55, -20, 360],
  [-35,   5, -30,   0, 390], [-20,   5, -15,  10, 330],
  [-35, -15,   0,  15, 350], [-65, -35,  10,  30, 375],
  // Wind comes up between these blocks. Keep a low, broken skyline
  // beyond the rail and a much taller silhouette on the Spire side.
  [-65, -10,  20,  60, 340], [-90, -40,  40,  80, 350],
  [-115,-65,  60, 105, 355], [-150,-95,  75, 125, 365],
  [-190,-135, 95, 160, 380], [-55, -35,   5,  20, 355],
];
export function along(f: Face, a: number, b: number, d = 0): Triple {
  const { at, u, v, n } = f;
  return [
    at[0] + a * u[0] + b * v[0] + d * n[0],
    at[1] + a * u[1] + b * v[1] + d * n[1],
    at[2] + a * u[2] + b * v[2] + d * n[2],
  ];
}

export class Skin {
  static readonly pitch = pitch;
  static readonly origin: readonly number[] = base;
  static readonly side = size * pitch;
  private solid = new Uint8Array(size ** 3);

  constructor() {
    for (const { min, max } of SLICE.mass) {
      const l = (min[0] - base[0]) / pitch, r = (max[0] - base[0]) / pitch;
      for (let z = (min[2] - base[2]) / pitch; z < (max[2] - base[2]) / pitch; z++)
        for (let y = (min[1] + SQUARE_Y) / pitch; y < (max[1] + SQUARE_Y) / pitch; y++)
          this.solid.fill(1, index(l, y, z), index(r, y, z));
    }
    // The hand-built rooms extend through the old wall. Reserve headroom
    // and a reveal beyond them for projecting windows and condenser fans.
    for (const r of BACKROOMS) {
      const a=local(r,-r.width-.86,-.68,-.02), b=local(r,r.width+.86,r.depth+.96,3.91);
      const cell=(v:number,i:number)=>Math.floor((v-base[i])/pitch);
      for(let k=cell(Math.min(a.z,b.z),2);k<=cell(Math.max(a.z,b.z),2);k++)
        for(let i=cell(Math.min(a.x,b.x),0);i<=cell(Math.max(a.x,b.x),0);i++)
          for(let j=cell(a.y,1);j<=cell(b.y,1);j++)this.solid[index(i,j,k)]=0;
    }
    for (const [west, east, north, south, roof] of terraces) {
      const l = (west - base[0]) / pitch, r = (east - base[0]) / pitch;
      for (let k = (north - base[2]) / pitch; k < (south - base[2]) / pitch; k++)
        for (let j = roof / pitch; j < size; j++) this.solid.fill(0, index(l, j, k), index(r, j, k));
    }
    // The two street towers carry the service lines over Pigeon Roofs.
    // Keep the gap between the existing returns open to the upper crossing.
    for (let x = -95; x < -70; x += pitch) for (let z = -35; z < -20; z += pitch)
      for (let y = 285; y < 500; y += pitch)
        this.solid[index((x - base[0]) / pitch, y / pitch, (z - base[2]) / pitch)] = 0;
    // The clock face and glazed canopy rise above Clock Yard's ceiling
    // reservation. Open the roof over that part of the yard.
    for (let x = 15; x < 35; x += pitch) for (let z = -40; z < -20; z += pitch) {
      for (let y = 10; y < 25; y += pitch)
        this.solid[index((x - base[0]) / pitch, (y + SQUARE_Y) / pitch, (z - base[2]) / pitch)] = 0;
    }
    // The updraft runs beside the scaffold, clear of its alternating
    // landings. From Siu's roof a stepped light well frames the moving
    // train between the crossing and Through-Tower Station.
    for (let y = 10; y < 95; y += pitch) {
      const t = Math.min(1, Math.max(0, (81.6 - y - pitch / 2) / 68.6));
      for (let x = -10; x < 85; x += pitch) for (let z = -60; z < 20; z += pitch) {
        const draft = x >= 60 && x < 70 && z >= -55 && z < -50;
        // Follow the bend, including the westbound car's departure at
        // x = -6. The line used by the shutter starts above the parapet.
        const view = x + pitch > 65 - 78 * t && x < 79 - 7 * t
          && Math.abs(z + pitch / 2 + 54.57 - 59.57 * t) < 14 + 4 * t;
        if (draft || view) this.solid[index((x - base[0]) / pitch, (y + SQUARE_Y) / pitch, (z - base[2]) / pitch)] = 0;
      }
    }
    // The released end of the Kite stair looks back diagonally towards
    // the two bright light wells over Covered Road. Step the upper blocks
    // out of that sightline without removing any playable floor or rail.
    for (let i = 0; i < size; i++) {
      const x = base[0] + pitch * (i + 0.5), t = (55 - x) / 127;
      if (t <= 0 || t > 1) continue;
      const z = -51.8 + 22 * t, w = 6 + 13 * t;
      for (let k = Math.floor((z - w - base[2]) / pitch); k <= Math.floor((z + w - base[2]) / pitch); k++) {
        const low = Math.floor((SQUARE_Y + 7 + 15 * t) / pitch);
        const high = Math.ceil((SQUARE_Y + 23 + 86 * t) / pitch);
        for (let j = low; j < high; j++) this.solid[index(i, j, k)] = 0;
      }
    }

    // The light wells cut straight through three residential blocks. Give
    // the west one a full-depth return, move the upper east wing back to
    // the noodle-house roofline and seat the market pair on the same podium.
    // These are all above the highest playable walk. Leave the street,
    // rail and flight reservations below them untouched.
    const fill = (x: number, X: number, z: number, Z: number, y: number, Y: number, solid = 1) => {
      const left = (x - base[0]) / pitch, right = (X - base[0]) / pitch;
      for (let k = (z - base[2]) / pitch; k < (Z - base[2]) / pitch; k++)
        for (let j = y / pitch; j < Y / pitch; j++)
          this.solid.fill(solid, index(left, j, k), index(right, j, k));
    };
    fill(-60, -45, -50, -40, 350, 425);
    fill(-60, -50, -40, -35, 365, 440);
    fill(-35, -15, -45, -35, 370, 435, 0);
    fill(-35, -20, -60, -50, 325, 410);
    fill(-35, -25, -60, -50, 410, 435);
    fill(-35, -25, -50, -45, 345, 395);
    fill(-110, -90, 50, 60, 340, 380);
    fill(-110, -95, 50, 60, 380, 440);
    fill(-110, -100, 50, 60, 440, 460);
    // Keep the hill under Dyer's Walk. These continuous cores fit behind
    // Clock Yard, outside the east roof run and at the back of the platform.
    // The returns above them stop short of Siu's sightline down to the bend.
    fill(20,35,-50,-40,210,315);
    fill(20,25,-50,-40,315,325);
    fill(15,20,-50,-40,265,325);
    fill(15,35,-40,-35,275,315);
    fill(15,25,-40,-35,315,325);
    fill(15,25,-35,-30,280,325);
    fill(70,80,-20,-10,205,320);
    fill(70,80,-25,-20,275,320);
    fill(70,80,-30,-25,290,320);
    fill(65,70,-30,-5,295,320);
    fill(60,65,-20,5,300,320);
    fill(55,60,-20,5,305,320);
    fill(50,55,-20,5,310,320);

    // The train enters the station below the tank house. The block steps
    // across the track from the back wall, keeping both platforms open.
    fill(20,30,20,25,185,300);
    fill(20,30,15,20,270,300);
    fill(20,35,10,15,275,300);
    fill(20,40,5,10,280,300);
    fill(25,45,0,5,285,300);
    fill(40,45,5,10,285,305);
    fill(40,50,-5,0,290,305);
    this.seat();
  }

  // Work from the bottom up, after every subtraction. A cell can bear on
  // the storey below or project one bay from a wall bearing at that level.
  // It cannot hang from above, lean on a corner or extend another projection.
  private seat(): void {
    const a = this.solid;
    const bearing = (i: number) => a[i] && a[i - size];
    const row = size * size;
    for (let y = 1; y < size; y++) for (let z = 0; z < size; z++) {
      let i = index(0, y, z);
      for (let x = 0; x < size; x++, i++) {
        if (!a[i] || a[i - size]) continue;
        if (x && bearing(i - 1) || x + 1 < size && bearing(i + 1)
          || z && bearing(i - row) || z + 1 < size && bearing(i + row)) continue;
        a[i] = 0;
      }
    }
  }

  // A third-person lens can slip behind a facade during a long fall or
  // umbrella turn, even when the hero stays entirely out in the light well.
  inside(x: number, y: number, z: number): boolean {
    const i = Math.floor((x - base[0]) / pitch), j = Math.floor(y / pitch), k = Math.floor((z - base[2]) / pitch);
    return i >= 0 && i < size && j >= 0 && j < size && k >= 0 && k < size && !!this.solid[index(i, j, k)];
  }

  // Estimate direct light and sky bounce at the corners of a patch. Sample
  // the air just outside the wall. Low yards stay blue under their bridges.
  daylight(x: number, y: number, z: number, n: Triple): number {
    const a = (x - base[0]) / pitch, b = y / pitch, c = (z - base[2]) / pitch;
    const incidence = Math.max(0, -0.47 * n[0] + 0.866 * n[1] + 0.171 * n[2]);
    let sky = 1, sun = incidence;
    const i = Math.floor(a), k = Math.floor(c);
    for (let j = Math.floor(b) + 1; j < size; j++) {
      if (sky === 1 && i >= 0 && i < size && k >= 0 && k < size && this.solid[index(i, j, k)])
        sky = Math.min(0.82, (j - b) * 0.065);
      if (sun > 0) {
        const h = j + 0.5 - b, p = Math.floor(a - h * 0.543), q = Math.floor(c + h * 0.197);
        if (p >= 0 && p < size && q >= 0 && q < size && this.solid[index(p, j, q)]) sun = 0;
      }
      if (sky < 1 && sun === 0) break;
    }
    return (0.16 + sky * 0.87 + sun * 2.9) * (n[1] < 0 ? 0.42 : n[1] > 0 ? 1.15 : 0.88);
  }

  each(emit: (f: Face) => void): void {
    const mask = new Int8Array(size * size);
    for (let d = 0; d < 3; d++) {
      const u = d === 0 ? 2 : 0, v = d === 1 ? 2 : 1;
      for (let k = 0; k <= size; k++) {
        let t = 0;
        for (let b = 0; b < size; b++) {
          let j = b * step[v] + k * step[d];
          for (let a = 0; a < size; a++, j += step[u])
            mask[t++] = (k > 0 ? this.solid[j - step[d]] : 0) - (k < size ? this.solid[j] : 0);
        }
        for (let b = 0; b < size; b++) for (let a = 0; a < size;) {
          const start = a + b * size, side = mask[start];
          if (!side) { a++; continue; }
          let w = 1, h = 1;
          while (a + w < size && mask[start + w] === side) w++;
          grow: while (b + h < size) {
            for (let i = 0; i < w; i++) if (mask[start + i + h * size] !== side) break grow;
            h++;
          }
          for (let i = 0; i < h; i++) mask.fill(0, start + i * size, start + i * size + w);
          // U points right when looking at the wall. V points up. The same
          // winding holds on decks, with north at the top of the painting.
          const at: [number, number, number] = [0, 0, 0];
          const du = d === 0 ? -side : d === 1 ? 1 : side, dv = d === 1 ? -side : 1;
          at[d] = base[d] + k * pitch;
          at[u] = base[u] + (a + (du < 0 ? w : 0)) * pitch;
          at[v] = base[v] + (b + (dv < 0 ? h : 0)) * pitch;
          const n: [number, number, number] = [0, 0, 0];
          const U: [number, number, number] = [0, 0, 0], V: [number, number, number] = [0, 0, 0];
          n[d] = side; U[u] = du; V[v] = dv;
          emit({ at, n, u: U, v: V, w: w * pitch, h: h * pitch });
          a += w;
        }
      }
    }
  }
}

// Rail bearings, the camera shell and the renderer must all see the same
// openings. The survey is immutable once the last light well is cut.
let built: Skin | undefined;
export const citySkin = (): Skin => built ??= new Skin();
