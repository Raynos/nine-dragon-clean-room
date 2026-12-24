// What the rain garden looks like: out of its plan (../quarter.ts, ../quarter-look.ts); with it the drops, and the note each of them strikes (drops.ts).
import { PAGE } from '../../sound/page';
import type { Asked, Looks } from '../../zone/city/district';
import { from } from '../../zone/open/heard';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { drops, sings } from './drops';
import { waterOf } from './jars';
import { QUARTER } from './plan';
import { edge } from './shapes';
import { JARS } from './where';
import { zone } from './zone';

/** how loud a note is right beside its jar, on the ambience's own bus */ const LOUD = .075;
const still = lookOf(card.id, QUARTER, edge, zone);
export const load = async (asked: Pick<Asked, 'phone'>): Promise<Looks> => {
  const all = await still(asked); let strikes: (jar: number) => void = () => {}; const falls = drops((i) => { strikes(i); });
  return { ...all, things: [...all.things ?? [], falls.group], draw(dt, eye) { all.draw?.(dt, eye); falls.draw(dt); }, end() { all.end?.(); falls.end(); },
    begin(game) {
      strikes = (i) => {
        const j = JARS[i]!, { left, pan } = from({ x: j.x, y: waterOf(j), z: j.z }, game.cam.eye, game.cam.look.yaw), v = LOUD * left; if (v < .0012) return; const to = PAGE.audio?.into('ambience'); if (!to) return;
        const side = to.ctx.createStereoPanner(); side.pan.value = pan; side.connect(to.to); const end = sings(to.ctx, side, j.note, v); setTimeout(() => { side.disconnect(); }, (end - to.ctx.currentTime + .2) * 1000);
      };
      return { stop() { strikes = () => {}; } };
    },
  };
};
