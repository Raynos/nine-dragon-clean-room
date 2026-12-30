// THE ROOM KIT: twelve kinds of rooms, each a way to furnish one, and a line per room that says whose it is (docs: `Line`). A district's `indoors.ts` is a list of such lines:
//
//   export const indoors = roomsOf([{ kind: 'teahouse', id: 'ash-tea', door, who: 'Auntie Fong', says: ['“…”', '“…”'], cloth: [.5, .1, .05], light: [1, .7, .36], ... }]);
//
// The kind brings furniture, lamps, people, a thing to do and a place to look; the line brings its colours, its sign, a name, two sentences and what lies hidden there.
// `taste` picks other tables, counters and walls, `mirror` turns the plan round, `seed` changes the rest, so two teahouses are not one teahouse twice.
//
// A new kind: a function that gets the line and its size, and gives a `Plan`. x to the right, z to the door (card.ts). `faults` in the tests says what stands in what.
import { banner, foot, rug, tube } from './own';
import type { Does, RGB, RoomCard } from './card';
import { cool, find, on, talk, type Game, type Kind, type Line as Any, type Plan } from './kind';
import { falses, grinds, lamp, lids, marked, stacks, tray } from './games';
import { NINE } from './nine';
import { crickets, drawers, pours, throws } from './things-to-do';

export const KINDS = {
  /** a counter with a keeper behind it, a table with a guest, a bench along the wall. He pours three cups */
  teahouse: { games: { pours: null, tray: { what: tray, word: 'Carry a tray' }, lids: { what: lids, word: 'Find the coin' } }, size: [4.4, 3.1, 2.6], plan: (l, w, d, h, pick) => { const x = w / 2, z = d / 2, t = l.taste ?? 'old', stool = pick('wooden stool', 'bamboo stool'); return {
    taste: t, sign: 'tea', room: 1, hum: { id: 'pane_tap', every: 9 },
    lamps: [{ at: [1.3, 1.75, -z + 1], colour: l.light, power: 6 }, { at: [-0.9, 1.9, -z + 1.2], colour: l.light, power: 5 }, { at: [0, 1.7, 0.7], colour: l.light, power: 4, bare: true }],
    pieces: [
      { it: t === 'old' ? 'panelled counter' : pick('tiled counter', 'panelled counter'), at: [-x + 1.3, -z + 0.85] }, { it: 'brass tea urn', at: [-x + 2.45, -z + 0.3] }, { it: t === 'old' ? 'square table of old wood' : 'marble cafe table', at: [x - 0.75, -z + 1.05] }, { it: stool, at: [x - 0.75, -z + 0.3] }, { it: stool, at: [x - 1.5, -z + 1.1] },
      { it: t === 'old' ? 'blackwood settle' : 'slatted bench', at: [-x + 0.27, z - 0.95], turn: 90 }, { it: pick('bamboo in an urn', 'broad leaves in a glazed pot'), at: [x - 0.24, z - 0.3] }, { it: rug(l.cloth, 1.5, 0.9), at: [0.1, 0.15], thin: true },
      on('shelf of jars', -x + 1.3, -z + 0.13, 1.5), on(banner(l.cloth, 0.9, 1.2), x - 0.75, -z + 0.08, 1.15), on('hanging scroll', x - 0.05, 0.3, 1, -90), on('steamers', -x + 0.75, -z + 0.8, 1), on('teapot and cups', x - 0.75, -z + 1.05, 0.75),
    ],
    lives: [{ at: [-x + 1.3, -z + 0.3], turn: 0, does: 'stand', pose: 'fold', voice: l.voice ?? 'granny', seed: l.seed ?? 5 }, { at: [x - 0.75, -z + 0.3], turn: 0, does: 'sit', seat: 0.45, pose: 'cup', voice: 'tiles', seed: (l.seed ?? 5) + 40, ...(l.guests && { hours: l.guests }) }],
    does: [{ id: 'do', at: [-x + 1.1, -z + 1.55], word: 'Pour the tea', hands: { what: pours, at: [-x + 1.5, 1.0, -z + 0.9] }, coins: 10 }, talk(l, [-x + 2.1, -z + 1.4]), { id: 'sit', at: [x - 1.5, -z + 1.1], word: 'Sit down', sit: { up: 0.45, turn: 90 } }, find(l, [x - 0.6, z - 0.75], 'Look behind the pot')],
  }; } },
  /** a bed behind a screen, a low chest of drawers, a basin, a patient who waits. He finds what the doctor names */
  clinic: { games: { drawers: null, lamp: { what: lamp, word: 'Hold the lamp for her' }, grinds: { what: grinds, word: 'Grind the medicine' } }, size: [4.4, 3.1, 2.6], plan: (l, w, d, h, pick) => { const x = w / 2, z = d / 2; return {
    taste: l.taste ?? 'neat', finish: 0, sign: 'clinic', tall: true, room: 3, hum: { id: 'ward_phone', every: 24 },
    lamps: [{ at: [-0.3, h - 0.25, 0], colour: cool, power: 7, bare: true }, { at: [x - 1.3, 1.5, z - 1.0], colour: l.light, power: 1.9, bare: true }, { at: [-x + 0.7, 1.5, -z + 0.7], colour: l.light, power: 3.4, bare: true }],
    pieces: [
      { it: foot(1.15, 0.4, 0.7), at: [-x + 1.3, -z + 0.22] }, { it: 'iron bed', at: [x - 0.62, -z + 0.97], turn: 90 }, { it: pick('stone trough', 'enamel sink on pipe legs'), at: [x - 0.27, z - 0.55], turn: -90 }, { it: 'slatted bench', at: [-x + 0.27, z - 1.05], turn: 90 }, { it: 'enamel basin on a stand', at: [-x + 0.3, -z + 0.25] }, { it: 'round steel stool', at: [x - 1.5, -z + 1.3] },
      on(tube(1.5, cool), -0.3, 0, h - 0.14), on(banner(l.cloth, 1.9, 1.5), x - 1.27, -z + 0.97, 0.55, 90), on('shelf of jars', x - 0.62, -z + 0.13, 1.55), on('round clock', 0.2, -z + 0.05, 1.75), /* (a mirror here threw the lamp into one's eyes) */ on('hanging scroll', x - 0.05, z - 0.55, 1.0, -90), on('tear-off calendar', -x + 0.03, 0.1, 1.4, 90),
    ],
    lives: [{ at: [x - 1.72, -z + 0.4], turn: -25, does: 'stand', pose: 'behind', voice: l.voice ?? 'bun', seed: l.seed ?? 9 }, { at: [-x + 0.3, z - 0.85], turn: 90, does: 'sit', seat: 0.45, pose: l.patient ?? 'waits', voice: 'porter', seed: (l.seed ?? 9) + 31, ...(l.guests && { hours: l.guests }) }],
    does: [{ id: 'do', at: [-x + 1.3, -z + 0.95], word: 'Find the medicine', hands: { what: drawers, at: [-x + 1.3, 0.72, -z + 0.4] }, coins: 14 }, talk(l, [x - 1.95, -z + 1.05]), { id: 'sit', at: [x - 0.85, z - 1.0], word: 'Lie down a moment', sit: { up: 0.5, turn: -60 } }, find(l, [x - 0.7, z - 0.55], 'Look under the bed')],
  }; } },
  /** a table under a low lamp, two who play, one who watches the door, a cage for the money. He throws the dice */
  den: { games: { throws: null, marked: { what: marked, word: 'Find the marked tile' }, crickets: { what: crickets, word: 'Listen to the crickets' } }, size: [4.2, 3.1, 2.5], plan: (l, w, d, h, pick) => { const x = w / 2, z = d / 2, red: RGB = [1, 0.12, 0.05], stool = pick('round steel stool', 'plastic stool', 'wooden stool'); return {
    taste: l.taste ?? 'poor', sign: 'mahjong', tall: true, lamp: red, room: 5, hum: { id: 'table_tap', every: 5 },
    lamps: [{ at: [-0.2, 1.65, -0.35], colour: l.light, power: 6.5 }, { at: [x - 0.7, 1.8, -z + 0.8], colour: red, power: 4.5, bare: true }, { at: [-x + 0.6, 1.7, z - 0.8], colour: red, power: 3, bare: true }],
    pieces: [
      { it: 'mah-jong table', at: [-0.2, -0.35] }, { it: stool, at: [-0.2, -z + 0.3] }, { it: stool, at: [-0.95, -0.35] }, { it: stool, at: [0.55, -0.35] }, { it: 'pawn counter with bars', at: [x - 0.32, -z + 0.85], turn: -90 }, { it: 'bottle rack', at: [-x + 0.27, -z + 0.65], turn: 90 }, { it: pick('steel lockers', 'pigeonholes with doors'), at: [x - 0.25, z - 0.55], turn: -90 }, { it: 'bottle crate', at: [-x + 0.32, z - 0.35], turn: 90 },
      on(banner(l.cloth, 1.5, 1.1), -0.2, -z + 0.08, 1.1), on('round clock', x - 0.05, 0.1, 1.8, -90), on('shrine on the wall', -x + 0.15, 0.35, 1.35, 90), on('bottles and a glass', 0.08, -0.62, 0.75), on('extractor fan', -1.5, -z + 0.11, 1.9),
    ],
    lives: [{ at: [-0.2, -z + 0.3], turn: 0, does: 'sit', seat: 0.45, voice: l.voice ?? 'tiles', seed: l.seed ?? 13 }, { at: [-0.95, -0.35], turn: 90, does: 'sit', seat: 0.45, voice: 'skewer', seed: (l.seed ?? 13) + 21 }, { at: [-x + 0.42, 0], turn: 60, does: 'stand', pose: 'proud', voice: 'porter', seed: (l.seed ?? 13) + 50, ...(l.guests && { hours: l.guests }) }],
    does: [{ id: 'do', at: [-0.2, 0.45], word: 'Throw the dice', hands: { what: throws, at: [-0.2, 0.755, -0.25] }, coins: 14 }, talk(l, [0.55, 0.35]), { id: 'sit', at: [0.55, -0.35], word: 'Sit in', sit: { up: 0.45, turn: -90 } }, find(l, [-x + 0.85, z - 0.5], 'Look in the crate')],
  }; } },
  ...NINE, baths: { ...NINE.baths, games: { soak: null, tray: { what: tray, word: 'Carry tea to the steam', coins: 12, adds: { at: [0.1, 0.75], on: [-0.1, 1.0, -0.15] } } } }, store: { ...NINE.store, games: { weighs: null, falses: { what: falses, word: 'Find the hollow weight' }, stacks: { what: stacks, word: 'Stack the crates' } } },
} satisfies Record<string, Kind>;
export type KindId = keyof typeof KINDS;
export type Line = Any<KindId>;

/** the same plan the other way round */
const flips = (p: Plan): Plan => { const at = ([x, z]: readonly [number, number]): [number, number] => [-x, z];
  return { ...p, lamps: p.lamps.map((l) => ({ ...l, at: [-l.at[0], l.at[1], l.at[2]] as const })), pieces: p.pieces.map((q) => ({ ...q, at: at(q.at), turn: -(q.turn ?? 0) })), lives: p.lives.map((q) => ({ ...q, at: at(q.at), turn: -q.turn })),
    does: p.does.map((q) => ({ ...q, at: at(q.at), ...(q.sit && { sit: { ...q.sit, turn: -q.sit.turn, ...(q.sit.at && { at: at(q.sit.at) }) } }), ...(q.hands && { hands: { ...q.hands, at: [-q.hands.at[0], q.hands.at[1], q.hands.at[2]] as const, turn: -(q.hands.turn ?? 0) } }) })) }; };

/** what there is for his hands in a room of this line */
export function gameOf(l: Pick<Line, 'kind' | 'id' | 'game'>): string | undefined { const all = Object.keys((KINDS[l.kind] as Kind).games ?? {}); if (l.game && !all.includes(l.game)) throw new Error(`${l.id}: no game '${l.game}' in a ${l.kind}, only ${all.join(', ')}`); return l.game ?? all[[...l.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7) % all.length]; }
const adds = ({ what, word, coins = 12, adds: a }: Game): Does => ({ id: 'more', at: a!.at, word, hands: { what, at: a!.on }, coins });
export function roomOf(l: Line): RoomCard {
  const k: Kind = KINDS[l.kind], size = l.size ?? k.size; let n = l.seed ?? l.id.length; const made = k.plan(l, ...size, (...of) => of[n++ % of.length]!), p = l.mirror ? flips(made) : made, game = gameOf(l), other = game ? k.games![game] : null;
  return {
    ...(l.shut && { shut: true as const }), ...(l.street && { street: true as const }), id: l.id, name: l.name, only: l.only, door: l.door, up: l.up ?? 3.3, aside: l.aside ?? 0, behind: l.behind ?? 0.4, size, taste: p.taste, ...((l.finish ?? p.finish) !== undefined && { finish: l.finish ?? p.finish }),
    front: { sign: l.sign ?? p.sign, ...(p.tall && !l.sign && { tall: true as const }), cloth: l.cloth, light: l.light, lamp: p.lamp ?? l.light, ...(p.hidden && !l.sign && { hidden: true as const }), room: p.room }, kit: { kind: l.kind, who: l.who, find: l.find, ...(game && { game, games: Object.keys(k.games!) }) }, ...(p.hum && { hum: p.hum }), lamps: p.lamps, pieces: l.with ? [...p.pieces, ...l.with] : p.pieces, lives: p.lives, does: other?.adds ? [...p.does, ...(l.mirror ? flips({ ...made, does: [adds(other)] }).does : [adds(other)])] : other ? p.does.map((d) => (d.hands ? { ...d, word: other.word, coins: other.coins ?? d.coins, hands: { ...d.hands, what: other.what } } : d)) : p.does,
  };
}
export const roomsOf = (lines: readonly Line[]): readonly RoomCard[] => lines.map(roomOf);
