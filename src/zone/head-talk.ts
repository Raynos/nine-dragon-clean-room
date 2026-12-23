// A talk with somebody who stands there to be fought, with the lens that every talk in the free street has (game/talk-view.ts): whoever speaks is seen,
// and the hero does not stand before him. Before the fight he turns to whoever talks to him.
import { type Object3D, Vector3 } from 'three/webgpu';
import type { Game, Playing } from '../../pages/one/types';
import { angDiff } from '../core/rng';
import type { Foe } from '../foes/foe';
import { type InTalk, TalkView } from '../game/talk-view';
import { speaker } from './stories/cast';

const TURNS = 5, AT = new Vector3();
/** `body`: what is drawn of him; `turns`: he looks round at the hero, which nobody does who has just been beaten */
export function headTalk(game: Game, id: string, foe: Pick<Foe, 'pos' | 'facing'>, body: Object3D, turns = true): Playing {
  const talk = game.talk(id), view = new TalkView(game), head = body.getObjectByName('socket:head'); let his = false;
  // (his eyes where the body has them now: he may kneel)
  const who: InTalk = { get pos() { return foe.pos; }, get eyes() { const y = head ? head.getWorldPosition(AT).y - foe.pos.y - 0.115 : 0; return y > 0.4 && y < 2.2 ? y : 1.55; } };
  const round = (p: { facing: number }, off: number, dt: number): void => { p.facing += Math.sign(off) * Math.min(Math.abs(off), TURNS * dt); };
  return {
    hands: 'none', skip: () => talk.skip?.(), draw: (dt, between) => talk.draw?.(dt, between),
    tick(dt) {
      const h = game.hero, to = Math.atan2(foe.pos.x - h.pos.x, foe.pos.z - h.pos.z); round(h, angDiff(h.facing, to), dt); if (turns) round(foe, angDiff(foe.facing, to + Math.PI), dt);
      return talk.tick(dt);
    },
    lens(dt) { const said = speaker(id, game.line); if (said) his = said === 'tao'; return view.lens(dt, { who, speaks: his ? 'hero' : 'who' }); },
    stop() { view.stop(); talk.stop(); },
  };
}
