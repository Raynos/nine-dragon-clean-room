import { mission } from '../zone/mission-kit.mjs';
// Mission 6, One More Cut, in the city by real keys: home to the red door, up the scaffold twice, supper, forty seconds in the doorway, the roof, down through the falling house, up the
// aisle, and out before the heap. Each part has a save of its own, so one that stops hides nothing of the rest; every fight is lost once, and the page is opened again once.
// tests/one/m6-keys.ts plays.
const HANDS = 'tests/one/m6-keys.ts', /** before the red door; and that is where the page is opened for the closed places too, for he is brought into them */ DOOR = [171.9, 192.1, 51.2], ROOF = [174.1, 242.1, 41.9];
const M = mission({ id: 'm6', hands: HANDS, begins: {
  'door to race': ['home', 'door', DOOR], 'race to platform': ['race', 'race', DOOR], 'platform to his-play': ['platform', 'platform', ROOF], 'his-play to wall': ['eat', 'his-play', DOOR], 'wall to exchange': ['roof', 'wall', DOOR],
  'exchange to free': ['exchange', 'exchange', ROOF], 'free to cart': ['one-try', 'free', ROOF], 'cart to open-room': ['one-more-cut', 'cart', ROOF], 'open-room to well': ['open-room', 'open-room', DOOR], 'well to corridor': ['well', 'well', DOOR],
  'corridor to one-stair': ['corridor', 'corridor', DOOR], 'one-stair to old-floors': ['one-stair', 'one-stair', DOOR], 'old-floors to theatre': ['old-floors', 'old-floors', DOOR], 'theatre to another-hand': ['theatre', 'theatre', DOOR], 'another-hand to end': ['another-hand', 'another-hand', DOOR],
  'exchange lost': ['exchange', 'exchange', ROOF], 'roof lost': ['one-try', 'free', ROOF], 'corridor lost': ['corridor', 'corridor', DOOR], 'one stair lost': ['one-stair', 'one-stair', DOOR], 'aisle lost': ['theatre', 'theatre', DOOR], 'opened again in the house': ['well', 'well', DOOR],
} }), { plays, beaten, again } = M;
export const save = 'after-mission-6', url = M.page, brings = [HANDS], opens = ['red-door'];
export default M.parts([
  M.opens(),
  plays('door', 'race', 90), plays('race', 'platform', 120), plays('platform', 'his-play', 120), plays('his-play', 'wall', 200), plays('wall', 'exchange', 120), plays('exchange', 'free', 150), plays('free', 'cart', 260), plays('cart', 'open-room', 120),
  plays('open-room', 'well', 150), plays('well', 'corridor', 150), plays('corridor', 'one-stair', 150), plays('one-stair', 'old-floors', 200), plays('old-floors', 'theatre', 200), plays('theatre', 'another-hand', 200), plays('another-hand', 'end', 120),
  M.ends(),
  beaten('exchange lost'), beaten('roof lost'), beaten('corridor lost'), beaten('one stair lost'), beaten('aisle lost'), again('opened again in the house'),
]);
