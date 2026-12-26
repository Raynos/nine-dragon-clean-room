// How much of a cube is drawn by real parts, given who has signed for what (painters.mjs): for this tree, which counts, and for the lanes' copies, which is only shown as "would be".
//
// A room behind glass that is reckoned in the shader counts for a window out of reach. For an opening at a floor one can walk on only a real room, a real counter or a real shutter does.

/** what the painter of the fronts signs for: a front has holes, and what is in them may still be a picture */
const FRONT = ['house', 'back wall', 'shop'];
/** a door's leaf is no picture, whoever draws it */
const LEAF = 'leaf';

/** The bays of the city's fronts, by cube: how many of each sort, the m2 of their holes by what fills them (`low`: of those at a floor), and the m2 of wall they are in.
 *  `key`: the cube of a place; `atFloor(x, y0, y1, z, nx, nz)`: does one walk before an opening from y0 to y1 that looks that way */
export function baysOf(fronts, key, atFloor) {
  const bays = new Map();
  for (const id of fronts.cells) for (const f of fronts.in(id)) for (const b of f.bays) {
    const a = f.turn * Math.PI / 180, u = b.x + b.wide / 2, x = f.at[0] + u * Math.cos(a), y = f.at[1] + b.y, z = f.at[2] - u * Math.sin(a), k = key(x, y + b.high / 2, z); if (k < 0) continue;
    const { is, home, enter } = b.fill, c = bays.get(k) ?? bays.set(k, { n: {}, holes: {}, low: {}, m2: 0 }).get(k), name = is === 'shop' && enter === false ? 'counter' : is === 'door' && home ? 'home' : is, hole = is === 'door' && !home ? LEAF : is;
    c.n[name] = (c.n[name] ?? 0) + 1; c.m2 += b.wide * b.high; if (!b.hole) continue; const m2 = b.hole.wide * b.hole.high; c.holes[hole] = (c.holes[hole] ?? 0) + m2; if (atFloor(x, y, y + b.high, z, Math.sin(a), Math.cos(a))) c.low[hole] = (c.low[hole] ?? 0) + m2;
  }
  return bays;
}
function meanOf(bays) { const all = { m2: 0, holes: {}, low: {} }; for (const b of bays.values()) { all.m2 += b.m2; for (const w of ['holes', 'low']) for (const [q, a] of Object.entries(b[w])) all[w][q] = (all[w][q] ?? 0) + a; } return all; }

/** `real`: does this kind count as real by itself; `bays`: as above; `lowAt(k)`: m2 of the districts' pictures of rooms there that are at a floor */
export function reckons(real, bays, lowAt) {
  const mean = meanOf(bays), glazed = (k, who) => { const b = bays.get(k)?.m2 ? bays.get(k) : mean; return b.m2 ? Math.min(1, Object.entries(who.behind ? b.low : b.holes).reduce((n, [q, a]) => n + (q !== LEAF && (who.fills.get(q)?.picture ?? true) ? a : 0), 0) / b.m2) : 0; };
  /** `seen`: [name, m2, by paint: Map(number of the paint, m2)]; `fewer`: m2 of pictures that a lane's own district no longer has. Gives m2: drawn by real parts, pictures of rooms, and `close`,
   *  which would have a real surface but stays a plain box, and is a flat colour again from 26 m on */
  return function drawn(k, seen, who, fewer = 0) {
    let its = 0, pictures = 0, close = 0, low = lowAt(k);
    for (const [name, a, paints] of seen) {
      const city = name.startsWith('city: ') ? name.slice(6) : null;
      if (real(name)) its += a;
      else if (name.startsWith('picture of')) { const still = who.behind ? Math.min(a, low) : a; low -= still; pictures += still; its += a - still; }
      else if (city && who.kinds.has(city)) { const glass = FRONT.includes(city) ? glazed(k, who) * a : 0; its += a - glass; pictures += glass; }
      else if (who.near) for (const [as, m] of paints ?? []) if (who.near.has(as) || as >= 64) close += m;
    }
    const gone = Math.min(pictures, fewer); return { real: its + gone, pictures: pictures - gone, close };
  };
}
