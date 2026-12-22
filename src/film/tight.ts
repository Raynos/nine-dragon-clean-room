// Where two people talk with hardly any room: for the talk camera's tests (tests/steady) and its page (pages/tight).
/** ten places with hardly room for two people and a camera: walls (x, y, z and half sizes, the floor at 0), where he stands and where they do */
export const TIGHT: Record<string, { walls: number[][]; him: [number, number]; them: [number, number][] }> = {
  'a passage 1.2 m wide': { walls: [[-0.8, 1.5, 0, 0.2, 1.5, 9], [0.8, 1.5, 0, 0.2, 1.5, 9]], him: [0, 1], them: [[0, -0.6]] },
  'across a passage': { walls: [[-1.2, 1.5, 0, 0.2, 1.5, 9], [1.2, 1.5, 0, 0.2, 1.5, 9]], him: [-0.6, 0], them: [[0.65, 0.2]] },
  'a lift, 1.6 m square': { walls: [[-1, 1.3, 0, 0.2, 1.3, 1.2], [1, 1.3, 0, 0.2, 1.3, 1.2], [0, 1.3, -1, 1.2, 1.3, 0.2], [0, 1.3, 1, 1.2, 1.3, 0.2], [0, 2.7, 0, 1.2, 0.1, 1.2]], him: [0.4, 0.45], them: [[-0.4, -0.45]] },
  'over a counter': { walls: [[0, 0.5, 0, 1.6, 0.5, 0.3], [0, 1.5, -1.8, 1.6, 1.5, 0.2], [-1.8, 1.5, -0.6, 0.2, 1.5, 1.4], [1.8, 1.5, -0.6, 0.2, 1.5, 1.4], [0, 1.5, 2, 3, 1.5, 0.2]], him: [0, 0.8], them: [[0, -0.9]] },
  'his back in a corner': { walls: [[0.7, 1.5, 0, 0.2, 1.5, 4], [0, 1.5, 0.75, 4, 1.5, 0.2]], him: [0.1, 0.15], them: [[-1, -1.2]] },
  'their back in a corner': { walls: [[-0.7, 1.5, 0, 0.2, 1.5, 4], [0, 1.5, -0.75, 4, 1.5, 0.2]], him: [1.1, 1.3], them: [[-0.1, -0.15]] },
  'under a low roof': { walls: [[0, 2.15, 0, 6, 0.1, 6], [-1.5, 1, 0, 0.2, 1, 6]], him: [0, 0.8], them: [[0, -0.8]] },
  'in a doorway': { walls: [[-2.6, 1.5, 0, 2, 1.5, 0.15], [2.6, 1.5, 0, 2, 1.5, 0.15], [0, 2.6, 0, 0.6, 0.5, 0.15]], him: [0, 0.9], them: [[0, -0.9]] },
  'between two, in a room 2.4 m square': { walls: [[-1.4, 1.4, 0, 0.2, 1.4, 1.6], [1.4, 1.4, 0, 0.2, 1.4, 1.6], [0, 1.4, -1.4, 1.6, 1.4, 0.2], [0, 1.4, 1.4, 1.6, 1.4, 0.2]], him: [0, 0.7], them: [[-0.8, -0.7], [0.8, -0.6]] },
  'between two, one behind him, among posts': { walls: [[-1.1, 1.5, 0.6, 0.15, 1.5, 0.15], [1.1, 1.5, -0.6, 0.15, 1.5, 0.15], [0.9, 1.5, 1.5, 0.15, 1.5, 0.15], [-2, 1.5, 0, 0.2, 1.5, 5]], him: [0, 0], them: [[0.1, -1.5], [-0.3, 1.6]] },
};
