/**
 * How much air stands over each street: canyons and tight lanes by turns.
 *
 * `open` is the height in metres from the paving to the first roof. From 25 m a street is a canyon; from 40 m
 * a hero street, whose walls go up out of sight. `gap` is the width from wall to wall above the shop fronts
 * (SHOP metres up): the roofs of the shops make a terrace down each side. A street that is not listed here is
 * a tight lane, 5 to 8 m high, so that the tall ones land.
 */

/** Height of the shop fronts under a canyon's wide part: two storeys. */
export const SHOP = 7;
export const CANYON = 25;
export const HERO = 40;
/** No canyon is wider than a Well may be. */
const WIDEST = 24;

const OPEN: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  // ---- Heights: the sky, or the garden decks above
  'spire-foot': { 'lip-walk': 60, 'under-lip': 10, 'astronomers-stair': 40, 'west-lip': 60, 'glass-mile': 50 },
  'cloud-terrace': { 'garden-walk': 45, 'glasshouse-path': 30, 'stepping-gardens': 40, 'east-walk': 40, 'south-gardens': 45, 'cloud-steps': 12 },
  'the-balance': { 'lobby-ring': 32, 'north-gallery': 48, 'gold-walk': 45, 'gondola-walk': 26, 'counting-house': 28, 'clerks-terrace': 12 },
  // ---- Roofs: open over the villages, with the rich towers' undersides far up
  'kite-village': { 'kite-ring': 45, 'string-steps': 30, 'far-lofts': 35, 'swallow-lane': 12, 'loft-lane': 8 },
  'tea-terraces': { 'terrace-stair': 45, 'west-terraces': 45, 'lower-tea': 26, 'eave-lane': 14, 'upper-tea': 20 },
  'water-tower-village': { 'tank-ring': 40, 'tank-street': 45, 'rain-tanks': 28, 'high-tanks': 40, 'north-lane': 26 },
  // ---- Roads
  'dragon-gate-square': {
    'east-road': 10, 'rim-balcony': 40, 'toll-lane': 30, 'rim-row': 45, 'arcade-east': 28, 'awning-walk': 28, 'dyers-row': 30, 'bridge-foot': 20,
  },
  'through-tower-station': {
    'north-road': 55, 'tower-stair': 30, 'freight-lane': 30, 'viaduct-lane': 34, 'roof-stair': 12, 'customs-bridge': 20,
  },
  'west-market': {
    'gate-road': 60, 'hawkers-lane': 25, roofs: 35, 'wholesale-row': 30, 'arcade-west': 28, 'awning-roofs': 28, 'viaduct-street': 48, 'station-way': 12,
  },
  'eighteen-steps': {
    'south-road': 60, 'steps-up': 45, 'steps-down': 60, 'back-steps': 28, 'funicular-walk': 30, 'dyers-stair': 45, 'tinkers-landing': 18,
  },
  // ---- Maze
  'pear-garden': { 'opera-street': 45, 'wall-stair': 26, 'lift-way': 30, 'rehearsal-row': 28, 'costume-lane': 9, 'mask-lane': 10 },
  'taiping-ward': { 'noodle-street': 42, 'dripping-row': 28, 'pipe-mouth': 25, 'laundry-lane': 12 },
  'dragon-vein': { 'trunk-street': 28, 'gas-main': 42, 'condenser-row': 26, 'family-ledge': 9 },
  'hanging-wall': { 'low-lanes': 28, 'scaffold-street': 35, 'rim-walk': 45, 'top-lane': 25, 'coffin-lane': 12 },
  // ---- Old Streets: one tall street to a District at most
  'sparrow-town': { 'parlour-street': 26, 'tile-helix': 12, 'bookies-row': 14 },
  'temple-street': { 'temple-street': 38, 'incense-steps': 14, 'wick-makers': 12 },
  'coffin-row': { 'coffin-street': 26, 'joss-mill-lane': 14 },
  'black-lotus': { 'clinic-row': 22, 'lowest-ledge': 30 },
  // ---- Metro: halls
  'ghost-station': { 'platform-west': 14, 'platform-east': 14, depot: 20, 'dead-market': 12 },
  'furnace-ward': { 'foundry-row': 20, 'casting-row': 24, 'the-pour': 14 },
  'pump-cathedral': { aisle: 32, 'flywheel-stair': 25, 'boiler-row': 14 },
  // ---- Floor: the city's whole weight, close overhead
  'throats-foot': { gallery: 10, 'spoil-lane': 12 },
  'pile-forest': { 'ossuary-loop': 20, 'pile-walk': 14, 'bone-lane': 14 },
  'fort-ward': { 'engine-court': 26, 'hall-of-jacks': 14, outworks: 14 },
};

export function openOver(id: string, width: number): { open: number; gap: number } {
  const [district, street] = id.split('/');
  const open = OPEN[district]?.[street] ?? Math.min(8, 3.5 + width * 0.6);
  return { open, gap: gapFor(open, width) };
}
export const gapFor = (open: number, width: number): number => Math.min(WIDEST, open >= HERO ? width + 9 : open >= CANYON ? width + 5 : width);

/** Streets named above that do not exist: a test keeps this empty. */
export const listed = (): string[] => Object.entries(OPEN).flatMap(([d, s]) => Object.keys(s).map((k) => `${d}/${k}`));
