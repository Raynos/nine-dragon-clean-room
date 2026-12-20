import type { Game } from '../game/game';
import { ORDER, type District } from '../ground/atlas';
import type { ChapterLine } from './dialogue';
import type { LineRef } from '../quests/types';
import { CALL_LINES } from './script';
import type { Preview } from './directions';

export type Reply = 'radio' | 'board';
export const REPLIES = ['radio', 'board'] as const;
export const CALL_FLAGS = ORDER.flatMap(d => (['read', ...REPLIES] as const).map(action => callFlag(d, action)));
function callFlag(d: District, action: Reply | 'read') { return 'call-' + d + '-' + action; }

// A district comes on the band when its public connection opens. The clerk
// can point you at a set but cannot tune it or accept contracts for you.
export function unread(g: Game, d: District) {
  return !!g.connections?.isOpen(d) && !g.log.flag(callFlag(d, 'read'));
}
export function unreadCount(g: Game) {
  let count = 0;
  for (const d of ORDER) if (unread(g,d)) ++count;
  return count;
}
export function calls(g: Game) { return ORDER.filter(d => g.connections?.isOpen(d)); }
export function readCall(g: Game, d: District) {
  if (unread(g,d)) g.log.raise(callFlag(d,'read'));
}
export function answered(g: Game, d: District, reply: Reply) { return g.log.flag(callFlag(d,reply)); }
export function exchange(d: District, reply?: Reply): ChapterLine[] {
  const lines: ChapterLine[] = [`radio.${d}-call`];
  if (reply === 'radio') lines.push(`radio.${d}-find`, `radio.${d}-tip`);
  if (reply === 'board') lines.push(`radio.${d}-work`, `radio.${d}-job`);
  return lines;
}

// A second choice during the same incoming line replaces its pending
// response. Never stack old answers or discard story lines and found tapes.
export function queueCall(queue: LineRef[], current: LineRef | undefined, request: readonly LineRef[]): LineRef[] {
  const start = current ? request.indexOf(current) : -1;
  return [...request.slice(start + 1), ...queue.filter(id => !Object.hasOwn(CALL_LINES,id))];
}

export function lead(g: Game, d: District, reply: Reply): Preview {
  const site = g.directions.sites().find(s => s.kind === reply && s.district === d);
  if (site) return g.directions.preview(site);
  return { reason: g.connections?.isOpen(d) ? 'Tape saved in Log' : 'Off air' };
}

// Recheck at dispatch. A player can still hear an answer on a train or at
// the destination. No route, no change to the walk that was already pinned.
export function callBack(g: Game, d: District, reply?: Reply) {
  if (!g.connections?.isOpen(d)) return;
  readCall(g,d);
  if (reply) {
    g.log.raise(callFlag(d,reply));
    const {path} = lead(g,d,reply);
    if (path) g.directions.follow(path);
  }
  g.recording(exchange(d, reply));
}
