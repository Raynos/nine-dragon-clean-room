// Structure seen from the floor below. The walking surface owns the
// outline, slope and penetrations. Give it an underside of its own so the
// player never sees the street tiles, lane markings or back of the steps.
import { FLOORS, pavingHoles, type Floor } from '../ground/atlas';
import { BANKS, CHANNEL_BED, CHANNEL_CORES, PORTALS, type Core } from '../ground/channel';
import { Geo, NZ, PY, S } from '../look/geo';
import { platePanels } from '../places/build';

const STONE = 0x9e988c, BEAM = 0x666365, FRAME = 0x425055, BLACK = 0x212d31;
const BOTH = [-1, 1];

function deck(g: Geo, f: Floor, phone: boolean) {
  // The high kite scaffold has its own open lattice and shutter sightline.
  if (f.id === 'P1' || /^[pq][1-8]$/.test(f.id)) return;
  const [x0, x1, z0, z1] = f.floor, [a, b] = f.y;
  if (a === b) {
    for (const [[l, r], [n, s]] of platePanels([x0, x1], [z0, z1], pavingHoles(f))) {
      const w = r - l, d = s - n, x = (l + r) / 2, z = (n + s) / 2;
      g.hex(STONE).box(w - .012, .247, d - .012, x, a - .46, z, PY);
      // The joists cross the short span. Only give exposed decks a deep lip.
      if (Math.min(w, d) < 1.4 || (f.place !== 'bridges' && !f.roof && f.place !== 'vein')) continue;
      const u = Math.max(w, d), v = Math.min(w, d);
      g.at(x, a, z, w >= d ? 0 : Math.PI / 2);
      for (const side of BOTH) {
        g.hex(BEAM).box(u, .38, .29, 0, -.723, side * (v / 2 - .19), PY);
      }
      const count = Math.ceil(u / (phone ? 5 : 3.7));
      for (let i = 0; i < count; i++) {
        const p = u * ((i + .5) / count - .5);
        g.hex(FRAME).box(.205, .263, v - .39, p, -.67, 0, PY);
      }
      g.pop();
    }
    return;
  }
  const east = f.axis === 'x', run = east ? x1 - x0 : z1 - z0;
  const width = east ? z1 - z0 : x1 - x0, pitch = Math.atan2(b - a, run);
  const length = Math.hypot(b - a, run);
  // Rotate the soffit around the tread line. The offset is normal to
  // the slope, including on descending stairs. Bury the ends in the caps.
  g.at((x0 + x1) / 2, (a + b) / 2, (z0 + z1) / 2, east ? Math.PI / 2 : 0, -pitch);
  g.hex(STONE).box(width - .013, .417, length + .03, 0, -.42, 0, PY);
  for (const side of BOTH) {
    const x = side * (width * .5 - .13);
    g.hex(FRAME).box(.242, .395, length, x, -.674, 0, PY);
    if (!phone) g.hex(BEAM).box(.318, .07, length, x, -.886, 0, PY);
  }
  g.pop();
}

// The ground floor has a recessed rolling shutter and a fluorescent
// fitting. Above, the boiler vents alternate with frosted laundry windows.
function bay(g: Geo, w: number, h: number, tint: number, door: boolean, lit: boolean, phone: boolean) {
  const half = Math.min(w / 2 - .27, door ? 1.47 : 1.86);
  const low = door ? .05 : .81, high = Math.min(h - .53, door ? 2.49 : 2.78);
  g.hex(BLACK).rectZ(-half, low, half, high, .015);
  g.hex(tint).box(w, .23, .105, 0, h - .2, .04, NZ);
  if (lit) {
    g.surf(S.emissive).hex(tint === 0x41877c ? 0xa1d5cd : 0xd4995e);
    for (const d of BOTH) g.rectZ(d * half * .46 - half * .413, low + .12, d * half * .46 + half * .413, high - .12, .026);
    g.surf(S.concrete).hex(BLACK).box(half * 2, .089, .064, 0, high - .52, .054, NZ);
  } else {
    const n = phone ? 4 : door ? 12 : 8;
    for (let i = 0; i < n; i++) {
      const rise = (high - low) / n;
      g.hex(door ? 0x70807d : FRAME).rectZ(-half + .04, low + i * rise, half - .04, low + (i + .8) * rise, .027);
    }
  }
  for (const d of BOTH) g.hex(FRAME).box(.095, high - low, .126, d * half, (low + high) * .5, .054, NZ);
  g.hex(BEAM).box(half * 2 + .23, .144, .22, 0, high + .06, .095, NZ);
  if (door) {
    g.hex(tint).box(half * 2 + .35, .095, .48, 0, high + .38, .21, NZ);
    g.surf(S.emissive).color(2.5, 1.79, .91).box(1.43, .065, .147, 0, high + .283, .27, PY);
    g.surf(S.concrete);
  }
}

function house(g: Geo, c: Core, phone: boolean) {
  const { x: [l, r], z: [n, s], top, tint, through, base } = c;
  const x = (l + r) / 2, z = (n + s) / 2, w = r - l, d = s - n;
  const half = (top - .38 - base) / 2;
  g.hex(0xb1ab97).box(w, half * 2, d, x, base + half, z);
  const levels = through ? [CHANNEL_BED, through, top] : [CHANNEL_BED, top];
  for (let face = 0; face < 4; face++) {
    const width = face % 2 ? d : w, depth = face % 2 ? w : d;
    g.at(x, 0, z, face * Math.PI / 2).at(0, 0, depth / 2);
    for (let i = 1; i < levels.length; i++) {
      const y = levels[i - 1], total = levels[i] - y;
      const entrance = face === (c.pump && i === 1 ? 1 : 3);
      const rows = Math.max(1, Math.round(total / 3.72)), h = total / rows;
      for (let k = 0; k < rows; k++) {
        const door = k === 0 && entrance;
        const lit = !door && (k + face + i) % 3 !== 0;
        g.at(0, y + k * h, 0);
        bay(g, width, h, tint, door, lit, phone);
        g.pop();
      }
      // Return the paint along either side of the shutter.
      const jamb = entrance ? Math.min(width * .5 - .23, 1.51) : 0;
      const part = width * .5 - jamb;
      for (const side of BOTH) g.hex(tint).box(part, .76, .093, side * (jamb + part * .5), y + .374, .031, NZ);
    }
    for (const side of BOTH) {
      const u = side * (width * .5 - .151);
      g.hex(0x817867).box(.327, 2 * half, .189, u, base + half, .058, NZ);
      if (!phone || side > 0) {
        g.hex(FRAME).cyl(.074, .074, 2 * half, 6, u, base, .206, 'y', false);
        for (let y = CHANNEL_BED + 1; y < top - 1; y += 4) {
          g.hex(0xad8053).box(.192, .089, .197, u, y, .192, NZ);
        }
      }
    }
    g.pop().pop();
  }
  for (const y of levels.slice(1)) {
    g.hex(BEAM).box(w + .64, .45, d + .64, x, y - .842, z, PY);
    g.hex(0x726c62).box(w + 1.05, .235, d + 1.05, x, y - .589, z, PY);
  }
}

function bank(g: Geo, c: Core, phone: boolean) {
  const { x: [l, r], z: [n, s], top, tint, base } = c;
  const y = CHANNEL_BED + 5.3, depth = s - n, width = r - l;
  const h = top - y - .38, count = Math.ceil(width / 5.52), w = width / count;
  g.at((l + r) / 2, 0, (n + s) / 2, n < 0 ? 0 : Math.PI);
  g.hex(BEAM).box(width, y - base, .6, 0, (base + y) / 2, -depth / 2 - .29);
  g.hex(0xa69f8b).box(width, h, depth, 0, y + h / 2, 0, PY);
  g.at(0, y, depth / 2);
  const floors = Math.max(1, Math.floor(h / 3.75));
  for (let i = 0; i < count; i++) {
    const u = (i + .5) * w - width / 2;
    for (let row = 0; row < floors; row++) {
      g.at(u, row * h / floors, 0);
      bay(g, w, h / floors, tint, false, (i + row * 2) % 5 === 1, phone);
      g.pop();
    }
    g.hex(FRAME).box(.295, h + .18, .37, u - w * .5 + .16, h * .5, .12, NZ);
  }
  g.hex(tint).box(width, .36, .49, 0, .02, .19, NZ);
  g.pop();
  // The opposite face is the shopfront along Valve Floor.
  if (n > 0) {
    const street = CHANNEL_BED + 10;
    const rows = Math.max(1, Math.round((top - street) / 3.64)), rise = (top - street) / rows;
    g.at(0, street, -depth / 2, Math.PI);
    for (let i = 0; i < count; i++) {
      const u = (i + .5) * w - width / 2;
      for (let j = 0; j < rows; j++) {
        g.at(u, rise * j, 0);
        bay(g, w, rise, j ? FRAME : tint, false, (i + j) % 3 !== 2, phone);
        g.pop();
      }
      g.hex(0x645a4f).box(.26, top - street, .143, u - w * .5 + .13, (top - street) / 2, .048, NZ);
    }
    g.pop();
  }
  g.pop();
}

export function substructure(g: Geo, phone: boolean) {
  g.surf(S.concrete);
  for (const floor of FLOORS) deck(g, floor, phone);
  for (const c of CHANNEL_CORES) house(g, c, phone);
  for (const c of BANKS) bank(g, c, phone);
  for (const { x, foot, lintel } of PORTALS) {
    for (const z of [4.34, 7.66]) {
      g.hex(STONE).post(.68, lintel - foot + .4, .58, x, foot - .4, z);
      g.hex(FRAME).post(.812, .98, .675, x, foot, z);
      g.hex(0xa45a3b).post(.705, .27, .607, x, CHANNEL_BED + .52, z);
      g.hex(BEAM).box(.948, .59, .718, x, lintel - .645, z);
    }
    g.hex(BEAM).box(.72, .69, 3.98, x, lintel - .117, 6, PY);
    g.hex(FRAME).box(.42, .203, 2.21, x, lintel - .52, 6, PY);
    g.surf(S.emissive).color(1.673, 1.18, .66).box(.239, .11, 1.87, x, lintel - .652, 6, PY);
    g.surf(S.concrete);
  }
  // Louvered drying rooms under the upper flight.
  for (let i = 0; i < 3; i++) {
    g.at(-25.12 + i * 3.53, CHANNEL_BED + 24, 6.1, Math.PI);
    bay(g, 3.48, 3.28, 0x497963, false, i === 1, phone);
    g.pop();
  }
}
