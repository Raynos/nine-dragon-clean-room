// What they say on Coffin Row when he climbs through their homes: whoever has supper, whoever mends, whoever is asleep. Nobody has a name, nothing is voiced, nothing here is
// story. Each time he comes through somebody says the next thing, and nobody says the same twice running.
import { HOMES, onTheWay } from './climb';

/** by home, from the lowest up */
export const REMARKS: readonly (readonly string[])[] = [
  ['Mind the soup.', 'Shoes.', 'There is a stair, you know.', 'You again. Sit or climb.', 'That is my bed you are standing on.', 'Other foot. That is the rice.'],
  ['Pins on the floor. Do not stop.', 'If you are going up, take her the thread.', 'Not the blue cloth. Step on the red.', 'Your sleeve is torn. Come back slowly.', 'Third one tonight.'],
  ['It is my night. Your day is outside.', 'Quietly. I have only just shut my eyes.', 'The chest holds. The lid complains.', 'Up and out. And let the cold stay there.', 'I was dreaming of a door.'],
];
/** which home he is in, at a place in the bay's own frame; null: in none */
export function homeAt(x: number, y: number, z: number): number | null {
  if (!onTheWay(x, y, z)) return null; const i = HOMES.findIndex(({ box: b }) => x > b.x[0] && x < b.x[1] && y > b.y[0] - .1 && y < b.y[1] - .6 && z > b.z[0] && z < b.z[1]); return i < 0 ? null : i;
}
/** Who speaks next. `at` once a tick with the home he is in; gives a remark the moment he has come into another one */
export class Remarks {
  private was: number | null = null; private quiet = 0; private readonly next: number[];
  /** `first`: with which line of each home it begins, so that not every evening opens with the soup */
  constructor(first = 0) { this.next = REMARKS.map((all) => first % all.length); }
  at(home: number | null, dt: number): string | null {
    this.quiet -= dt; if (home === null || home === this.was) return null; this.was = home;
    // (whoever climbs back and forth over an edge is not talked to each time)
    if (this.quiet > 0) return null; this.quiet = 2.5; const all = REMARKS[home]!, n = this.next[home]!; this.next[home] = (n + 1) % all.length; return all[n]!;
  }
  /** he has been away: whoever he meets first speaks again */ left(): void { this.was = null; }
}
