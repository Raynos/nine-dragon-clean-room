// Madam Rain in the dry (her rules: src/one/m4/rain.ts). There is no water to find her in and no lamp to put out: he sees her all the time. She still goes round him to his back, and
// still hears a blade that never rests.
import { RAIN as HER } from '../../one/m4/folk';
import { Rain, rainKind } from '../../one/m4/rain';
import { headed } from '../../one/standing';
import { FoeBody } from '../../yard/bodies';
import type { Head } from '../world-boss';
import { Knee } from './knee';

/** so far round the middle she goes (m) */ const ROUND = 4.5;
export default {
  id: 'again-madam-rain', name: 'Madam Rain', body: HER, ring: 4, left: { m: 16, s: 4 }, level: (o) => o.haul.level,
  learns: { slash: 'Turn her cut aside, and she is open. One quiet cut finds her, two in a row do not.', long: 'Turn the long cut aside, and she is open.' },
  stands({ o: { fight }, mark, level, parts, nav, beaten }) {
    let told = false; const kind = rainKind((f, b) => new Rain(f, b, { lamps() {}, stage() {}, listened() {} }, { at: mark.at, round: ROUND }), () => false);
    const foe = fight.spawn('cleaver_boy', level, { ...mark.at }, { nav, facing: mark.facing, committed: true, own: kind }), body = new FoeBody(foe, 'npc', { ...HER, holds: true }, parts), knee = new Knee(body.body, foe); if (typeof document !== 'undefined') void headed(body.body, 'madam-rain');
    return { foe, wears: { group: body.body.group, draw: (dt, him) => { body.draw(dt, him, ''); } }, tick() { if (foe.yielded && !told) { told = true; beaten(); } }, up() { knee.up(); } };
  },
} satisfies Head;
