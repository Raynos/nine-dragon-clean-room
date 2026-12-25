// What moves in the city by itself, as ./bake.ts lays it out and ./moving.ts draws it. Lengths in tenths of a metre in the city's own axes, angles in degrees.
export interface Rows {
  /** the city it was laid out for */ city: string;
  /** From where a drone picks up to where it sets down: 1 or 0 for each of the two ends (a pad on a roof, or before a window), then x, y, z of 24 points */ drones: number[][];
  /** x, y, z of points of a round, closed */ crafts: number[][]; /** smaller craft, for narrower air */ barges: number[][]; /** the large one over the great arch before the square: not closed */ arch: number[][]; /** a large slow one in the drop, from one mooring to the other: not closed */ grand: number[][]; /** for each barge and then the large one, at each of its points: how far the wall is on its left and on its right (0: none near), which their lamps light */ sides: number[][]; patrols: number[][]; /** along a street over everybody's head, from door to door, for small drones: 16 points */ couriers: number[][]; flocks: number[][];
  /** x, z, lowest and highest, which way its wall looks, 1: its boom is on a wall, 0: its mast stands on an edge */ hoists: number[][];
  /** x, y, z on the wall, which way it looks, size; 1: there is light behind it */ fans: number[][];
  /** x, y, z, how high it rises, 0 to 100: its own number; 1: out of a grating in the floor */ smokes: number[][];
  /** from wall to wall: x, y, z, x, y, z */ washing: number[][];
  /** x, y, z of the ceiling, and its cord */ lamps: number[][];
  /** x, y, z of the edge, and how far it falls */ drips: number[][];
  /** the same, and which way its wall looks */ falls: number[][];
  /** x, y (in centimetres), z, x, z along the foot of a wall; 1: a cat */ beasts: number[][];
  sparks: number[][];
  /** x, y, z, which way it looks, width, height, which film, how far it stands off its wall on its arms */ screens: number[][];
}
