// What the sixteenth mission's beats share: a talk with one person in the place's own height, and the way she goes over steps and a bridge.
import type { Game, Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { TalkView } from '../../game/talk-view';
import { turns } from '../among';
import { says } from '../cabin';
import type { Talks } from '../m10/staged';

export const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
export const ease = (k: number): number => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };
/** `line`: whenever another line stands there, or none; `lens`: a picture of one's own for that line; `eyes`: how high theirs are (m); `waits`: the talk stands still as long as this is true */
export interface TalkAsks { line?(now: string | null): void; lens?(now: string | null): Lens | null; eyes?: number; waits?(): boolean; looks?(): Vec | null }
export function talk16(game: Game, id: string, them: Talks, name: string, o: TalkAsks = {}): Playing {
  const talk = game.talk(`m16/${id}`), view = new TalkView(game), /* (one and the same all through, or the lens begins anew with every picture) */ seen = { pos: them.pos, eyes: o.eyes ?? 1.46 }, quest = `m16/${id}`; let last = name, was: string | null = null; them.looks = o.looks ?? (() => game.hero.pos); them.speaks = () => last === name && !!game.line;
  return {
    hands: 'none', ...(talk.skip ? { skip: () => talk.skip!() } : {}), draw: (dt, k) => talk.draw?.(dt, k), lens: (dt) => o.lens?.(game.line) ?? view.lens(dt, { who: seen, speaks: last === 'tao' ? 'hero' : 'who' }),
    tick(dt) { last = says(quest, game.line) ?? last; if (game.line !== was) o.line?.((was = game.line)); turns(game, them.pos, dt); return o.waits?.() ? 'on' : talk.tick(dt); },
    stop() { view.stop(); talk.stop(); them.looks = them.speaks = null; },
  };
}
