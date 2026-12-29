// The end of each room can be seen from the other side of the shaft.
// A service passage has its porter marks on both reveals. In the model
// homes a pair of floor lines shows where the second fitting was to go.
import { BRASS, DARK, INOX, WOOD, p, painted } from '../../look/things/make';
import type { Shapes } from '../../zone/city/shapes';
import { StreetFrame, type Frame } from '../../zone/rooms/street/build';
import { depthOf, type StreetSite } from '../../zone/rooms/street/plan';
import { clad } from '../../zone/rooms/street/walls';
import { houses } from './homes';
import { area, levels, rooms } from './plan';
import { skeleton } from './walk';

const tile = p('tile-worn', [.878, 1.081, 1.04], { wet: .42, grime: .17 });
const pale = p('paving-slabs', [.984, .938, .815], { grime: .12, wet: .13 });
const tin = p('metal-sheet', [.512, .568, .531], { wet: .33, grime: .254 });
const rims = [
  [.183, .362, .393], [.522, .332, .165], [.255, .327, .198],
  [.226, .347, .452], [.43, .237, .154], [.274, .201, .267],
].map(([r, g, b]) => painted([r!, g!, b!], { grime: .26, wet: .38 }));
const lamp = [1, .814, .604] as const;

function signs({ s }: Frame, q: StreetSite, level: number, seed: number): void {
  const k = q.purpose === 'secret' || seed % 2 ? -1 : 1;
  const side = k * (q.hole.wide / 2 + .268);
  for (const rear of q.rear ? [true, false] : [false]) {
    s.at([rear ? -side : side, 0, rear ? -depthOf(q) : 0], rear ? 180 : 0, () => {
      s.box([-.101, 1.37, 0], [.101, 1.884, .047], DARK, { skip: 'z' });
      for (let i = 0; i <= level; i++) {
        const a = 1.773 - i * .059;
        s.box([-.063, a, .047], [.063, a + .032, .063], BRASS, { skip: 'z' });
      }
      if (q.rear) {
        s.box([-.048, 1.39, .047], [.048, 1.44, .079], INOX, { skip: 'z' });
        s.box([-.056, .031, -.24], [.056, .15, .022], WOOD);
      }
    });
  }
  if (q.purpose !== 'home') return;
  const x = k * 1.254;
  for (const z of [-1.87, -.88])
    s.box([x - .317, .021, z - .019], [x + .317, .024, z + .019], INOX, { skip: 'y' });
  for (const u of [x - .298, x + .298])
    s.box([u - .019, .021, -1.851], [u + .019, .024, -.899], INOX, { skip: 'y' });
}

export const shapes: Shapes = ({ phone }) => {
  const frame = new StreetFrame(phone);
  skeleton(frame);
  for (const [i, room] of houses().entries()) {
    const q = rooms[i]!, row = levels.indexOf(q.foot[1]), seed = room.made.line.seed;
    frame.house(room);
    frame.local(q.foot, q.turn, f => {
      clad(f, room, q, { front: row % 2 ? tile : pale, rear: tin, trim: rims[row]!, roof: tin, lamp, setDown: true });
      signs(f, q, row, seed);
    });
  }
  return frame.finish(area, levels);
};
