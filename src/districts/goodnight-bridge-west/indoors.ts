// The rooms of the bridge's western street one can go into (src/zone/rooms/kinds.ts), in two homes of the ropemakers, clear of the coil thieves at its end (zone.ts).
import { roomsOf } from '../../zone/rooms/kinds';
import { doorIn, frontOf } from '../door-in';
import { DECK } from '../goodnight-bridge/where';
import { PLAN } from './plan';

const HEMP = [.42, .3, .12] as const, TAR = [.03, .18, .25] as const, LAMP = [1, .62, .28] as const, DAY = [1, .82, .56] as const;
const home = (id: string) => doorIn(frontOf(PLAN.fronts, id), DECK);

export const indoors = roomsOf([
  { kind: 'baths', id: 'rope-hands', game: 'soak', name: 'Rope hands', only: 'Ropemakers soak their fists here until they open again; the rest of them gets clean by the way.', ...home('rope s4'), who: 'Uncle Fatt', voice: 'porter', says: ['“Hands first. When the fingers are straight, you may get in.”', '“One year of twisting, one hour of hot water. It comes out even.”'], cloth: HEMP, light: DAY, taste: 'old', finish: 1, find: 'A knot nobody has undone yet, with coins in the middle of it.' },
  { kind: 'gym', id: 'short-end', name: 'Short ends', only: 'They train with the rope ends that nobody buys: they skip with them, climb them, and tie the bag up with them.', ...home('rope n3'), who: 'Long Hing', voice: 'tiles', says: ['“The bridge moves. Learn to stand on it and nobody will push you over on land.”', '“Three hundred skips. I count, you breathe.”'], cloth: TAR, light: LAMP, taste: 'poor', finish: 1, find: 'A coil of rope that is hollow. Somebody saved up in it.' },
]);
