// A room sheet: one place somebody drew, as short text. The plan is letters on a grid of about 1 m, a letter for each space, and
// every object is put where it stands. check.ts refuses a sheet that does not work; solids.ts builds its walls; walk.ts walks it.
//
//   letters   a space. Two letters side by side have a wall between them, and only a door goes through it
//   #         solid: a wall as thick as you like, or no part of the room
//   .         on an upper plan: no floor here, open to the one below
//
// Places on the plan are metres from its top left corner: x along the building's bays i, z along its bays k.

export type Job = 'route' | 'fight' | 'shop' | 'home' | 'secret';
export const JOBS: readonly Job[] = ['route', 'fight', 'shop', 'home', 'secret'];
/** what a room may give. A sheet says which, and what: 'gear: a coat of oiled silk' */
export const GIFTS = ['route', 'view', 'fight', 'gear', 'person', 'secret', 'rest', 'tool'] as const;

export interface Door {
  /** 'Aa x3 6.2-7.4': from space A to space a, in the line x = 3, from z 6.2 to 7.4. 'A z0 3-5.4' with `to`: out of the room */
  at: string; /** 'street:<street>', or another sheet, which must have the same door */ to?: string; /** 2.5 m */ high?: number; /** which of its plans: 0 is the lowest */ floor?: number;
}
/** `up`: heights in storeys over the lowest floor */
export interface Flight { from: [x: number, z: number]; to: [x: number, z: number]; wide: number; up: [from: number, to: number] }
export interface Landing { box: [x0: number, z0: number, x1: number, z1: number]; up: number }

export interface Sheet {
  /** never renamed once the game is out: saves go by it */ id: string;
  /** whole bays of one building, so that a piece that falls takes its walls and tables along */ in: string; storey: number; bays: [i0: number, k0: number, i1: number, k1: number];
  /** one plan a storey, the lowest first */ plan: string[]; doors: Door[]; flights?: Flight[]; landings?: Landing[];
  job: Job; also?: Job;
  /** who may fight here, and in which space. A home that can turn into a fight says so */ foes?: { how: 'one' | 'group' | 'boss'; in: string };
  who: string; /** 'stove 3.7 .35; bed 1.05 .7 e': the thing, where its middle is, 'e' when turned a quarter, '+1' on the next plan up */ things: string;
  /** what you remember afterwards */ one: string; gives: string; /** what the people do when you walk in */ enter: string; /** the light, sound or sign that says it is open */ outside: string;
}

export interface Way { a: string; b: string; /** the wall: x = line, or z = line */ ax: 'x' | 'z'; line: number; lo: number; hi: number; high: number; floor: number; to?: string }
/** null when it cannot be read */
export function way(d: Door): Way | null {
  const m = /^([A-Za-z])([A-Za-z]?) ([xz])(\d+(?:\.\d+)?) (\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)$/.exec(d.at); if (!m || !m[2] !== !!d.to || Number(m[6]) <= Number(m[5])) return null;
  return { a: m[1], b: m[2], ax: m[3] as 'x' | 'z', line: Number(m[4]), lo: Number(m[5]), hi: Number(m[6]), high: d.high ?? 2.5, floor: d.floor ?? 0, to: d.to };
}
export interface Thing { name: string; x: number; z: number; /** half sizes along the plan */ hx: number; hz: number; high: number; turned: boolean; floor: number }
export function things(text: string, sizes: Record<string, readonly number[]>): { all: Thing[]; bad: string[] } {
  const all: Thing[] = [], bad: string[] = [];
  for (const t of text.split(';').map((q) => q.trim()).filter(Boolean)) {
    const m = /^([a-z ]+?) (-?[\d.]+) (-?[\d.]+)( e)?(?: \+(\d))?$/.exec(t), size = m && Object.hasOwn(sizes, m[1]) ? sizes[m[1]] : undefined; if (!m || !size) { bad.push(t); continue; }
    const e = !!m[4]; all.push({ name: m[1], x: Number(m[2]), z: Number(m[3]), hx: size[e ? 1 : 0] / 2, hz: size[e ? 0 : 1] / 2, high: size[2], turned: e, floor: Number(m[5] ?? 0) });
  }
  return { all, bad };
}
