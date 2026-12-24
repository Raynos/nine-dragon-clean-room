// The rooms of the bridge's eastern street one can go into (src/zone/rooms/kinds.ts): those who work in the towers live here, and pray for tips.
import { roomsOf } from '../../zone/rooms/kinds';
import { doorIn, frontOf } from '../door-in';
import { DECK } from '../goodnight-bridge/where';
import { PLAN } from './plan';

const PLUM = [.26, .05, .2] as const, BRASS = [.5, .34, .1] as const, SOFT = [1, .74, .46] as const, LAMP = [1, .58, .3] as const;
const home = (id: string) => doorIn(frontOf(PLAN.fronts, id), DECK);

export const indoors = roomsOf([
  { kind: 'flat', id: 'eight-hours', name: 'Eight hours each', only: 'One bed for three maids of the towers: each has it for eight hours, and it never gets cold.', ...home('east s3'), who: 'Miss Chun', voice: 'shop', says: ['“Quietly. The next one comes at ten, and I have only slept since two.”', '“We have never all been here at once. We write each other notes.”'], cloth: BRASS, light: SOFT, taste: 'neat', finish: 1, find: 'In the toe of a very good shoe: what a guest did not want to carry home.' },
  { kind: 'shrine', id: 'door-money', name: 'The door god', only: 'The towers’ doormen burn a stick here before every shift, to the god of doors, for good tips.', ...home('east n5'), who: 'Big Chai', voice: 'skewer', says: ['“He keeps out what should stay out. The rest tips.”', '“One stick for a quiet night. Two for a rich one.”'], cloth: PLUM, light: LAMP, taste: 'company', find: 'A white glove behind the ash bowl, one finger stuffed with coins.' },
]);
