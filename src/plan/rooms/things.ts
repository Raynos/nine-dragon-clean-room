// The shared furniture by name: width, depth and height in metres. Only sizes: what a thing looks like is the look rows' (L23), and
// a new object is a line here. Low things (0.9 m and under) go along the walls; tall ones in corners, where the camera is not.
export const THINGS: Record<string, readonly [wide: number, deep: number, high: number]> = {
  altar: [.6, .4, 1.4], basin: [.5, .4, .85], bed: [1.9, 1.2, .5], bench: [1.6, .7, .85], 'bench seat': [1.6, .5, .8], board: [1.8, .2, 1.8], boxes: [.8, .5, .9], bucket: [.35, .35, .4],
  bunk: [2, .9, 1.7], cabinet: [.9, .45, 1.6], chair: [.7, 1.6, 1.3], counter: [1.6, .6, 1], crate: [.6, .5, .5], cutting: [2, 1, .9], desk: [.9, .5, .75], drum: [.6, .6, .9], fan: [.4, .4, 1.2],
  fridge: [.6, .6, 1.5], lathe: [1.4, .7, 1.3], lockers: [1, .45, 1.8], plant: [.4, .4, 1], press: [1.6, .9, 1.8], rack: [1.2, .5, 1.9], rail: [1.4, .5, 1.6], sacks: [.9, .7, .8], sewing: [1.1, .6, 1.1],
  shelf: [1, .4, 1.9], sink: [.8, .5, .9], steel: [1.6, .7, .9], stool: [.35, .35, .45], stove: [1.2, .55, .9], table: [.9, .9, .75], toilet: [.45, .65, .8], tv: [.8, .5, 1.1], urn: [.5, .5, .8],
  vat: [.9, .9, 1], wardrobe: [1, .55, 1.9],
};
