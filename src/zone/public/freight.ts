// The Hall uses a hand-drawn lamp with two brake loops. It shares no feed board or moving load with the market.
import type { Group } from 'three/webgpu';
import type { Vec } from '../../core/hook';
import type { How } from '../big';
import { freight, freightAt, freightCrew, point } from './sites';
import type { Work } from './work';
import * as art from './props';

type Add = (name: string, draw: art.Draw, at: Vec, yaw?: number) => Group;
type Show = (name: string, value?: boolean) => Group;
const level = freightAt(2, 3.57), drum = freight[3].at;
const turn = -.0831, front = -Math.PI / 2 + turn;
const landing = (i: number) => {
  const p = freight[i]!.at;
  return i === 1 || i === 2 ? freightAt(i === 1 ? 2 : 1, 2.04, 3.34) : point(p.x, p.y, p.z - .76);
};
export class Freight {
  private caught = -1;
  make(add: Add): void {
    add('pennant', art.pennant, landing(0), .64);
    add('double-line', art.freightLines, level, turn);
    add('basket', art.freightBasket, level, turn);
    add('brass-loop', art.loop(false), freightAt(1, 3.57, 3.54), front);
    add('white-loop', art.loop(true), freightAt(1, 3.57, 3.96), front);
    for (let i = 0; i < freight.length; i++) {
      const at = landing(i);
      add('post' + i, art.post(false), at);
      for (const hot of [false, true]) add((hot ? 'warm' : 'cold') + i, art.lamp(hot), { ...at, y: at.y + 1.15 });
    }
    const at = landing(3);
    add('drum', art.wheel, point(at.x, at.y + 1, at.z + .1));
    add('contact', art.switchbox(1, false), point(-248.75, 254.24, 180.35), Math.PI / 2);
    add('closed', art.switchbox(1, true), point(-248.75, 254.24, 180.35), Math.PI / 2);
    add('meal', art.meal, point(drum.x - 1.1, 250.02, drum.z + .96), Math.PI / 2);
    add('stand', art.pails(false, true), freightCrew);
    for (let i = 0; i < 8; i++) add('path' + i, art.lamp(true), point(-221 - 2.54 * i, i < 3 ? 250.12 : 250.03, 180.26));
  }
  look(show: Show, t: number, work: Work | undefined, how: How | undefined, cut: boolean): void {
    const index = work?.index ?? 0, passed = how === 'left', won = how === 'won';
    if (index < 3) this.caught = -1;
    else if (this.caught < 0) this.caught = t;
    const pennant = show('pennant',!!work);
    if (work) {
      const tag = landing(Math.min(index,freight.length-1));
      pennant.position.set(tag.x, tag.y+1.14, tag.z);
      pennant.rotation.y = .65+.19*Math.sin(3.4*t);
    }
    show('double-line');
    const span = (work?.wind ?? 0) / (work?.haul ?? 8);
    const y = won ? 250.41 : index >= 3 ? 232.91 + 17.5 * Math.min(1, (t - this.caught) / 7)
      : 215.41 + (index === 2 ? 17.5 : work?.mode === 'pull' ? span * 17.5 : 0);
    show('basket').position.y = y;
    const lift = Math.sin(Math.PI * ((work?.swing ?? 0) - .5));
    show('brass-loop').position.y = 233.71 - lift * .74;
    show('white-loop').position.y = 233.71 + lift * .74;
    for (let i = 0; i < freight.length; i++) {
      const on = !cut || (work && i < index) || (passed && !i);
      show('post' + i); show('cold' + i, !on); show('warm' + i, !!on);
    }
    show('drum').rotation.z = -.59 * (y - 215.41);
    show('contact', cut); show('closed', !cut);
    show('meal', won); show('stand', !!work || cut);
    for (let i = 0; i < 8; i++) show('path' + i, cut && (passed || !(i % 3)));
  }
}
