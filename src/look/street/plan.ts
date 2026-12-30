// What a street must say about itself so that `dress` can build its look (row L14g). A list of house fronts along a way, and no look
// at all: colours, shops, signs and lamps come from the seed. The walls, the boxes for light and shade and the two rules (nothing
// stands in the free way, nothing stands before a door) all read this one list.
//
// Metres, y up, as everywhere in the game. A front runs from its left end to its right end as seen by somebody who stands in the
// street and looks at it: so the list alone says which side is outside.
import type { Trade } from '../doors/fronts';
type V2 = readonly [x: number, z: number];
type V3 = readonly [x: number, y: number, z: number];

/** One point of the middle of the way. The way goes straight on to the next one, level or sloped, or by a stair. */
export interface WayPoint {
  at: V3;
  /** the width here that must stay free to walk, all of it, 2.3 m high */
  free: number;
  /** steps between here and the next point. Left out: a floor, level or sloped */
  steps?: number;
  /** metres from the ground here up to what closes the street: the floor of the next one above. Left out: the open sky. It holds up to the next point */
  over?: number;
}
export interface FrontDoor {
  id: string;
  /** metres from the left end of the front to the middle of the door */
  at: number;
  /** the height of its sill */
  y: number;
  /** the hole: 1.2 x 2.5 for a room, 2.4 x 2.5 for a hall or a shop one can enter */
  wide: number; high: number;
  /** may he go in? An open one shows light, a shut one is barred: a newcomer must tell them apart */
  open: boolean;
  /** the name of the place behind it. A door that is only painted on has none, and is always shut */
  to?: string;
  /** a hole right through the front, with no leaf in it: whoever gives the plan draws what is behind it */
  through?: boolean;
  /** Depth from the street face to a recessed inner leaf. */
  recess?: number;
}
export interface Front {
  id: string;
  /** what stands there: a house (left out), bare rock, or the rail at an edge, where the paving ends. Rock and rail have no doors */
  kind?: 'house' | 'rock' | 'rail';
  left: V2; right: V2;
  /** the ground at its left and at its right end */
  foot: readonly [number, number];
  /** where its roof begins */
  top: number;
  /** from here to here (metres from its left end) the kit hangs nothing on it: whoever gives the plan has that stretch */
  clear?: readonly [number, number];
  /** a rail that ends at its right end: what is open after it stays open, however near the next one begins */
  ends?: boolean;
  /** nothing stands at its foot: a ledge is there, or whoever gives the plan fills it by hand */
  tidy?: boolean;
  /** metres from its left end, from and to: over the shops there are only windows, no rooms, balconies, washing or great signs. Something large is hung there */
  plain?: readonly [number, number];
  /** Windows above the shop walk have flush bars, leaving the awning clear. */
  grilles?: true;
  /** somebody walks on its roof: it is exactly as high as `top` says, and neither shed, tank nor aerial stands on it */
  walked?: true;
  /** false: its roof is not drawn, for whoever gives the plan draws one with a hatch in it */
  lid?: false;
  /** the end wall of a house that doesn't stand square to the way: it looks along the way and a little off it, and is seen by whoever comes from there */
  end?: true;
  /** false: no side walls either, where one can walk behind it (they reach 2.6 m back) */
  sides?: false;
  /** fronts of the same house stand beside this one: its body begins over the shops, or it would brick up their windows, and no shed stands on its roof */
  corner?: true;
  /** Depth available behind this counter when another bay meets its back. */
  shopDepth?: number;
  /** its ground storey is open behind its shops: whoever comes from behind walks under the house, between its posts, up to the shops' back wall. 'through': its front is open as well, but for its shops, and each of them leaves a way through beside it */
  open?: true | 'through';
  /** a corner house without lamps on the walls behind its shops: the district has as many as it may */
  dark?: true;
  /** so many of the windows over its shops that the dice left dark are lit as well, spread over its storeys */
  wakes?: number;
  /** how far the house goes back from the street: for light and shade alone */
  deep: number;
  doors: readonly FrontDoor[];
  /** what the ground floor is. Left out: shops wherever there is room between the doors */
  ground?: 'shops' | 'homes' | 'blank';
  /** what its ground floor's wall is made of, and its colour. Left out: whatever the seed says */
  base?: { scan: string; tint: readonly [number, number, number] };
  /** what its shops sell, from left to right. Left out: whatever the seed says */
  sells?: readonly Trade[];
}
export interface BridgeOver { id: string; from: V3; to: V3; wide: number; roof?: boolean }
export interface StreetPlan { id: string; seed: number; way: readonly WayPoint[]; /** how far beside the free way one may walk and fight (m), where the street has a yard: so far the lens keeps out of what hangs there. Left out: 1.6 */ yard?: number; fronts: readonly Front[]; bridges?: readonly BridgeOver[]; /** the ground and the ceiling are drawn by whoever gives the plan: a hall, a square */ bare?: boolean; /** nobody lives there any more: no lamp, no window and no sign is lit, but what is put there by hand */ dead?: boolean; /** it is seen by day: wall lamps are out, few windows are lit, and every other shop has its light on */ day?: boolean; /** nothing is strung across the way higher than this (height at x, z): somebody flies there */ sky?: (x: number, z: number) => number }

/** how high the free way is, and how far before a door nothing may stand */
export const HEAD = 2.3, BEFORE = 1.2;

export const longOf = (f: Front): number => Math.hypot(f.right[0] - f.left[0], f.right[1] - f.left[1]);
/** the turn about y, in degrees, that lays +x along the front from left to right and +z out into the street */
export const turnOf = (f: Front): number => Math.atan2(-(f.right[1] - f.left[1]), f.right[0] - f.left[0]) * 180 / Math.PI;
/** the ground at `x` metres from the left end */
export const footAt = (f: Front, x: number): number => f.foot[0] + (f.foot[1] - f.foot[0]) * Math.min(1, Math.max(0, x / longOf(f)));

/** Is the nearest place on the way a flight of steps? */
export function onSteps(way: readonly WayPoint[], x: number, z: number): boolean { let run = 0; const { along } = onWay(way, x, z); for (let i = 0; i + 1 < way.length; i++) { const a = way[i]!.at, b = way[i + 1]!.at; run += Math.hypot(b[0] - a[0], b[2] - a[2]); if (along <= run + 1e-6) return !!way[i]!.steps; } return false; }
export interface OnWay { /** metres along the way */ along: number; /** metres from its middle */ off: number; y: number; free: number }
/** The nearest place on the way. */
export function onWay(way: readonly WayPoint[], x: number, z: number): OnWay {
  let best: OnWay = { along: 0, off: Infinity, y: 0, free: 0 }, run = 0;
  for (let i = 0; i + 1 < way.length; i++) {
    const a = way[i]!, b = way[i + 1]!, dx = b.at[0] - a.at[0], dz = b.at[2] - a.at[2], long = Math.hypot(dx, dz), t = Math.min(1, Math.max(0, ((x - a.at[0]) * dx + (z - a.at[2]) * dz) / (long * long || 1))), off = Math.hypot(x - a.at[0] - dx * t, z - a.at[2] - dz * t);
    if (off < best.off) best = { along: run + long * t, off, y: a.at[1] + (b.at[1] - a.at[1]) * t, free: a.free + (b.free - a.free) * t };
    run += long;
  }
  return best;
}
/** Like onWay, for the hundreds of thousands of lens samples along one
 *  fixed street. Keep the original length and projection order. At a
 *  junction equal distances must choose the same stair and paving. */
export function preparedWay(way: readonly WayPoint[]): (x: number, z: number) => OnWay {
  let run = 0;
  const segments = way.slice(1).map((b, i) => {
    const a = way[i]!, [x, y, z] = a.at, dx = b.at[0] - x, dy = b.at[1] - y, dz = b.at[2] - z;
    const long = Math.hypot(dx, dz), start = run;
    run += long;
    return { x, y, z, dx, dy, dz, free: a.free, change: b.free - a.free, start, long, div: long * long || 1 };
  });
  return (x, z) => {
    let along = 0, off = Infinity, y = 0, free = 0;
    for (let i = 0; i < segments.length; i++) {
      const a = segments[i]!, u = x - a.x, v = z - a.z;
      const t = Math.min(1, Math.max(0, (u * a.dx + v * a.dz) / a.div));
      const p = u - a.dx * t, q = v - a.dz * t;
      if (Math.abs(p) > off || Math.abs(q) > off) continue;
      const d = Math.hypot(p, q);
      if (d < off) { off = d; along = a.start + a.long * t; y = a.y + a.dy * t; free = a.free + a.change * t; }
    }
    return { along, off, y, free };
  };
}

/** A rail that stops up to 3.2 m before the next one goes on is led through to it, unless that would cross the free way or a house. */
export function joinRails(plan: StreetPlan): Front[] {
  const rails = plan.fronts.filter((f) => f.kind === 'rail'), out: Front[] = [];
  for (const a of rails) {
    if (a.ends) continue; let best: Front | null = null, near = 3.2;
    for (const b of rails) { const d = Math.hypot(b.left[0] - a.right[0], b.left[1] - a.right[1]); if (b !== a && d < near && Math.abs(b.foot[0] - a.foot[1]) < .7) { near = d; best = b; } }
    if (!best || near < .12) continue; const left = a.right, right = best.left, at = (k: number): V2 => [left[0] + (right[0] - left[0]) * k, left[1] + (right[1] - left[1]) * k];
    if ([.25, .5, .75].some((k) => { const q = onWay(plan.way, ...at(k)); return q.off < q.free / 2 - .01; })) continue;
    out.push({ id: `${a.id} to ${best.id}`, kind: 'rail', left, right, foot: [a.foot[1], best.foot[0]], top: a.top, deep: 0, doors: [] });
  }
  return out;
}
export const longWay = (way: readonly WayPoint[]): number => way.reduce((sum, p, i) => i ? sum + Math.hypot(p.at[0] - way[i - 1]!.at[0], p.at[2] - way[i - 1]!.at[2]) : 0, 0);

/** Everything in a plan that no dressing could mend, each in one sentence. An empty list: it can be dressed. */
export function faults(plan: StreetPlan): string[] {
  const out: string[] = [], ids = new Set<string>(), once = (id: string): void => { if (ids.has(id)) out.push(`${id}: the name is used twice`); ids.add(id); };
  if (plan.way.length < 2) return ['the way needs two points or more'];
  plan.way.forEach((p, i) => {
    const next = plan.way[i + 1]; if (!(p.free >= 1)) out.push(`way ${i}: ${p.free} m free is too narrow to walk`); if (p.over !== undefined && p.over < HEAD + .4) out.push(`way ${i}: only ${p.over} m up to the ceiling`); if (!next) return;
    const long = Math.hypot(next.at[0] - p.at[0], next.at[2] - p.at[2]), rise = Math.abs(next.at[1] - p.at[1]);
    if (p.steps) { const h = rise / p.steps, d = long / p.steps; if (h < .08 || h > .3 || d < .2) out.push(`way ${i}: steps ${h.toFixed(2)} m high and ${d.toFixed(2)} m deep are no stair`); } else if (rise > long * .17) out.push(`way ${i}: it rises ${(rise / long * 100).toFixed(0)}%, too steep without steps`);
  });
  for (const f of plan.fronts) {
    once(f.id); const long = longOf(f), low = Math.max(...f.foot), t = turnOf(f) * Math.PI / 180, middle: V2 = [(f.left[0] + f.right[0]) / 2, (f.left[1] + f.right[1]) / 2], here = onWay(plan.way, ...middle), out2 = onWay(plan.way, middle[0] + Math.sin(t) * .5, middle[1] + Math.cos(t) * .5);
    if (long < 1) { out.push(`${f.id}: a front of ${long.toFixed(1)} m`); continue; } if ((f.kind ?? 'house') === 'house' ? f.top < low + 3 : f.kind === 'rock' && f.top < low + .5) out.push(`${f.id}: ${f.kind === 'rock' ? 'rock less than half a metre high' : 'its roof is less than 3 m above the ground'}`); if (out2.off > here.off && !f.end) out.push(`${f.id}: it turns its back to the way: are left and right the wrong way round?`);
    for (let x = 0; x <= long; x += .5) { const q = onWay(plan.way, f.left[0] + (f.right[0] - f.left[0]) * x / long, f.left[1] + (f.right[1] - f.left[1]) * x / long); if (q.off < q.free / 2 - .01) { out.push(`${f.id}: it stands ${(q.free / 2 - q.off).toFixed(2)} m in the free way, ${x} m from its left end`); break; } }
    if (f.kind && f.kind !== 'house' && f.doors.length) out.push(`${f.id}: ${f.kind} has no doors`);
    const doors = [...f.doors].sort((a, b) => a.at - b.at);
    doors.forEach((d, i) => {
      once(d.id); if (d.open && !d.to) out.push(`${d.id}: an open door must lead somewhere`); if (d.at - d.wide / 2 < .2 || d.at + d.wide / 2 > long - .2) out.push(`${d.id}: it does not fit into ${f.id}`);
      const last = doors[i - 1]; if (last && d.at - d.wide / 2 - last.at - last.wide / 2 < .3) out.push(`${d.id}: less than 0.3 m of wall between it and ${last.id}`);
      const ground = footAt(f, d.at); if (d.y < ground - .25 || d.y > ground + .45) out.push(`${d.id}: its sill is ${(d.y - ground).toFixed(2)} m off the ground before it`); if (d.y + d.high > f.top - .2) out.push(`${d.id}: it is higher than ${f.id}`);
    });
  }
  for (const b of plan.bridges ?? []) { once(b.id); for (const k of [.25, .5, .75]) { const q = onWay(plan.way, b.from[0] + (b.to[0] - b.from[0]) * k, b.from[2] + (b.to[2] - b.from[2]) * k), y = b.from[1] + (b.to[1] - b.from[1]) * k; if (q.off < q.free / 2 && y < q.y + HEAD + .6) { out.push(`${b.id}: it hangs less than ${HEAD + .6} m over the way`); break; } } }
  return out;
}
