// Mission 7, "Knock": the same evening. He goes up to a door that has no house, knocks, though nobody asks who it is, opens it himself, and sits down with the three behind it (7.5).
import type { Beat } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { FEI, FONG, YUN } from '../m4/folk';
import { Cast } from '../m4/cast';
import type { Goes } from '../plain';
import { FRAME, leaf, SHUT, TABLE } from './set';
import { chat } from './talk';
import { farLamp } from './far-lamp';
import { FRAMED, FRAMED_MARKS } from './where';
import { turn } from '../../core/physics';

/** s after Yun begins to speak */
const BUZZ = 1.6;
/** s that it goes on after the last word: the key that read it on would else open the noodle counter beside the table, and he sat before its menu */
const LETS = 1.4;

export const frame: Beat = ({ game, fresh }) => {
  if (fresh) game.put('evening'); leaf.open = leaf.was = 0; const { hero } = game, marks = FRAMED_MARKS, c = Cast.in(game), { phys } = game.fight, shut = phys.platform([SHUT]), { x, y, z } = FRAMED.at; phys.movePlatform(shut, x, y, z, turn('y', FRAMED.out));
  const fong = c.put('fong', FONG, { x: 0.1, y: 0, z: TABLE.z - 0.85, facing: 0 }), yun = c.put('yun', YUN, { x: 1.55, y: 0, z: TABLE.z - 0.35, facing: -0.9 }), fei = c.put('fei', FEI, { x: -1.5, y: 0, z: TABLE.z - 0.3, facing: 1.1 }); fong.bears = 'before';
  // (her phone, at ten past nine; and while the next one speaks, far off one window comes on: Bo's lamp)
  let buzz = -1; const lamp = farLamp(game), talk = chat(game, 'frame', { who: { yun, fong, fei }, line: (l) => { if (l === 'went') buzz = 0; else if (buzz >= 0) { lamp?.on(); buzz = -1; } } }), knob: Vec = { x: FRAME.x + 0.6, y: 1.1, z: FRAME.z + 0.1 }, front = marks['kang-door']!.at, seat = marks.table!.at; let is: 'comes' | 'knocked' | 'open' | 'talks' | 'over' = 'comes', t = 0, taps = 0;
  for (const s of [fong, yun, fei]) s.looks = () => (is === 'comes' ? null : hero.pos);
  const near = (p: { x: number; z: number }, d: number): boolean => Math.hypot(hero.pos.x - p.x, hero.pos.z - p.z) < d;
  const knocks = (): void => { is = 'knocked'; t = 0; taps = 0; }, opens = (): void => { is = 'open'; phys.movePlatform(shut, 0, -900, 0); game.sound('door', knob); };
  const playing: Goes & { readonly todo: { text: string; at?: Vec } | null } = {
    get hands() { return is === 'talks' ? 'none' as const : 'walk' as const; }, get lens() { return is === 'talks' ? talk.lens : undefined; }, get to() { return is === 'talks' || is === 'over' ? null : is === 'open' ? seat : front; },
    get todo() { return is === 'comes' ? { text: 'Go to the red door', at: { ...knob, y: 1.6 } } : is === 'knocked' ? null : is === 'open' ? { text: 'Go to the table', at: { ...seat, y: 1.4 } } : null; },
    use: () => (is === 'comes' && near(front, 1.1) && hero.pos.z > FRAME.z ? { at: knob, word: 'Knock', press: knocks } : is === 'knocked' && t > 1.6 && near(front, 1.6) ? { at: knob, word: 'Open', press: opens } : null),
    tick(dt) {
      t += dt; leaf.was = leaf.open; if (is === 'knocked' && taps < 3 && t > 0.12 + taps * 0.32) { taps++; game.sound('table_tap', knob); }
      if (is !== 'comes' && is !== 'knocked') leaf.open = Math.min(1, leaf.open + dt / 0.9);
      if (buzz >= 0 && (buzz += dt) > BUZZ && buzz - dt <= BUZZ) game.sound('neon_buzz', { ...fei.pos, y: 1 });
      if (is === 'open' && near(seat, 0.8)) is = 'talks'; if (is === 'talks' && talk.tick(dt) === 'done') { is = 'over'; t = 0; } return is === 'over' && t > LETS ? 'done' : 'on';
    },
    draw(dt, k) { if (is === 'talks') talk.draw?.(dt, k); },
    skip() { if (is === 'comes') { game.put('kang-door'); knocks(); } else if (is === 'knocked') opens(); else if (is === 'open') { game.put('table'); is = 'talks'; } else if (is === 'talks') talk.skip?.(); },
    stop() { talk.stop(); lamp?.stop(); phys.removeBody(shut); },
  };
  return playing;
};
