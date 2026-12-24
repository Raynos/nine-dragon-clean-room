// Nine more kinds of the room kit (kinds.ts): noodle shop, bath house, boxing gym, flat with a view, tailor, shrine, pigeon loft, radio mender, smugglers' store.
import { banner, boltShelf, draped, halfCoat, patterns, rug, windowOf } from './own';
import { candles, nests, skyline, tub } from './own-more';
import type { RGB } from './card';
import { find, on, talk, type Kind } from './kind';
import { boxes, feeds, pulls, sticks, stitches, tunes } from './more-to-do';
import { weighs } from './things-to-do';

export const NINE = {
  /** a counter with steam over it, a cook behind it, two stools at a table. He pulls noodles */
  noodles: { size: [4.4, 3.1, 2.6], plan: (l, w, d, h, pick) => { const x = w / 2, z = d / 2, stool = pick('round steel stool', 'plastic stool'); return {
    taste: l.taste ?? 'trade', finish: 0, sign: 'noodle', room: 9, hum: { id: 'pane_tap', every: 6 },
    lamps: [{ at: [-x + 1.4, 1.95, -z + 1.2], colour: l.light, power: 6 }, { at: [x - 0.8, 1.75, 0.1], colour: l.light, power: 4.5 }, { at: [0, 1.9, 0.6], colour: l.light, power: 4, bare: true }],
    pieces: [
      { it: pick('steel noodle counter', 'tiled counter'), at: [-x + 1.3, -z + 0.85] }, { it: 'soup boiler', at: [-x + 2.6, -z + 0.47] }, { it: pick('marble cafe table', 'folding table'), at: [x - 0.5, 0.1] }, { it: stool, at: [x - 0.5, -0.6] }, { it: stool, at: [x - 0.5, 0.85] }, { it: 'noodle drying rack', at: [-x + 0.27, z - 1.0], turn: 90 },
      on('pans on hooks', -x + 1.3, -z + 0.11, 1.55), on(banner(l.cloth, 1.3, 0.55), x - 0.75, -z + 0.08, 1.85), on('steamers', -x + 0.75, -z + 0.8, 1), on('bowls and chopsticks', x - 0.5, -0.02, 0.75), on('tear-off calendar', x - 0.03, 0.4, 1.4, -90),
    ],
    lives: [{ at: [-x + 1.3, -z + 0.3], turn: 0, does: 'stand', pose: 'over', voice: l.voice ?? 'skewer', seed: l.seed ?? 3 }, { at: [x - 0.5, -0.6], turn: 0, does: 'sit', seat: 0.45, pose: 'eat', voice: 'porter', seed: (l.seed ?? 3) + 17, ...(l.guests && { hours: l.guests }) }],
    does: [{ id: 'do', at: [-x + 1.1, -z + 1.55], word: 'Pull noodles', hands: { what: pulls, at: [-x + 1.45, 1.0, -z + 0.9] }, coins: 10 }, talk(l, [-x + 2.1, -z + 1.4]), { id: 'sit', at: [x - 0.5, 0.85], word: 'Sit down to a bowl', sit: { up: 0.45, turn: 180 } }, find(l, [-x + 0.9, z - 0.5], 'Look behind the rack')],
  }; } },
  /** a tub, a vat that is always hot, a cloth between, towels. He gets in */
  baths: { size: [4.4, 3.3, 2.6], plan: (l, w, d, h, pick) => { const x = w / 2, z = d / 2, damp: RGB = [0.45, 0.85, 0.85]; return {
    taste: l.taste ?? 'trade', finish: 0, sign: 'bathhouse', room: 0, hum: { id: 'step_wet', every: 5 },
    lamps: [{ at: [x - 0.9, 1.9, -z + 1.1], colour: l.light, power: 5.5 }, { at: [-x + 1, 1.8, -z + 0.9], colour: [1, 0.45, 0.16], power: 3.6, bare: true }, { at: [0.1, 1.9, 0.7], colour: damp, power: 3, bare: true }],
    pieces: [
      { it: tub(), at: [x - 0.6, -z + 1.0] }, { it: 'coopered vat', at: [-x + 0.55, -z + 0.5] }, { it: 'stone trough', at: [-x + 1.5, -z + 0.3] }, { it: pick('slatted bench', 'stone bench'), at: [-x + 0.27, z - 1.1], turn: 90 }, { it: 'clothes rail', at: [x - 0.27, z - 0.72], turn: -90 }, { it: 'bamboo stool', at: [x - 1.4, -z + 0.6] }, { it: 'zinc pail', at: [x - 1.4, -z + 1.2] },
      on(banner(l.cloth, 1.7, 1.5), x - 0.95, -z + 0.08, 0.95), on('long mirror', -x + 0.04, -0.3, 1, 90), on('round clock', -x + 1.5, -z + 0.05, 1.8), on('shelf of jars', -x + 0.65, -z + 0.13, 1.5),
    ],
    lives: [{ at: [-x + 1.15, -z + 0.95], turn: 30, does: 'stand', pose: 'fold', voice: l.voice ?? 'bun', seed: l.seed ?? 70 }],
    does: [{ id: 'do', at: [x - 1.35, -z + 1.65], word: 'Get into the water', says: ['So hot that you count. At eleven you stop counting.'], sit: { up: 0.12, turn: 0, at: [x - 0.6, -z + 0.75] } }, talk(l, [-x + 1.6, -z + 1.6]), { id: 'sit', at: [-x + 0.35, z - 1.1], word: 'Sit in the steam', sit: { up: 0.45, turn: 90 } }, find(l, [x - 0.85, z - 0.45], 'Look under the towels')],
  }; } },
  /** a bag on a chain, a bench, a trainer who has seen better. He hits it eight times */
  gym: { size: [4.4, 3.4, 2.6], plan: (l, w, d) => { const x = w / 2, z = d / 2; return {
    taste: l.taste ?? 'poor', finish: 0, sign: 'gym', room: 7, hum: { id: 'block', every: 4 },
    lamps: [{ at: [-0.45, 2.1, 0.2], colour: l.light, power: 7 }, { at: [-x + 0.8, 1.7, -z + 0.9], colour: l.light, power: 3.5, bare: true }, { at: [x - 0.8, 1.7, 0.6], colour: [0.5, 0.7, 1], power: 3, bare: true }],
    pieces: [
      { it: 'steel lockers', at: [-x + 0.55, -z + 0.25] }, { it: 'slatted bench', at: [-x + 0.27, 0.3], turn: 90 }, { it: 'bottle rack', at: [x - 0.27, z - 0.75], turn: -90 }, { it: 'zinc pail', at: [x - 0.35, -z + 0.35] }, { it: 'round steel stool', at: [x - 0.4, -0.5] }, { it: rug(l.cloth, 2.1, 1.5), at: [0.1, -0.45], thin: true },
      on(banner(l.cloth, 1.7, 1.1), 0.35, -z + 0.08, 1.2), on('long mirror', x - 0.04, -0.4, 0.95, -90), on('round clock', -x + 0.05, 0.3, 1.8, 90), on('extractor fan', x - 0.45, -z + 0.11, 1.9),
    ],
    lives: [{ at: [-0.95, -z + 0.75], turn: 35, does: 'stand', pose: 'hip', voice: l.voice ?? 'tiles', seed: l.seed ?? 97 }, { at: [-x + 0.3, 0.45], turn: 90, does: 'sit', seat: 0.45, voice: 'skewer', seed: (l.seed ?? 97) + 6, ...(l.guests && { hours: l.guests }) }],
    does: [{ id: 'do', at: [0.35, 0.2], word: 'Hit the bag', hands: { what: boxes, at: [0.35, 2.1, -0.55] }, coins: 14 }, talk(l, [-0.75, -z + 1.35]), { id: 'sit', at: [x - 0.4, -0.5], word: 'Get your breath back', sit: { up: 0.45, turn: -90 } }, find(l, [x - 0.8, z - 0.65], 'Look behind the bottles')],
  }; } },
  /** a bed, a stove, a wide window. He looks out */
  flat: { size: [4.4, 3.2, 2.6], plan: (l, w, d, h, pick) => { const x = w / 2, z = d / 2, t = l.taste ?? 'neat', night: RGB = [0.5, 0.66, 1]; return {
    taste: t, sign: 'peace', room: 3, hum: { id: 'thunder_far', every: 40 },
    lamps: [{ at: [0.5, 1.75, 0.1], colour: l.light, power: 5.5 }, { at: [-0.5, 1.5, -z + 0.6], colour: night, power: 5, bare: true }, { at: [-x + 0.7, 1.7, 0.8], colour: l.light, power: 3, bare: true }],
    pieces: [
      on(skyline(2, 1.45), -0.35, -z + 0.06, 0.75), { it: pick('brass bed with a wedding quilt', 'iron bed'), at: [x - 0.62, -z + 0.97], turn: 90 }, { it: t === 'poor' ? 'cloth wardrobe' : 'wardrobe with a mirror', at: [-x + 0.3, -z + 0.55], turn: 90 }, { it: pick('two rings on a tiled block', 'clay stove and wok'), at: [-x + 0.3, 0.15], turn: 90 }, { it: 'folding table', at: [0.45, -0.3] }, { it: 'wooden stool', at: [-0.35, -z + 0.75] }, { it: pick('television on a stand', 'round-shouldered fridge'), at: [x - 0.42, z - 0.45], turn: -90 },
      on(banner(l.cloth, 0.45, 1.5), -1.5, -z + 0.09, 0.85), on(banner(l.cloth, 0.45, 1.5), 0.85, -z + 0.09, 0.85), on('kettle', 0.6, -0.45, 0.75), on('photograph in a frame', 0.25, -0.1, 0.75, 15), on('tear-off calendar', -x + 0.03, 0.95, 1.4, 90),
    ],
    lives: [{ at: [x - 1.05, -z + 1.5], turn: -80, does: 'sit', seat: 0.5, voice: l.voice ?? 'granny', seed: l.seed ?? 83 }],
    does: [{ id: 'do', at: [-0.35, -z + 0.75], word: 'Look out', says: ['A thousand windows, and in one of them somebody who looks back.'], sit: { up: 0.45, turn: 180 } }, talk(l, [x - 1.1, 0.75]), find(l, [-0.35, 0.3], 'Turn the photograph over')],
  }; } },
  /** a long table under bolts of cloth, a coat that waits for its sleeve. He sews a seam */
  tailor: { size: [4.4, 3.2, 2.6], plan: (l, w, d) => { const x = w / 2, z = d / 2; return {
    taste: l.taste ?? 'trade', finish: 1, sign: 'tailor', room: 6, hum: { id: 'table_tap', every: 7 },
    lamps: [{ at: [-x + 1.5, 1.8, -z + 1.0], colour: l.light, power: 6.5 }, { at: [x - 0.9, 1.9, 0.5], colour: l.light, power: 4, bare: true }, { at: [-0.4, 1.8, 0.9], colour: l.light, power: 3, bare: true }],
    pieces: [
      { it: 'tailor’s cutting table', at: [-x + 1.15, -z + 0.95] }, { it: 'treadle sewing machine', at: [x - 0.32, -z + 1.1], turn: -90 }, { it: halfCoat(1), at: [x - 1.15, -z + 0.32] }, { it: 'clothes rail', at: [x - 0.27, z - 0.72], turn: -90 }, { it: 'wooden stool', at: [x - 0.95, -z + 1.1] },
      on(boltShelf(1.8), -x + 1.1, -z + 0.23, 1.6), on(patterns(1.3), -x + 0.05, 0.5, 1.1, 90), on(banner(l.cloth, 0.8, 1.3), x - 0.45, -z + 0.08, 1.05), on('sewing basket', -x + 0.5, -z + 0.8, 0.9), { it: rug(l.cloth, 1.3, 0.8), at: [0.2, 0.35], thin: true },
    ],
    lives: [{ at: [-x + 1.1, -z + 0.22], turn: 0, does: 'stand', pose: 'over', voice: l.voice ?? 'tiles', seed: l.seed ?? 21 }],
    does: [{ id: 'do', at: [-x + 1.5, -z + 1.85], word: 'Sew the last seam', hands: { what: stitches, at: [-x + 1.5, 0.9, -z + 1.15] }, coins: 14 }, talk(l, [-x + 0.7, -z + 1.85]), { id: 'sit', at: [x - 0.95, -z + 1.1], word: 'Sit for a fitting', sit: { up: 0.45, turn: 0 } }, find(l, [x - 0.9, z - 0.6], 'Feel in the coats')],
  }; } },
  /** an altar between two cloths, candles, somebody who keeps it. He lights a stick */
  shrine: { size: [3.8, 3.1, 2.6], plan: (l, w, d, h, pick) => { const x = w / 2, z = d / 2; return {
    taste: l.taste ?? 'old', finish: 1, sign: 'incense', tall: true, room: 4, hum: { id: 'bell', every: 26 },
    lamps: [{ at: [0, 1.3, -z + 0.95], colour: l.light, power: 6, bare: true }, { at: [-x + 0.5, 1.5, 0.3], colour: [1, 0.3, 0.12], power: 3, bare: true }, { at: [x - 0.5, 1.5, 0.3], colour: [1, 0.3, 0.12], power: 3, bare: true }],
    pieces: [
      { it: 'red altar cabinet', at: [0, -z + 0.22] }, { it: draped(1, 0.45, 0.7), at: [0, -z + 0.68] }, { it: 'stone bench', at: [-x + 0.27, 0.25], turn: 90 }, { it: pick('bamboo in an urn', 'broad leaves in a glazed pot'), at: [x - 0.25, -z + 0.25] }, { it: 'earth-god stone', at: [x - 0.22, 0.6], turn: -90 }, { it: 'bamboo stool', at: [-x + 0.5, -z + 0.6] },
      on(banner(l.cloth, 0.8, 1.7), -0.85, -z + 0.08, 0.75), on(banner(l.cloth, 0.8, 1.7), 0.85, -z + 0.08, 0.75), /* (the middle stays free for his hands) */ ...[-0.46, 0.46].map((u) => on(candles(0.3), u, -z + 0.55, 0.7)), on(candles(1.1, [0.6, 0.5, 0.33]), x - 0.12, -0.4, 1.1, -90), { it: rug(l.cloth, 0.9, 0.6), at: [0, -z + 1.35], thin: true }, on('hanging scroll', -x + 0.05, -0.75, 1, 90),
    ],
    lives: [{ at: [-x + 0.5, -z + 0.6], turn: 35, does: 'sit', seat: 0.45, ...(l.voice && { voice: l.voice }), seed: l.seed ?? 44 }],
    does: [{ id: 'do', at: [0, -z + 1.35], word: 'Light three sticks', hands: { what: sticks, at: [0, 0.7, -z + 0.72] }, coins: 10 }, talk(l, [-x + 1.0, -z + 1.2]), { id: 'sit', at: [-x + 0.35, 0.25], word: 'Sit a while', sit: { up: 0.45, turn: 90 } }, find(l, [x - 0.8, 0.6], 'Look behind the stone')],
  }; } },
  /** nest boxes on two walls, seed on the floor, a hatch to the sky. He opens one and holds what is in it */
  pigeons: { size: [4.2, 3.1, 2.5], plan: (l, w, d, h, pick) => { const x = w / 2, z = d / 2, sky: RGB = [0.5, 0.62, 0.95]; return {
    taste: l.taste ?? 'poor', finish: 1, sign: 'pigeons', room: 2, hum: { id: 'wings', every: 11 },
    lamps: [{ at: [0.1, 1.9, -0.1], colour: l.light, power: 6 }, { at: [x - 0.6, 1.7, -z + 1.2], colour: sky, power: 4, bare: true }, { at: [-x + 0.8, 1.6, 0.7], colour: l.light, power: 3, bare: true }],
    pieces: [
      { it: nests(2), at: [-x + 1.45, -z + 0.2] }, { it: nests(1.6), at: [-x + 0.2, 0.1], turn: 90 }, { it: 'rice sacks', at: [x - 0.37, z - 0.6], turn: -90 }, { it: pick('fruit crate', 'bottle crate'), at: [x - 0.95, -z + 0.45] }, { it: 'blue water drum', at: [x - 0.32, -z + 0.35] }, { it: 'plastic bucket and cloth', at: [0.75, -0.3] },
      on(windowOf(sky, 1.1, 1), x - 0.06, -0.2, 1.05, -90), on(banner(l.cloth, 0.7, 1.1), -x + 0.08, z - 0.4, 1.1, 90), on('tear-off calendar', x - 0.03, 0.85, 1.4, -90),
    ],
    lives: [{ at: [x - 0.95, -z + 0.45], turn: -20, does: 'sit', seat: 0.5, ...(l.voice && { voice: l.voice }), seed: l.seed ?? 52 }],
    does: [{ id: 'do', at: [-x + 1.5, -z + 0.85], word: 'Feed the grey one', hands: { what: feeds, at: [-x + 1.45, 1.52, -z + 0.22] }, coins: 10 }, talk(l, [x - 1.1, -z + 1.2]), { id: 'sit', at: [x - 0.85, z - 0.6], word: 'Sit on the sacks', sit: { up: 0.75, turn: -90 } }, find(l, [-x + 0.85, 0.75], 'Look into the lowest box')],
  }; } },
  /** a bench full of open sets, more on the shelf than will ever be fetched. He finds three voices */
  radio: { size: [4.2, 3.1, 2.5], plan: (l, w, d, h, pick) => { const x = w / 2, z = d / 2, green: RGB = [0.35, 1, 0.55]; return {
    taste: l.taste ?? 'trade', finish: 1, sign: 'electric', room: 7, hum: { id: 'neon_buzz', every: 8 },
    lamps: [{ at: [-x + 1.4, 1.65, -z + 1.0], colour: l.light, power: 6 }, { at: [x - 0.6, 1.3, -z + 0.9], colour: green, power: 2.4, bare: true }, { at: [0.2, 1.9, 0.6], colour: l.light, power: 3.6, bare: true }],
    pieces: [
      { it: 'mender’s bench', at: [-x + 1.3, -z + 0.95] }, { it: 'steel angle shelf', at: [x - 0.55, -z + 0.22] }, { it: pick('two sets, one working', 'television on a stand'), at: [x - 0.27, -0.2], turn: -90 }, { it: 'cable reel', at: [-x + 0.37, z - 0.75], turn: 90 }, { it: 'taped cartons', at: [x - 0.27, z - 0.45], turn: -90 }, { it: 'round steel stool', at: [x - 1.15, -z + 1.2] },
      on('radio', -x + 0.75, -z + 0.85, 0.85), on('radio', -x + 1.95, -z + 0.75, 0.85, -20), on('desk lamp', -x + 1.0, -z + 0.72, 0.85), on('switch board', -x + 1.3, -z + 0.11, 1.35), on(banner(l.cloth, 0.8, 0.9), -x + 0.08, -z + 0.9, 1.3, 90), on('telephone on the wall', x - 0.11, 0.55, 1.3, -90),
    ],
    lives: [{ at: [-x + 1.3, -z + 0.3], turn: 0, does: 'stand', pose: 'over', voice: l.voice ?? 'porter', seed: l.seed ?? 61 }],
    does: [{ id: 'do', at: [-x + 1.4, -z + 1.65], word: 'Try the dial', hands: { what: tunes, at: [-x + 1.4, 0.85, -z + 1.0] }, coins: 12 }, talk(l, [-x + 2.35, -z + 1.3]), { id: 'sit', at: [x - 1.15, -z + 1.2], word: 'Sit and listen', sit: { up: 0.45, turn: 120 } }, find(l, [-x + 0.95, z - 0.55], 'Look into the reel')],
  }; } },
  /** crates to the ceiling, a scale, one who writes and one who watches. He weighs what must not be asked about */
  store: { size: [4.4, 3.2, 2.6], plan: (l, w, d, h, pick) => { const x = w / 2, z = d / 2, dim: RGB = [0.25, 0.5, 0.6]; return {
    taste: l.taste ?? 'company', sign: 'pawn', tall: true, hidden: true, room: 5, hum: { id: 'rats', every: 14 },
    lamps: [{ at: [-0.3, 1.6, -0.55], colour: l.light, power: 6.5 }, { at: [x - 0.7, 1.7, -z + 0.9], colour: dim, power: 3.4, bare: true }, { at: [-x + 0.8, 1.7, 0.7], colour: dim, power: 3, bare: true }],
    pieces: [
      { it: 'a door on crates', at: [-0.3, -0.5] }, { it: 'round steel stool', at: [-0.3, -1.08] }, { it: 'tea chests', at: [-x + 0.45, -z + 0.3] }, { it: 'taped cartons', at: [-x + 1.3, -z + 0.3] }, { it: 'steel angle shelf', at: [x - 0.25, -z + 0.75], turn: -90 }, { it: 'rice sacks', at: [x - 1.1, -z + 0.4] }, { it: 'tea chests', at: [-x + 0.3, 0.05], turn: 90 }, { it: pick('oil drum', 'blue water drum'), at: [-x + 0.35, z - 0.5] }, { it: 'fruit crate', at: [x - 0.3, 0.0], turn: -90 }, { it: 'steel lockers', at: [x - 0.25, z - 0.6], turn: -90 },
      on('fish box with ice', -x + 0.5, -z + 0.3, 0.9), on('bottle crate', -x + 1.3, -z + 0.3, 0.9, 8), on('fruit crate', x - 1.1, -z + 0.35, 0.8), on(banner(l.cloth, 1.5, 0.6), 0.5, -z + 0.08, 1.85), on('cash tin and account book', -0.6, -0.55, 0.75),
    ],
    /* (sitting, so that his face is in the picture while one plays at his table: of a man who stood there one saw an apron) */ lives: [{ at: [-0.3, -1.08], turn: 0, does: 'sit', seat: 0.47, voice: l.voice ?? 'tiles', seed: l.seed ?? 90 }, { at: [-x + 1.0, 0.45], turn: 70, does: 'stand', pose: 'proud', voice: 'porter', seed: (l.seed ?? 90) + 12, ...(l.guests && { hours: l.guests }) }],
    does: [{ id: 'do', at: [-0.2, 0.1], word: 'Weigh three parcels', hands: { what: weighs, at: [-0.15, 0.75, -0.45] }, coins: 16 }, talk(l, [0.55, -0.35]), find(l, [x - 0.85, 0.2], 'Lift the lid of the crate')],
  }; } },
} satisfies Record<string, Kind>;
