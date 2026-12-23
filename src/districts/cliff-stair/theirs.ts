// What of the plain pieces that Kitchen Line draws anew (its bodies.json) belongs to the public stair, and is drawn by it: all its flights and railings, and the homes on it with what stands on their landings.
import covers from './covers.json';
import told from './stair.json';

type Row = readonly number[];
const [{ min, max }] = covers as [(typeof covers)[number]], SMALL = .08, TURN = -138.584, key = (x: number, y: number, z: number): string => `${Math.round(x * 5)} ${Math.round(y * 5)} ${Math.round(z * 5)}`;
const half = ([ax, ay, az, bx, by, bz]: Row): [number, number, number] => [(ax! + bx!) / 2, (ay! + by!) / 2, (az! + bz!) / 2];
/** (a middle on the edge between two keys stands under both) */
const HAS = new Set([...(told.boxes as number[][]).map(([x, y, z]) => [x, y, z] as [number, number, number]), ...[...(told.beams as number[][]), ...(told.rods as number[][])].map(half)].flatMap(([x, y, z]) => [-SMALL, SMALL].flatMap((a) => [-SMALL, SMALL].flatMap((b) => [-SMALL, SMALL].map((c) => key(x + a, y + b, z + c))))));
/** `row` as in bodies.json: a bar has its two ends, all else its middle, its size and its turn */
export function stairs(row: Row): boolean {
  const [x, y, z] = row[0] === 4 ? half(row.slice(1)) : [row[1]!, row[2]!, row[3]!]; if (x < min.x || x > max.x || y < min.y || y > max.y || z < min.z || z > max.z) return false;
  const off = Math.abs((((row[7] ?? 0) - TURN) % 90 + 135) % 90 - 45); return HAS.has(key(x, y, z)) || (row[0] !== 4 && off < .1);
}
