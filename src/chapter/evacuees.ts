// The lower blocks leave Warm Row in two files. At the top of Pipe Gate
// they split between Kitchen Door and the passage through the Cut Flats.
// Coordinates follow V1's grade, then the level surfaces of Taiping Ward.
import type { Vec } from '../core/hook';
import { height, legs } from '../ground/atlas';
import type { Passer } from '../town/game';

type XZ = readonly [number, number];
const pipe = legs('V1')[0], water = legs('W1')[0], platform = legs('T4')[0];
const ages = [39, 65, 13, 26, 76, 48, 47, 15, 33, 69, 21, 56];
const side = (i: number) => i % 2 ? 1 : -1;

function flight(i: number): XZ[] {
  const k = i >> 1, north = side(i) < 0, z = -14.5 + side(i) * (1.69 + 0.18 * (k % 2));
  const x = -63.44 - k * 1.164 - (north ? 0.22 : 0);
  const row: XZ[] = [[x, z], [-58.7, z], [-25.47, z], [-21.35, z]];
  if (north) row.push([-19.351, -16.76], [-18.82, -20.6], [-18.82, -28.5],
    [-20.1, -31], [-21.2 - k % 2 * 1.38, -38.1 + k * 0.91]);
  else row.push([-16.38, -14.031], [6.91, -14.031], [7.86, -15.14], [7.86, -28.01],
    [8.09, -30.44], [6.88 + k % 2 * 1.54, -39.523 + k * 0.914]);
  return row;
}
const flights = ages.map((_, i) => flight(i));
const leave: XZ[] = [[47.5, 16.9], [50.25, 17.48], [55.389, 17.48], [56.94, 16.67],
  [56.94, 3.07], [57.98, 2.018], [69.94, 2.018], [74.3, 1.71], [75.14, 4.8]];

// Acted progress is measured with the save's clock. A checkpoint in the
// middle of a crossing preserves the spacing of the families and the gate.
function along(path: XZ[], seconds: number, speed: number, base: number) {
  let d = Math.max(0, seconds) * speed;
  for (let i = 1; i < path.length; i++) {
    const [a, b] = path[i - 1], dx = path[i][0] - a, dz = path[i][1] - b;
    const len = Math.hypot(dx, dz);
    if (d < len || i === path.length - 1) {
      const f = Math.min(1, d / len), x = a + dx * f, z = b + dz * f;
      const walking = seconds > 0 && f < 1;
      return { pos: { x, y: base, z }, facing: Math.atan2(dx, dz), walking, pace: walking ? speed : 0 };
    }
    d -= len;
  }
  throw new Error('Expected an evacuation route');
}

function family(i: number, seconds: number, hero: Vec): Passer {
  const k = i >> 1, start = k * 0.179 + (i % 2) * 0.147;
  const actor = along(flights[i], seconds - start, 2.979 - k * 0.133, 0);
  const p = actor.pos;
  const onStair = p.z >= pipe.floor[2] && p.z <= pipe.floor[3];
  p.y = onStair ? height(pipe, p.x, p.z) : pipe.y[1];
  if (onStair && p.x > pipe.floor[0] && p.x < pipe.floor[1]) {
    // Keep the walking pose above the step nosings at mid-stride.
    p.y += Math.min(0.115, (p.x - pipe.floor[0]) * 0.35, (pipe.floor[1] - p.x) * 0.35);
  }
  const waiting = !actor.walking && seconds <= start;
  const age = ages[i], worker = [1, 4, 5, 10].includes(i);
  const person: Passer = {
    ...actor, person: { id: 'lower-row-' + i }, plain: true, age, sex: (i + k) % 2,
    job: worker ? 'carry' : waiting && i === 0 ? 'wave' : waiting && i === 6 ? 'point' : undefined,
  };
  if (waiting) {
    person.facing += side(i) * 0.407;
    if (Math.hypot(hero.x - p.x, hero.z - p.z) < 6.4) person.look = { x: hero.x, y: hero.y + 1.47, z: hero.z };
  } else if (!actor.walking) person.facing = Math.PI * (k % 2 ? -0.4 : 0.41);
  return person;
}

// The front and middle doors are for the block residents. Keep the rear
// platform and the PA approach free for the courier throughout the finale.
function waiting(i: number): Passer {
  const k = i >> 1, x = (i % 2 ? 36.18 : 45.284) + (k % 2) * 0.912;
  const z = 9.81 + Math.floor(k / 2) * 1.192 + (k % 2) * 0.478;
  return { person: { id: 'lower-row-' + i }, plain: true, sex: (i + k) % 2, age: ages[i],
    pos: { x, y: height(platform, x, z), z }, facing: Math.PI - side(i) * 0.361, walking: false,
    job: [1, 4, 5, 10].includes(i) ? 'carry' : k === 2 ? 'wave' : undefined };
}

export function evacuees(pursuit: boolean, elapsed: number, leg: number, hero: Vec): Passer[] {
  if (pursuit) {
    if (leg > 1 || elapsed > 16) return [];
    const actor = along(leave, elapsed - 0.27, 3.531, water.y[0]);
    if (elapsed < 0.271) actor.facing = -Math.PI / 2;
    return [{ ...actor, person: { id: 'ma' } }];
  }
  if (leg >= 5) return ages.map((_, i) => waiting(i));
  if (leg >= 2 && elapsed > 42) return [];
  return ages.map((_, i) => family(i, elapsed, hero));
}
