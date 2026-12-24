// The market's evening colours: four of the stalls' bulbs burn in coloured glass, the warm lamps over the aisle and on the pillar are turned down so that the
// colours tell, three strings of bulbs and paper lanterns sag over the aisle, and green hangs from roofs, pillars and balconies. No lamp is new.
// Places are the hall's own metres (src/look/market/hall.ts).
import type { Green } from '../../look/green/green';
import { climber } from '../../look/green/plants';
import type { Lamp, Paint, Shape, V3 } from '../../look/parts/shape';
import { turned } from '../../look/things/make';

type RGB = [number, number, number];
const JADE: RGB = [.008, .694, .413], PINK: RGB = [1, .034, .238], ORANGE: RGB = [1, .29, .047], CYAN: RGB = [.037, .623, .76], GOLD: RGB = [1, .62, .3], AMBER: RGB = [1, .34, .067];
/** which bulb, by where it hangs, and its colour (linear) */
export const GLASS: readonly { x: number; z: number; colour: RGB; power: number }[] = [
  { x: -2.95, z: -3.63, colour: JADE, power: 50 }, { x: 2.22, z: -3.63, colour: PINK, power: 50 }, { x: 8.7, z: -3.63, colour: CYAN, power: 20 }, { x: 9.83, z: 2.42, colour: [1, .08, .04], power: 34 },
];
/** a coloured lamp reaches 3 m past the edge of its stall */
const REACH = 4.6;
/** The four bulbs that stay warm hang over the goods, and whoever buys there stood in the dark, seen from the aisle: their light comes from this far out, over the buyers' heads and hands, m */
export const OUT = .95, BUYERS: RGB = [1, .638, .323];
/** What lies in the damp paving (light/lines.ts): the signs, the stalls' lamps and the lit shops at both ends, as one sees them there and not as they burn. `much`: 1 is a full line */
const LYING: readonly { at: V3; colour: RGB; much: number; wide: number }[] = [
  { at: [-2.95, 2.3, -3], colour: JADE, much: .8, wide: .18 }, { at: [.3, 2.4, -2.7], colour: ORANGE, much: .5, wide: .18 }, { at: [2.22, 2.3, -2.7], colour: PINK, much: 1, wide: .21 }, { at: [4.5, 3.4, -4], colour: CYAN, much: .7, wide: .42 },
  { at: [6.6, 2.4, -2.6], colour: PINK, much: .9, wide: .21 }, { at: [8.7, 2.3, -2.7], colour: CYAN, much: .9, wide: .18 }, { at: [11.4, 2.4, -2.6], colour: ORANGE, much: .6, wide: .18 },
  { at: [-3.5, 2.4, 1.4], colour: ORANGE, much: .6, wide: .24 }, { at: [.2, 2.4, 1.6], colour: JADE, much: .7, wide: .18 }, { at: [3, 2.4, 1.6], colour: ORANGE, much: .55, wide: .18 }, { at: [6.9, 2.4, 1.6], colour: JADE, much: .75, wide: .18 }, { at: [9.83, 2.3, 1.6], colour: PINK, much: .6, wide: .18 },
  { at: [-5.4, 3, -2.2], colour: PINK, much: .9, wide: .3 }, { at: [-5.4, 3, 1], colour: CYAN, much: .6, wide: .24 }, { at: [-6.5, 2, -.5], colour: ORANGE, much: .7, wide: .48 }, { at: [14.2, 2.4, -.4], colour: GOLD, much: .4, wide: .3 },
  // the lanterns and bulbs over the aisle, thin and amber
  { at: [-1.7, 4.3, .4], colour: AMBER, much: .6, wide: .16 }, { at: [1.2, 4, -1.2], colour: AMBER, much: .7, wide: .16 }, { at: [7.2, 4, 1], colour: AMBER, much: .7, wide: .16 }, { at: [10.6, 4.3, -.3], colour: AMBER, much: .6, wide: .16 }, { at: [4.6, 3.5, -1.5], colour: PINK, much: .6, wide: .16 }, { at: [-.6, 3.2, -1.8], colour: CYAN, much: .55, wide: .16 },
  // the great floor round the hall (src/night/floor.ts): the signs on its columns, the great one in the south, the pole in the middle, and a stall of colour here and there
  ...([
    [-18, 4.6, 94, PINK, .9, .4], [-20, 4.6, 114, JADE, .8, .4], [-19, 4.6, 135, CYAN, .8, .4], [1, 4.6, 135, ORANGE, .8, .4], [20, 4.6, 114, CYAN, .8, .4], [21, 4.6, 133, PINK, .9, .4], [-28, 4.6, 114, CYAN, .7, .4], [30, 4.6, 114, ORANGE, .7, .4],
    [-4, 7, 144.6, PINK, 1, 1.1], [1, 3.4, 114, ORANGE, 1, .5], [1, 5.6, 114, GOLD, .7, .3], [-26.8, 2.4, 102.8, JADE, .7, .2], [-12.2, 2.4, 129.8, PINK, .7, .2], [15, 2.4, 142, JADE, .7, .2], [28.8, 2.4, 102.8, PINK, .7, .2], [28.8, 2.4, 121.3, CYAN, .7, .2],
    // on the square in the north: the lanterns between its poles, the kitchen's fire, the stalls' coloured lamps, the houses' signs, and the wall of lanterns in the east
    [-43, 4.4, 70.4, AMBER, .8, .24], [-27, 4.4, 65.9, ORANGE, .7, .24], [-11.5, 4.4, 66.3, AMBER, .9, .24], [0, 4.4, 66.2, ORANGE, .9, .24], [11.4, 4.4, 66.6, AMBER, .8, .24], [24, 4.4, 66.7, ORANGE, .8, .24], [-24.3, 4.4, 76, ORANGE, .8, .24], [-11.5, 4.4, 76.3, AMBER, .8, .24], [-.7, 4.4, 76.2, ORANGE, .9, .24], [10.6, 4.4, 76.8, AMBER, .8, .24], [41, 4.4, 75.5, AMBER, .7, .24], [54, 4.4, 70.5, ORANGE, .7, .24],
    [-35, 1.6, 65.4, ORANGE, 1, .5], [-44.5, 2.4, 64.4, CYAN, .7, .24], [-25, 2.4, 64.4, PINK, .9, .28], [-11.7, 2.4, 63.6, JADE, .8, .24], [9.2, 2.4, 63.6, JADE, .8, .24], [38.6, 2.4, 67.4, PINK, .8, .24], [47.6, 2.4, 67.4, CYAN, .7, .24], [-42, 3.6, 74.6, CYAN, .8, .4], [42, 3.8, 74.2, JADE, .8, .4], [-24, 5.8, 82.4, PINK, .9, .5], [26, 5.8, 82.4, JADE, .8, .5],
    [32.4, 1.4, 80.8, GOLD, .9, .7], [-49, 3.6, 66, PINK, .8, .8], [-49, 3.6, 73, AMBER, .9, .8],
    [58.6, 1.8, 69, PINK, .9, .7], [58.6, 2.8, 71, ORANGE, 1, .8], [58.6, 2.2, 73, AMBER, .9, .7],
    // and what is new and loud (src/night/loud.ts): galleries and kitchens
    [24.2, 5.4, 88.9, JADE, .8, .4], [16.3, 5.4, 97.2, PINK, .9, .4], [-12.6, 5.4, 93.4, PINK, .9, .4], [-6.4, 2.6, 125.4, ORANGE, .9, .3], [5.4, 2.6, 125.4, JADE, .8, .3], [-20, 2.6, 75.4, PINK, .8, .3],
  ] as const).map(([x, y, z, colour, much, wide]) => ({ at: [x + 3.5, y, z - 89] as V3, colour, much, wide })),
];
/** on a phone the picture is narrow and the floor half of it: there three thin ones lie before him wherever he looks, and dark stone between them. (On the great floor the signs' and the pole's) */
const FEW: ReadonlySet<number> = new Set([0, 6, 10, 12, 15, 21, 22, 23, 24, 25, 26, 29, 30, 33, 34, 40, 41, 43, 46, 48, 50, 52, 58, 62]);
/** how strong and how wide of what is told above */
const HOW = { desk: { much: .67, wide: .68 }, phone: { much: .45, wide: .5 } } as const;
/** so many of them are drawn at a time (light/lines.ts): more would cost too much in every dot of the floor */
export const damp = (phone: boolean): { rough?: number; thin?: number; most: number } => (phone ? { rough: .2, thin: .4, most: 8 } : { most: 24 });
export const lying = ({ x, y, z }: { x: number; y: number; z: number }, phone = false): { at: V3; colour: RGB; power: number; wide: number }[] => { const how = phone ? HOW.phone : HOW.desk; return LYING.filter((_, i) => !phone || FEW.has(i)).map((l) => ({ at: [l.at[0] + x, l.at[1] + y, l.at[2] + z], colour: l.colour, power: l.much * 45 * how.much * (l.colour === JADE ? .85 : 1), wide: l.wide * how.wide })); };

/** from wall to pillar over the aisle, and how far each sags, m */
export const STRINGS: readonly { from: V3; to: V3; sag: number; /** bulbs only */ plain?: true }[] = [
  { from: [-4.85, 5.5, 1.8], to: [4.9, 5.4, -4.35], sag: 1.7 }, { from: [3.9, 5.35, 4.35], to: [13.85, 5.5, -2.2], sag: 1.68 }, { from: [-4.85, 5.35, -3.4], to: [4.3, 5.25, 4.35], sag: 1.5 },
  { from: [5.16, 5.35, -4.6], to: [13.85, 5.45, 1.3], sag: 1.55, plain: true },
];
/** the paper lanterns: how far along a string, across (m), and its paper */
const LANTERNS: readonly { t: number; wide: number; paper: RGB }[] = [{ t: .2, wide: .5, paper: [1, .13, .03] }, { t: .43, wide: .36, paper: [1, .48, .06] }, { t: .75, wide: .44, paper: [1, .74, .35] }];
const EVERY = .56, BULB: readonly (readonly [number, number])[] = [[0, 0], [.034, .014], [.045, .046], [.032, .08], [.012, .1]];
/** six ribs of bamboo under the paper */
const RIBS: readonly (readonly [number, number])[] = Array.from({ length: 13 }, (_, i) => { const a = (.06 + .88 * i / 12) * Math.PI; return [Math.sin(a) * (i % 2 ? .5 : .475), .43 - Math.cos(a) * .43] as const; });

/** a ring of its paper, from below: dark rims of wood, brightest round the flame, a shade darker beside every rib */
const papered = (paper: RGB, j: number): Paint => { if (j < 1 || j > 10) return { scan: 'plain', tint: [.03, .02, .015] }; const lit = (.035 + .1 * Math.sin((j + .5) / 12 * Math.PI) ** 2) * (j % 2 ? 1 : .7); return { scan: 'plain', tint: [paper[0], paper[1] * (.65 + lit * 2.6), paper[2]], glow: lit }; };
/** where a string hangs at `t`, 0 to 1 */
export const hangs = ({ from, to, sag }: (typeof STRINGS)[number], t: number): V3 => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - sag * 4 * t * (1 - t), from[2] + (to[2] - from[2]) * t];

/** glass with a light behind it: far paler than what it throws */
const pale = ([r, g, b]: RGB): RGB => { const top = Math.max(r, g, b, .01); return [r / top * .5 + .5, g / top * .5 + .5, b / top * .5 + .5]; };
/** gives the bulbs their glass and hangs the strings: drawn into `s`, and the lamps changed where they are in the list */
export function colours(s: Shape, lamps: Lamp[]): void {
  for (const g of GLASS) {
    const i = lamps.findIndex((l) => l.kind === 'lamp' && l.at[1] < 2.6 && Math.hypot(l.at[0] - g.x, l.at[2] - g.z) < .3), l = lamps[i]; if (!l) continue;
    lamps[i] = { ...l, colour: g.colour, power: g.power, reach: REACH };
    turned(s, [l.at[0], l.at[1] + .02, l.at[2]], [[0, 0], [.03, .008], [.047, .032], [.049, .054], [.038, .09], [.026, .12]], { scan: 'plain', tint: pale(g.colour), glow: g.power > 30 ? .34 : .2 }, 12);
  }
  for (const [i, l] of lamps.entries()) {
    if (l.kind === 'lamp' && Math.abs(l.at[1] - 2.3) < .05 && (Math.abs(l.at[2] + 3.63) < .1 || Math.abs(l.at[2] - 2.42) < .1) && !GLASS.some((g) => g.colour === l.colour)) { lamps[i] = { ...l, at: [l.at[0], l.at[1], l.at[2] + (l.at[2] < 0 ? OUT : -OUT)], colour: BUYERS, power: 34, reach: 5.5 }; continue; }
    // over the aisle: their light lay on everything alike, yellow, and the cold one as a white patch on the stone
    if (l.at[1] > 4 && Math.abs(l.at[2] + .6) < .1) lamps[i] = { ...l, colour: GOLD, power: l.power * .3, reach: 7.5 };
    // the great yellow sign on the western wall, and the lamps on the pillar in the south
    else if (l.kind === 'sign' && l.at[1] > 6 && l.at[0] < 0) lamps[i] = { ...l, power: l.power * .55 };
    else if (l.kind === 'lamp' && Math.abs(l.at[1] - 2.95) < .1 && Math.abs(l.at[2] - 5) < .3) lamps[i] = { ...l, power: l.power * .55 };
    // on the pillar in the north, beside the awnings
    else if (l.kind === 'lamp' && Math.abs(l.at[1] - 2.95) < .1 && Math.abs(l.at[2] + 5) < .3) lamps[i] = { ...l, power: l.power * .35, reach: 2.5 };
  }
  STRINGS.forEach((q, k) => {
    const long = Math.hypot(q.to[0] - q.from[0], q.to[2] - q.from[2]), n = Math.round(long / EVERY); s.tube(Array.from({ length: 21 }, (_, i) => hangs(q, i / 20)), .011, { scan: 'plain', tint: [.02, .02, .022], wet: .5 }, 4);
    for (let i = 1; i < n; i++) { const t = i / n, [x, y, z] = hangs(q, t); if (q.plain || LANTERNS.every((l) => Math.abs(l.t - t) * long > .3)) turned(s, [x, y - .11, z], BULB, { scan: 'plain', tint: [1, .7, .36], glow: .6 }, 6); }
    if (!q.plain) LANTERNS.forEach(({ t, wide }, i) => { const { paper } = LANTERNS[(i + k) % 3]!, [x, y, z] = hangs(q, t); s.tube([[x, y, z], [x, y - .1, z]], .006, { scan: 'plain', tint: [.02, .02, .022] }, 3); turned(s, [x, y - .1 - wide * .86, z], RIBS.map(([r, h]) => [r * wide, h * wide] as const), { scan: 'plain', tint: paper, glow: .1 }, 14, { paints: RIBS.slice(1).map((_, j) => papered(paper, j)) }); });
  });
}

/** what hangs green over the aisle: from the two roofs in the south, on the western front beside the way through, and on the pillars */
export const HANGING: readonly { at: V3; turn: number; wide: number; drop: number; seed: number }[] = [
  { at: [-.9, 6.6, 6.88], turn: 180, wide: 1.9, drop: 2, seed: 3 }, { at: [10.9, 6.6, 6.88], turn: 180, wide: 2.3, drop: 1.9, seed: 8 },
  { at: [-4.88, 5.1, -2.6], turn: 90, wide: 1.2, drop: 1.8, seed: 5 }, { at: [-4.88, 5.1, 1.9], turn: 90, wide: 1.3, drop: 1.9, seed: 12 },
  { at: [5.14, 5.6, -5], turn: 90, wide: 1, drop: 2.9, seed: 21 }, { at: [3.86, 5.4, -4.9], turn: -90, wide: .9, drop: 2.3, seed: 26 }, { at: [3.86, 5.7, 5], turn: -90, wide: .9, drop: 2.2, seed: 33 }, { at: [4.5, 5.5, 4.36], turn: 180, wide: .8, drop: 1.6, seed: 39 },
];
export function hanging(g: Green): void { for (const { at, turn, ...o } of HANGING) g.at(at, turn, () => climber(g, { ...o, near: 1, loose: .45, out: .5, crown: .3 })); }
