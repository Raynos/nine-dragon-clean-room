// Mission 7, Six Hundred and Eleven: what the page plays for each of its beats (pages/one/README.md). The order is beats.ts's, the hill at dawn is gap.ts's,
// the two slabs over the way in are slabs.ts's. What still only stands in for its beat is named at the end.
import type { Beat, Mission } from '../../../pages/one/types';
import { expectedTier } from '../../combat/balance';
import { black, type Goes, walks } from '../plain';
import { M7, type M7Beat } from './beats';
import { forty } from './forty';
import { gap, ground, IN, WALL } from './gap';
import { down, inside } from './inside';
import { lift } from './lift';
import { drone, faces, guards, winchman } from './ride';
import { glide } from './glide';
import { roofs } from './roofs';
import { room } from './room';
import { lifts, slabs, there } from './slabs';
import { chat } from './talk';
import { wait } from './waiting';

/** Mrs Fong reads her book, Yun doesn't believe it, and somebody knocks (7.1) */
const book: Beat = ({ game }) => {
  slabs.put(false); slabs.lay(game); const c = there(game), talk = chat(game, 'book', { who: { fong: c.has('fong')!, yun: c.has('yun')! } }), { at } = game.marks.talk; let near = false;
  // (he walks up to them himself: the talk begins when he is there)
  const playing: Goes & { readonly todo: { text: string } | null } = {
    get todo() { return near ? null : { text: 'Go up to Yun' }; },
    get hands() { return near ? 'none' as const : 'walk' as const; }, to: at, get lens() { return near ? talk.lens : undefined; }, draw: (dt, k) => talk.draw?.(dt, k), stop: () => talk.stop(),
    skip() { if (near) talk.skip?.(); else { near = true; game.put('talk'); } },
    tick(dt) { const p = game.hero.pos; if (near) return talk.tick(dt); near = Math.hypot(p.x - at.x, p.z - at.z) < 1.1 && Math.abs(p.y - at.y) < 1; return 'on'; },
  };
  return playing;
};
/** in under the slabs, as far as there is light */
const wayIn: Beat = (c) => {
  slabs.put(true); slabs.lay(c.game); there(c.game, { x: 9.45, y: c.game.marks.mouth.at.y, z: 8.9, facing: -Math.PI / 2 });
  const { game } = c, end = { x: IN.x, y: IN.floor(IN.end + 0.7), z: IN.end + 0.7 }, { at: front } = game.marks.mouth, own = walks(end, undefined, { within: 0.9, from: 'mouth' })(c) as Goes; let before = false;
  // (first before it, and then in: straight at it from beside the slabs he would come out on top of its roof)
  return Object.create(own, { to: { get: () => { const p = game.hero.pos, off = Math.abs(p.x - IN.x); if (Math.hypot(p.x - front.x, p.z - front.z) < 1.2) before = true; else if (off > IN.half + 0.4) before = false; return before ? end : front; } } }) as Goes;
};

const STARTS: Record<M7Beat, Beat> = {
  book, slabs: lifts, 'way-in': wayIn, 'way-down': down(false), sill: down(true), 'roll-call': black(), 'good-news': black(), faces, drone, guards, winchman, forty, glide, frame: black(),
};
/** the story's level for it (story/quests/m7.json) */
const LEVEL = 7;

export const mission: Mission = {
  id: 'm7', beats: M7, starts: STARTS, places: { gap: { build: gap }, heap: { build: inside }, lift: { build: lift }, room: { build: room }, roofs: { build: roofs } },
  async opened(game) { game.fight.fighter.grow(LEVEL, expectedTier(LEVEL)); if (game.id === 'gap') { ground(game); wait(game, WALL); } },
  scenes: { sill: 'bottom', 'roll-call': null, faces: 'lift', drone: 'lift', guards: 'lift', winchman: 'lift', forty: null, glide: null },
  plain: ['roll-call', 'good-news', 'frame'] satisfies M7Beat[],
};
