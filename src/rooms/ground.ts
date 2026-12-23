// His room as a place of the open zone: nobody fights here, there is one way out, and he can look through what he has found.
import type { Ground } from '../zone/grounds';
import { MOVED } from './m6';
import { BOARDS, SHELF, SPOTS } from './spots';

export const GROUND: Ground = {
  id: 'your-room', name: 'Over the theatre', levels: [1, 3], camps: [], jobs: [], rares: [], spots: SPOTS,
  ways: [{ id: 'out', from: { x: 1.75, y: 0.05, z: 5.5 }, name: 'Red Door', to: 'city', spot: 'red-door/rooms' }],
  home: {
    moved: MOVED,
    look: SPOTS.shelf!.at, word: 'Look through your finds', shelf: { at: [SHELF.x, 0, SHELF.z0 + 0.04], turn: -90, long: SHELF.z1 - SHELF.z0 - 0.08, boards: BOARDS },
    /* (over the window, where nothing else hangs) */ wall: { at: [2.6, 2.33, 0.06], turn: 0, across: 9, up: 2 }, /* (along the front of the uppermost board) */ hooks: { at: [SHELF.x - SHELF.deep / 2 - 0.015, 2.07, SHELF.z0 + 0.15], turn: -90, many: 20 },
  },
};
