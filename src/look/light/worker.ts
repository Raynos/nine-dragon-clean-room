// The light's own thread: it holds the boxes and the lamps, bakes the two grids and works out what each lamp can see.
import { Baker, type Block, type Steps, type Sun } from './bake';
import { Boxes } from './boxes';
import { Askews, lookRound } from './round';
import { readWalls } from './wall-changes';
import { roofsRound } from './roofs';
import { LAMP } from './bake';
import { First, shelf } from './first';

/** `aside`: on a phone this thread also does what a second one does on a computer, the short questions: shade maps and rain. They have a list of lamps of their own here, as they have there, and are answered between two pieces of a bake */
export type Ask = { aside?: boolean } & (
  /* (`boxes` left out: the walls it was last told aside. On a phone the 26 MB of them go to this thread once and not three times) */
  | { do: 'open'; /** the number of this list of lamps, which goes with every answer about it */ age: number; fine: Block; coarse: Block; boxes?: Float32Array; reuse?: Int32Array; lamps: Float32Array; /** no grids here: only shade maps and rain */ quick?: boolean }
  | { /** the walls that stand askew, as they are (round.ts, `askews`): for the shade maps alone, so only whoever makes those gets them, after each list of boxes */ do: 'askew'; walls: Float32Array }
  | { do: 'boxes'; boxes?: Float32Array; /** the space that changed: low x, y, z, high x, y, z */ where: readonly number[] }
  | { do: 'bake'; which: 'fine' | 'coarse'; low: [number, number, number]; power: Float32Array; sun: Sun; /** by lamp, 0 to 1: put out by daylight */ burns: Float32Array }
  | { do: 'round'; lamps: number[]; /** where each is now, x, y, z after x, y, z: somebody may have carried it on */ at: number[] }
  /** a carried lamp was put down here: it is in the grids again from the next bake on */
  | { do: 'set'; lamp: number; at: readonly [number, number, number] }
  /** he sees the game (or a cover again): from now on this thread rests between pieces of its work, or does not */
  | { do: 'rests'; on: boolean }
  /** what keeps the rain off and is no wall to the light: roofs of cloth and tin that are only drawn */
  | { do: 'covers'; boxes: Float32Array }
  | { do: 'roofs'; at: [number, number, number]; lean: [number, number] });

let age = 0, covers: Boxes | null = null, askew: Askews | undefined, boxes: Boxes, lamps: Float32Array, fine: Baker | null = null, coarse: Baker | null = null;
const round = new Map<number, Float32Array>();
/** ms of work, and of sleep after it, while he plays. Without a rest this thread was busy through nearly all of his first lap in the Night Market, and the page made 68 pictures a second there and not 72 (24 December 2026, the middle of three laps each) */
const WORKS = 4, SLEEPS = 12; let rests = false, since = 0;
const goes = async <T>(work: Steps<T>): Promise<T> => { since = performance.now(); for (;;) { const r = work.next(); if (r.done) return r.value; if (rests && performance.now() - since > WORKS) { await new Promise((done) => { setTimeout(done, SLEEPS); }); since = performance.now(); } } };
let walls: Float32Array;
/* (on the dev server the script's name says nothing about what is in it) */ const first = new First(import.meta.env.PROD ? shelf() : null, self.location.href, undefined, goes);
const send = (m: unknown, give: Transferable[] = []): void => (postMessage as (m: unknown, t: Transferable[]) => void)(m, give);

/** what is asked is done in its order, also while the store is being asked */
let line: Promise<void> | null = null;
const side: { age: number; askew?: Askews; boxes: Boxes | null; covers: Boxes | null; lamps: Float32Array; readonly round: Map<number, Float32Array> } = { age: 0, boxes: null, covers: null, lamps: new Float32Array(0), round: new Map() };
/** The walls, with their index: 18 MB for the city. Both ask about the same ones, and share them */
const walled = (at: Float32Array | undefined, had: Boxes | null | undefined): Boxes => (!at ? had! : had && had.at.length === at.length && had.at.every((n, i) => n === at[i]) ? had : new Boxes(at));
function opened(q: Ask & { do: 'open' }, own: Boxes | null | undefined, other: Boxes | null | undefined): Boxes {
  const at = q.boxes && readWalls(q.boxes, q.reuse, own?.at);
  return own && at === own.at ? own : walled(at, other);
}
function aside(q: Ask): void {
  if (q.do === 'open') { side.age = q.age; side.boxes = opened(q, side.boxes, boxes); side.lamps = q.lamps; side.round.clear(); }
  else if (q.do === 'boxes') { side.boxes = walled(q.boxes, boxes); touched(side.round, side.lamps, q.where); }
  else if (q.do === 'askew') { side.askew = new Askews(q.walls); side.round.clear(); }
  else if (q.do === 'covers') side.covers = new Boxes(q.boxes);
  else if (q.do === 'roofs') sendsRoofs(q, side.boxes!, side.covers);
  else if (q.do === 'set') { side.lamps.set(q.at, q.lamp * LAMP); side.round.delete(q.lamp); }
  else if (q.do === 'round') sendsRound(q, side.boxes!, side.lamps, side.round, side.age, side.askew);
}
onmessage = ({ data: q }: MessageEvent<Ask>): void => { if (q.aside) { aside(q); return; } /* (heard at once, in the middle of a bake too) */ if (q.do === 'rests') { rests = q.on; return; } if (line || q.do === 'bake') { const mine: Promise<void> = (line ?? Promise.resolve()).then(() => does(q)).catch(breaks).then(() => { if (line === mine) line = null; }); line = mine; } else does(q).catch(breaks); };
/** (a fault shows as the thread's own, and what was asked after it still gets its turn) */
const breaks = (e: unknown): void => { setTimeout(() => { throw e; }); };

async function does(q: Ask): Promise<void> {
  if (q.do === 'open') { age = q.age; boxes = opened(q, boxes, side.boxes); walls = boxes.at; lamps = q.lamps; round.clear(); if (q.quick) return; /* (the wide grid of the list before stays: the near one is made first and takes its sky from it) */ if (coarse && fine) { coarse.stand(boxes); fine.stand(boxes); } else { coarse = new Baker(q.coarse, boxes, round); fine = new Baker(q.fine, boxes, round, coarse); } }
  else if (q.do === 'boxes') {
    boxes = walled(q.boxes, side.boxes); walls = boxes.at; fine?.stand(boxes); coarse?.stand(boxes); touched(round, lamps, q.where);
  } else if (q.do === 'bake') { const b = await first.of(q, age, walls, lamps, coarse!, fine!); send({ did: 'bake', age, which: q.which, ...b }, [b.lamps.buffer, b.bounce.buffer, b.way.buffer]); }
  else if (q.do === 'roofs') sendsRoofs(q, boxes, covers);
  else if (q.do === 'askew') { askew = new Askews(q.walls); round.clear(); }
  else if (q.do === 'covers') covers = new Boxes(q.boxes);
  else if (q.do === 'set') { lamps.set(q.at, q.lamp * LAMP); round.delete(q.lamp); }
  else if (q.do === 'round') sendsRound(q, boxes, lamps, round, age, askew);
}
/** something was built or fell there (low x, y, z, high x, y, z): the lamps that reach it are looked round again */
function touched(round: Map<number, Float32Array>, lamps: Float32Array, w: readonly number[]): void { for (const n of [...round.keys()]) { const o = n * LAMP, r = lamps[o + 3]; if ([0, 1, 2].every((a) => lamps[o + a] + r >= w[a] && lamps[o + a] - r <= w[a + 3])) round.delete(n); } }
function sendsRoofs(q: Ask & { do: 'roofs' }, boxes: Boxes, covers: Boxes | null): void { const m = roofsRound(covers ? [boxes, covers] : boxes, ...q.at, q.lean); send({ did: 'roofs', ...m }, [m.land.buffer, m.spare.buffer, m.drips.buffer]); }
function sendsRound(q: Ask & { do: 'round' }, boxes: Boxes, lamps: Float32Array, round: Map<number, Float32Array>, age: number, askew?: Askews): void {
  for (const [i, n] of q.lamps.entries()) {
    const o = n * LAMP; if ([0, 1, 2].some((a) => Math.abs(lamps[o + a] - q.at[i * 3 + a]) > 1e-3)) { lamps.set(q.at.slice(i * 3, i * 3 + 3), o); round.delete(n); } let map = round.get(n); if (!map) round.set(n, (map = lookRound(boxes, lamps[o], lamps[o + 1], lamps[o + 2], lamps[o + 3], askew))); send({ did: 'round', age, lamp: n, map: map.slice() });
  }
}
