// What stands or goes where one looks first, and was therefore placed by hand and not by the dice (./bake.ts takes it as it is). Metres in the city's own axes, angles in degrees.
type P = readonly [number, number, number];

/** The ring street over The Well's drop, where he comes out of the lift: quiet, for people and rooms carry it. Two edges that drip, one fan before a lit pane, steam out of a grating, a cat that likes it there */
export const STREET = {
  drips: [[33.72, 198.62, -15.9, 2.6], [30.4, 198.64, -20.3, 2.6]],
  /** x, y, z on the wall, which way it looks, how large */ fans: [[25.13, 200.11, -26.95, 321, 1.4]],
  /** x, the floor, z, how high it rises */ grates: [[28.9, 196, -21.6, 3.4]],
  /** x, the floor, z, x, z (the same place twice: it sits there), and its fur (2 and up: `movers.ts`) */ cats: [[34.6, 196, -15, 34.6, -15, 4]],
  /** from where to where a small drone goes now and then: down the street, 15 m and more from whoever steps out of the lift */ couriers: [[[10, 199.8, -32], [28, 199.8, -22.5]]] as readonly (readonly [P, P])[],
} as const;
/** Two of the great screens stand where one sees them from the stair over The Well's drop: one across, at the height of one's eyes, and one lower on the right, over the shops. Neither before a lit window nor behind the craft's way.
 *  As in ./rows.ts: tenths of a metre, which way it looks, width, height, film, and how far it stands off its wall */
export const SCREENS: readonly (readonly number[])[] = [[-70, 1301, -315, 0, 80, 50, 2, 15], [300, 1113, -190, -51, 60, 38, 1, 10]];
/** The large craft that crosses over the great arch, as one sees it from the square: from the right to the left, slowly, and out of sight round again. The corners of its round; it goes off from the first (`movers.ts`, on a word) */
export const ARCH: readonly P[] = [[40, 298, 69], [0, 298, 68], [-50, 298, 70], [-100, 300, 72], [-112, 318, 40], [-60, 336, 10], [10, 338, 0], [70, 332, 20], [72, 312, 52]];
/** where the title is seen from, and m round it in which no drone passes: it would fill the picture */ export const TITLE = { at: [-11.2, 250.6, 124.2] as P, free: 16 };
/** where nothing of ours may stand: the paving the title is seen from, with the view along it */
export const FREE = [{ min: { x: -24, y: 248, z: 82 }, max: { x: 3, y: 257, z: 138 } }, /* and the ring street before whoever steps out of the lift: there only what is set by hand above */ { min: { x: 18, y: 194, z: -34 }, max: { x: 38, y: 206, z: -4 } }] as const;
/** Where hot metal runs: no cat sits there */
export const HOT = [
  /* slag-heap */ { min: { x: -126.4, y: 62, z: 156 }, max: { x: -98, y: 98, z: 199 } },
  /* slag-road */ { min: { x: -178, y: 62, z: 49 }, max: { x: -78, y: 73, z: 104 } },
  /* foundry */ { min: { x: -92, y: 63, z: 74 }, max: { x: -46, y: 85, z: 172 } },
  /* foundry-rolls */ { min: { x: -124, y: 63, z: 157 }, max: { x: -66, y: 85, z: 222 } },
  /* casting-floor */ { min: { x: -136.4, y: 62, z: 49.6 }, max: { x: -109.8, y: 79, z: 72 } },
  /* pot-line */ { min: { x: -145.2, y: 62, z: 78.6 }, max: { x: -79, y: 77, z: 156 } },
] as const;
