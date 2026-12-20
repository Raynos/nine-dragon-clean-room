// Small construction vocabulary for street-level compositions. Keep every point
// in the same coordinate system as the plans until the final Build operation.
import { SQUARE_Y as F, world } from '../../ground/atlas';
import type { Build, Face, P3, Shade, Span } from '../build';
import { soupSign, type Trade } from '../../look/street-plan';

const colours = ['red', 'jade', 'blue', 'ochre'];
/** Axis is the length of the facade, sign is which way it looks. */
export const X = (at: number, out: 1 | -1): Face => ({ along: 'x', at, out });
export const Z = (at: number, out: 1 | -1): Face => ({ along: 'z', at, out });
export const yaw = (f: Face): number => f.along === 'x' ? f.out === 1 ? 0 : Math.PI : f.out * Math.PI / 2;
export const foot = (f: Face, u: number, y: number, out = 0): P3 =>
  f.along === 'x' ? [u, F + y, f.at + f.out * out] : [f.at + f.out * out, F + y, u];
export const piece = (b: Build, kind: string, at: P3, yaw: number, size: P3, id?: string) =>
  b.marks.push({ kind, at, yaw, size, id });

export function pendant(b: Build, at: P3, tone = 'warm', drop = .55, power = 18, reach = 6) {
  piece(b, 'street-lamp', world(at), 0, [power, reach, drop], tone);
}
export function flats(b: Build, f: Face, u: Span, y: number, rows: string[], seed: number, h = 3.55, back = 2.8) {
  // The kit models individual openings, overhangs and the structure behind
  // them. A single back plate keeps hooks and players outside these homes.
  b.walls.push({ face: f, u, y0: F + y, h, back, rows, seed });
  b.on(f, 'mass', u, [F + y, F + y + h * rows.length], [-back, -.16], { ghost: true });
}
export function sign(b: Build, f: Face, u: number, y: number, id: string, h = 3.1, out = .25) {
  piece(b, 'street-blade', foot(f, u, y), yaw(f), [out, h, .16], id);
}
export function pipes(b: Build, f: Face, lo: number, hi: number, y: number, height = 3.85) {
  piece(b, 'street-pipes', foot(f, (lo + hi) / 2, y, .1), yaw(f), [hi - lo, height, .89]);
  // Cable trays and the line of steel supports below the water main.
  const top = F + y + height;
  b.on(f, 'metal', [lo, hi], [top - .51, top], [0, .99], { ghost: true, soft: true, veil: true });
}
export function awning(b: Build, f: Face, u: number, y: number, width: number, style = 0, reach = 1.75) {
  piece(b, 'street-awning', foot(f, u, y), yaw(f), [width, .45, reach], colours[style % colours.length]);
  // A player peering around the corner should see the camera move out from under the fabric.
  b.on(f, 'cloth', [u - width / 2, u + width / 2], [F + y - .45, F + y], [0, reach], {
    ghost: true, canopy: { kind: 'awning', along: f.along, out: f.out },
  });
}
/** Recessed shop with a real slab and space behind the counter. */
export function shop(b: Build, f: Face, u: number, y: number, w: number, id: Trade, d = 3.45, recess = 0) {
  const at = foot(f, u, y), a = u - w / 2, c = u + w / 2, h = F + y, w0 = w / 2 - 2;
  const dx = f.along === 'x' ? f.out : -f.out, counter = u - .68 * dx, z = id === 'noodles' ? .81 : -.32;
  b.on(f, 'floor', [a, c], [h - .29, h], [-d, 0]);
  for (const x of [a, c]) b.on(f, 'trim', [x - .1, x + .1], [h, h + 3.58], [-d, -recess]);
  b.on(f, 'wall', [a, c], [h, h + 3.5], [-d - .12, -d]);
  b.on(f, 'slab', [a, c], [h + 3.5, h + 3.75], [-d, 0]);
  // The shop painter hangs the stock. The physical timber part is also
  // the renderer’s source for the front, stiles, drawers and worktop.
  b.on(f, 'wood', [counter - w0, counter + w0], [h, h + .94], [z - .37, z + .37]);
  // The back of the room is occupied by the shelves in shopFit(), and
  // the roller, sign and inner valance hang below the outer street awning.
  const apron = id === 'noodles' ? 2.24 : id === 'laundry' ? .52 : 1.16;
  const screen = { soft: true, ghost: true, veil: true };
  b.on(f, 'wood', [a + .19, c - .19], [h, h + 2.66], [-d, -d + .648], screen);
  b.on(f, 'cloth', [a + .04, c - .04], [h + 2.73, h + 3.27], [apron - 1.05, apron + .04], screen);
  if (id === 'noodles') {
    const sign = soupSign(w, recess > 0), centre = u + sign.x * dx;
    b.on(f, 'metal', [centre - sign.halfWidth, centre + sign.halfWidth],
      [h + sign.y - sign.height / 2, h + sign.top], [sign.z - .09, sign.z + .09], screen);
  }
  for (const x of [u - w * .26, u, u + w * .26])
    b.on(f, 'metal', [x - .247, x + .247], [h + 2.41, h + 2.91], [-2, -1.5], screen);
  b.marks.push({kind:'street-shop', at, yaw:yaw(f), size:[w, 3.5, d], id, recess});
}
/** An outward-only kiosk against an existing surface. */
export function stall(b: Build, f: Face, u: number, y: number, n: number, width = 5.6) {
  const at = foot(f, u, y, 1.32), h = y + F;
  awning(b, f, u, y + 3.24, width, n, 2.85);
  b.on(f, n % 2 ? 'wood' : 'mint', [u - width * .39, u + width * .39], [h, h + .92], [1.68, 2.47]);
  b.on(f, 'trim', [u - width * .42, u + width * .42], [h + .92, h + .97], [1.62, 2.54]);
  for (let i = -2; i <= 2; i++) {
    const pos = u + i * width * .14;
    const width0 = .52 + (i % 2) * .05;
    b.on(f, 'wood', [pos - width0 / 2, pos + width0 / 2], [h + .97, h + 1.09], [1.75, 2.3], { soft: true });
    for (const layer of [0, 1]) for (let j = 0; j < 3 - layer; j++) {
      const a = foot(f, pos + (j - 1 + layer / 2) * .14, y + 1.08 + layer * .145, 1.83 + layer * .19);
      b.drum((['red', 'plant', 'ochre', 'pale', 'mint'] as Shade[])[(i + 2 + n) % 5], a[0], [a[1], a[1] + .13], a[2], .078, { soft: true });
    }
  }
  for (const side of [-1, 1]) {
    const x = u + side * width * .46;
    b.on(f, 'metal', [x - .034, x + .034], [h, h + 3], [2.4, 2.46], { soft: true });
    const [a, , c] = foot(f, x, y, 2.3);
    b.drum('glow', a, [h + 2.28, h + 2.58], c, .14, { soft: true });
  }
  b.on(f, 'tube', [u - 1, u + 1], [h + 2.73, h + 2.8], [1.6, 1.7], { soft: true });
  return at;
}
export function line(b: Build, a: P3, c: P3, n = 5, lit = true) {
  const [x, y, z] = world(a), yaw = Math.atan2(z - c[2], c[0] - x), l = Math.hypot(x - c[0], z - c[2]);
  if (!lit) { piece(b, 'street-wire', [x, y, z], yaw, [l, n, 0]); return; }
  b.mark({ kind: 'lantern-line', at: [(x + c[0]) / 2, y, (z + c[2]) / 2], yaw, size: [l, 1, 1] }, () => {
    for (let i = 0; i < n; i++) b.drum('glow', x + (c[0] - x) * (i + .5) / n, [y - .6, y - .28], z + (c[2] - z) * (i + .5) / n, .15, { soft: true });
  });
}
export function gate(b: Build, face: Face, mid: number, y: number, half: number, h: number, id: string, shade: Shade = 'red') {
  const v = F + y;
  b.mark({ kind: 'gate', id, at: foot(face, mid, y), yaw: yaw(face), size: [half * 2 + 1.2, h, 1] }, () => {
    for (const x of [mid - half, mid + half]) {
      b.on(face, shade, [x - .41, x + .41], [v - .1, v + h - .85], [-.44, .44]);
      b.on(face, 'slab', [x - .6, x + .6], [v, v + .84], [-.58, .58]);
    }
    b.on(face, shade, [mid - half - .92, mid + half + .92], [v + h - 2.75, v + h - 2.05], [-.37, .37]);
    b.on(face, 'gold', [mid - .78, mid + .78], [v + h - 1, v + h], [-.06, .06], { soft: true });
  });
}
export function tree(b: Build, x: number, y: number, z: number, height = 4.7) {
  b.mark({ kind: 'grove', at: world([x, y, z]), yaw: 0, size: [1.86, height, 1.86] }, () =>
    b.drum('slab', x, [F + y, F + y + .71], z, .82));
  const r = height * .295;
  b.screen([x - r, x + r], [F + y + .74 + height * .42, F + y + .74 + height], [z - r, z + r]);
}
export function supper(b: Build, x: number, y: number, z: number, r = .59) {
  b.table(x, F + y, z, r);
  for (let i = -1; i <= 1; i += 2) {
    const cx = x + i * .28, cz = z + i * .15;
    b.drum('pale', cx, [F + y + .76, F + y + .87], cz, .13, { soft: true });
    b.drum('ochre', cx, [F + y + .87, F + y + .882], cz, .115, { soft: true });
    for (const j of [0, .025]) b.beam('wood', [cx - .15, F + y + .89, cz + j], [cx + .19, F + y + .89, cz + j + .08], .012, .012, { soft: true });
  }
  b.drum('red', x, [F + y + .76, F + y + .95], z + .32, .04, { soft: true });
}
