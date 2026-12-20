// Exposed runs come from the surveyed plan with every portal cut out. Leave
// rail boarding faces open. A continuous handrail can have several different
// landing zones underneath it, so build it once and keep the individual hooks.
import { Build, type P3, type Shade, type Span } from '../places/build';
import { SKY_BRIDGES } from '../look/street-plan';
import { EDGES, GRATES, SQUARE_Y, height, legs, type Edge, type Floor, type District } from './atlas';
import { BACKROOMS } from '../places/stack/backrooms';
import { inspectionRadio } from '../places/stack/receivers';
import { crossingPiers } from '../places/stack/trestle';
import { PLATFORMS } from './stack-rail';

const outward = { west: [-1, 0], east: [1, 0], north: [0, -1], south: [0, 1] } as const;
const offset = (p: P3, dx: number, dy: number, dz: number): P3 => [p[0] + dx, p[1] + dy, p[2] + dz];
const length = (a: P3, b: P3) => Math.hypot(b[0] - a[0], b[2] - a[2]);

function perimeter(): Edge[] {
  const runs: Edge[] = [];
  for (const edge of EDGES) {
    const [dx, dz] = outward[edge.side];
    // S1 has real shop rooms and stair wells. The aperture at its west end
    // is closed by the street kit.
    if (edge.floor === 'S1') continue;
    if (PLATFORMS.some((p) => p.floor.id === edge.floor && dx === -p.sideX && dz === -p.sideZ)) continue;
    const last = runs.at(-1);
    if (last && last.floor === edge.floor && last.side === edge.side && last.open === edge.open &&
        last.to.every((v, i) => Math.abs(v - edge.from[i]) < .002) &&
        last.from[1] === last.to[1] && edge.from[1] === edge.to[1]) {
      last.to = edge.to;
      last.landing ??= edge.landing;
    } else runs.push({ ...edge });
  }
  return runs;
}
export const RUNS = perimeter();

export function paving(b: Build, f: Floor, x: Span, z: Span, y: number, shade: Shade) {
  const holes = GRATES.filter((g) => g.floor === f.id).map(({ at: [x, , z], size: [w, d] }) =>
    [[x - w / 2, x + w / 2], [z - d / 2, z + d / 2]] as const);
  b.plate(shade, x, y, z, .4, holes);
  for (const [[a, c], [j, k]] of holes) {
    b.box('metal', [a, c], [y - .18, y], [j, k], { ghost: true });
    // Threads of sunlight can reach the walkway below.
    for (let x = a; x < c; x += .16) b.box('metal', [x, x + .039], [y - .082, y], [j, k], { soft: true });
    for (let z = j; z < k; z += .42) b.box('dark', [a, c], [y - .09, y - .012], [z, z + .04], { soft: true });
    for (let x = a; x < c; x += 1.5) b.box('trim', [x, x + .097], [y - .26, y], [j, k], { soft: true });
    for (const z of [j, k]) {
      b.box('metal', [a, c], [y - .21, y + .009], [z - .07, z + .07], { soft: true });
      for (let x = a; x < c - .18; x += .45) b.box('ochre', [x, x + .18], [y + .009, y + .013], [z - .053, z + .053], { soft: true });
    }
  }
}

export function enclose(b: Build, district: District) {
  inspectionRadio(b,district);
  if (district === 'station') crossingPiers(b);
  // The east arm of Pigeon Roofs looks back across the railing. Without
  // a lens stop the camera is under the bridge, behind a heating pipe.
  if (district === 'square') for (const { x, y, z, length } of SKY_BRIDGES) {
    b.box('slab', [x-1.57,x+1.57], [SQUARE_Y+y-.34,SQUARE_Y+y+3.3], [z,z+length],
      { soft:true, ghost:true, veil:true });
  }
  for (const [i, edge] of RUNS.entries()) {
    const f = legs(edge.floor)[0];
    if (f.district !== district) continue;
    const { from, to, side } = edge, [dx, dz] = outward[side], n = length(from, to);
    if (n < .03) continue;
    // The gallery is open to the noodle room over the ground-floor doors.
    const cap = f.id === 'S-hall' && side === 'south' || f.id === 'S2' && side === 'north' ? 4.53 :
      f.id === 'S2' && side === 'east' ? 5.6 : Math.min(f.h - .08, 6);
    // The temple fills this reveal. Keep the backstop behind the altar instead
    // of drawing a perimeter wall between the player and the red columns.
    if (f.id === 'S2' && side === 'east') continue;
    // T16 continues down two metres of steps to the fighting roof.
    if (f.id === 't16' && side === 'east') continue;
    // Enclose the shortcut in its own wire cage, including the sides
    // above T3. A rail lip here could otherwise bypass a locked entrance.
    if (f.id === 't23') continue;
    if (!edge.open) {
      const a = offset(from, dx * .083, 0, dz * .083), c = offset(to, dx * .083, 0, dz * .083);
      const shade = district === 'ward' ? 'mint' : district === 'vein' ? 'dark' : district === 'station' ? 'metal' : 'wall';
      const room=BACKROOMS.find(r=>r.floor===f.id&&r.side===side&&r.x>=from[0]&&r.x<=to[0]&&r.z>=from[2]&&r.z<=to[2]);
      if(room) {
        const mid=dx?room.z:room.x,reach=room.door,low=a[1]-.3,high=a[1]+cap;
        const segment=(left:number,right:number,y:number)=>{
          if(dx)b.box(shade,[a[0]-.105,a[0]+.105],[y,high],[left,right]);
          else b.box(shade,[left,right],[y,high],[a[2]-.105,a[2]+.105]);
        };
        segment(dx?a[2]:a[0],mid-reach,low);
        segment(mid+reach,dx?c[2]:c[0],low);
        segment(mid-reach,mid+reach,a[1]+2.63);
        continue;
      }
      if (f.id === 'a5' && side === 'west' && a[2] < -7.9 && c[2] > -4) {
        // Open the warm-row chimney onto the trunk bridge.
        const x: Span = [a[0] - .105, c[0] + .105], y: Span = [a[1] - .3, a[1] + cap];
        b.box(shade, x, y, [a[2], -7.9]);
        b.box(shade, x, y, [-4, c[2]]);
        continue;
      }
      // Mei's chalk trail leaves the platform over Temple Court. Keep the
      // housing beside the track and the rail to its north, but leave room
      // for a running jump with an umbrella in the centre of the end wall.
      if (f.id === 's13' && side === 'east') {
        b.box('wall', [a[0] - .105, a[0] + .105], [a[1] - .3, a[1] + cap], [-16.65, c[2]]);
        b.beam('trim', [a[0] - .11, a[1], -16.65], [a[0] - .11, a[1] + cap, -16.65], .134, .132, { soft: true });
        continue;
      }
      if ((f.id === 'W-records' || f.id === 'W-archive') && side === 'east' && a[2] <= -67.7 && c[2] >= -64.7) {
        // The lift opens west at both landings. The shaft carries
        // its own landing gates, including the moving door colliders.
        const x: Span = [a[0] - .105, a[0] + .105], y: Span = [a[1] - .3, a[1] + cap];
        b.box(shade, x, y, [a[2], -67.7]);
        b.box(shade, x, y, [-64.7, c[2]]);
        b.box(shade, x, [a[1] + 3.31, a[1] + cap], [-67.7, -64.7]);
        continue;
      }
      if (from[1] === to[1]) {
        b.box(shade, [a[0] - Math.abs(dx) * .105, c[0] + Math.abs(dx) * .105], [a[1] - .3, a[1] + cap],
          [a[2] - Math.abs(dz) * .105, c[2] + Math.abs(dz) * .105]);
        if (n > 1.5) {
          b.beam('trim', offset(a, -dx * .14, .16, -dz * .14), offset(c, -dx * .14, .16, -dz * .14), .16, .3, { soft: true });
          b.beam('slab', offset(a, 0, cap - .1, 0), offset(c, 0, cap - .1, 0), .38, .22, { soft: true });
        }
      } else {
        // Do not rotate a tall wall down a steep pitch through the portal.
        const m = Math.ceil(n / 2);
        for (let j = 0; j < m; j++) {
          const u = j / m, v = (j + 1) / m;
          const span = (k: number, h: number): Span => [a[k] + (c[k] - a[k]) * u - h, a[k] + (c[k] - a[k]) * v + h];
          const [low, high] = span(1, 0);
          b.box(shade, span(0, Math.abs(dx) * .105), [Math.min(low, high) - .3, Math.max(low, high) + cap], span(2, Math.abs(dz) * .105));
        }
      }
      continue;
    }
    const shade = district === 'square' ? 'red' : district === 'market' ? 'wood' : 'metal';
    const a = offset(from, -dx * .07, 0, -dz * .07), c = offset(to, -dx * .07, 0, -dz * .07);
    // The top of the shed stair and Train Street share an open landing.
    // End both rails at the same place, keeping the full guard downhill.
    if (((f.id === 'T1' && side === 'east') || (f.id === 't9' && side === 'west')) && c[2] === 14) {
      const z = 12.284, y = a[1] + (c[1] - a[1]) * (z - a[2]) / (c[2] - a[2]);
      b.rail(a, [a[0], y, z], { shade, high: .97 });
      continue;
    }
    // The Works plume clears the east gallery. On the red main a
    // second opening lets the player drop onto the return stair shelf.
    if (f.id === 'v3' && side === 'west' && a[2] < 41.2 && c[2] >= 45.2) {
      b.rail(a, [a[0], a[1], 41.2], { shade, high: .97 });
      b.rail([a[0], a[1], 45.2], c, { shade, high: .97 });
      continue;
    }
    if (f.id === 'V4' && side === 'south' && a[0] <= 20.4 && c[0] >= 23.6) {
      b.rail(a, [20.4, a[1], a[2]], { shade, high: .97 });
      b.rail([23.6, a[1], a[2]], c, { shade, high: .97 });
      continue;
    }
    // The alternate pressure surge turns east for the service deck.
    if (f.id === 'V4' && side === 'south' && a[0] <= 31.75 && c[0] >= 35.05) {
      b.rail(a, [31.75, a[1], a[2]], { shade, high: .97 });
      b.rail([35.05, a[1], a[2]], c, { shade, high: .97 });
      continue;
    }
    if (f.id === 'd8' && side === 'west') {
      b.rail(a, [a[0], a[1], 57.4], { shade, high: .97 });
      b.rail([a[0], a[1], 60.6], c, { shade, high: .97 });
      continue;
    }
    // The emergency lift's upper gallery joins the upper court landing.
    if (f.id === 'w21' && side === 'north') {
      b.rail(a, [46.265, a[1], a[2]], { shade, high: .97 });
      b.rail([48.787, a[1], a[2]], c, { shade, high: .97 });
      continue;
    }
    if (f.id === 'S-c' && side === 'north') {
      // Leave the drop ladder and the laundry car their own openings. The
      // car has a moving handhold and a separate fixed landing target.
      for (const [l, r] of [[-86, -84.15], [-81.85, -80.95], [-77.65, -72]]) {
        const x0 = Math.max(l, a[0]), x1 = Math.min(r, c[0]);
        if (x1 > x0) b.rail([x0, a[1], a[2]], [x1, c[1], c[2]], { shade, high: .97, gap: 2.55 });
      }
      continue;
    }
    if (f.id === 'v2' && side === 'south') {
      // A backward dodge can land on this guard from the stairs. The
      // slot to the wall is narrower than a shoulder. Close it all the
      // way up with one continuous, walkable cable trunk and a steel lid.
      const tray = (t: number, h: number, z = .26): P3 =>
        [a[0]+(c[0]-a[0])*t, a[1]+(c[1]-a[1])*t+h, a[2]+z];
      b.beam('metal', tray(0,.485), tray(1,.485), .62, .97);
      b.beam('trim', tray(.004,.966), tray(.996,.966), .625, .065, { soft: true });
      b.beam('dark', tray(.003,.78,-.05), tray(.997,.78,-.05), .042, .128, { soft: true });
      for (let i=0;i<10;i++) {
        const t=(i+.5)/10;
        b.beam('trim', tray(t,.042,-.053), tray(t,.956,-.053), .067, .088, { soft: true });
        b.beam('ochre', tray(t-.004,.973), tray(t+.004,.973), .63, .086, { soft: true });
      }
      continue;
    }
    if (f.id === 'P1' && side === 'south') {
      // The train photograph is taken through this lower guard. Keep
      // edge protection under the lens and the approach from the hook.
      const left: P3 = [70.44, a[1], a[2]], right: P3 = [73.56, a[1], a[2]];
      b.rail(a, left, { shade, high: .97, gap: 2.55 });
      b.rail(left, right, { shade, high: .71, gap: 3.2 });
      b.rail(right, c, { shade, high: .97, gap: 2.55 });
    } else b.rail(a, c, { shade, high: .97, gap: 2.55 });
    if (n < 3.5 || a[1] !== c[1] || !(edge.landing || f.roof)) continue;
    const count = Math.max(1, Math.floor(n / 11));
    for (let k = 0; k < count; k++) {
      const t = (k + .5) / count;
      const x = a[0] + (c[0] - a[0]) * t, z = a[2] + (c[2] - a[2]) * t;
      const land: P3 = [x - dx * 1.7, a[1], z - dz * 1.7];
      if (!legs(edge.floor).some((s) =>
        land[0] > s.floor[0] + .5 && land[0] < s.floor[1] - .5 && land[2] > s.floor[2] + .5 &&
        land[2] < s.floor[3] - .5 && Math.abs(height(s, land[0], land[2]) - a[1]) < .1)) continue;
      b.hook('lip-' + i + '-' + k, [x + dx * .23, a[1] + 1.18, z + dz * .23], land);
      b.box('gold', [x - .12, x + .12], [a[1] + .94, a[1] + 1.08], [z - .12, z + .12], { soft: true });
    }
  }
}
