// Workshop things out of the art catalogue, for the smith, for repair shops and for rooms where somebody mends: a bench, a vice, tools on boards and
// racks, an apron, boots, drawers of small parts, a lamp, a radio and a fan.
//
//   const props = await openWorkshop(), g = new Green();
//   g.at([2, 0, 6], 0, () => { props.put(g, 'workbench'); });
//   g.at([2.6, .94, 6], 20, () => props.put(g, 'vise'));
//   things.push(props.mesh(g));
//
// All have their front to +z and the middle of their foot at the origin. `pegboard`, `apron`, `parts-cabinet` and `wall-ladder` go on a wall: the
// middle of their back at the lowest point. The top of `workbench` is at 0.94 m. `apron` comes in own, brown and grey, `boots` in own and black.
import { opener, type PropFacts } from './catalogue';
import binUrl from './workshop.bin?url';
import list from './workshop.json';
import pageUrl from './workshop.ktx2?url';

export type WorkshopName = keyof typeof list.props;
export const WORKSHOP = list.props as unknown as Readonly<Record<WorkshopName, PropFacts>>;
export const openWorkshop = opener(WORKSHOP, binUrl, pageUrl);
