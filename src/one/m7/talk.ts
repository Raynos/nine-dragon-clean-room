// A talk of mission 7, with the lens that every talk in the free street has (src/game/talk-view.ts): whoever speaks is seen, wherever he stands. The people
// in it are already there (../m4/cast.ts); whoever listens looks at whoever has the word.
import type { Game, Playing } from '../../../pages/one/types';
import { type InTalk, TalkView } from '../../game/talk-view';
import { angDiff } from '../../core/rng';
import type { Other } from '../../game/talk-lens';
import { says } from '../cabin';
import type { Standing } from '../standing';

export interface Chat { /** the mission it belongs to, if not this one */ in?: string; /** by the name the script calls them */ who: Readonly<Record<string, Standing>>; /** whoever else stands near */ others?: () => readonly Other[]; /** how high somebody's eyes are, if not 1.5 m */ eyes?: Readonly<Record<string, number>>; line?(line: string | null): void }
export function chat(game: Game, id: string, o: Chat): Playing {
  const talk = game.talk(id), view = new TalkView(game), names = Object.keys(o.who), quest = `${o.in ?? 'm7'}/${id}`; let last = names[0], other = names[0], line: string | null = null;
  const pos = (n: string): InTalk => ({ pos: o.who[n].pos, eyes: o.eyes?.[n] ?? 1.5 });
  for (const n of names) { const s = o.who[n]; s.looks = () => (last === n ? game.hero.pos : last === 'tao' ? game.hero.pos : o.who[last]?.pos ?? game.hero.pos); s.speaks = () => last === n && !!game.line; }
  return {
    hands: 'none', skip: () => talk.skip?.(), draw: (dt, k) => talk.draw?.(dt, k),
    tick(dt) {
      const now = says(quest, game.line); if (now) { last = now; if (now !== 'tao' && o.who[now]) other = now; } if (game.line !== line) { line = game.line; o.line?.(line); }
      const h = game.hero, to = o.who[other].pos, off = angDiff(h.facing, Math.atan2(to.x - h.pos.x, to.z - h.pos.z)); h.facing += Math.sign(off) * Math.min(Math.abs(off), 5 * dt); return talk.tick(dt);
    },
    lens: (dt) => view.lens(dt, { who: pos(other), speaks: last === 'tao' ? 'hero' : 'who', others: [...names.filter((n) => n !== other).map((n) => ({ x: o.who[n].pos.x, y: o.who[n].pos.y, z: o.who[n].pos.z })), ...(o.others?.() ?? [])] }),
    stop() { view.stop(); talk.stop(); for (const n of names) { o.who[n].looks = null; o.who[n].speaks = null; } },
  };
}
