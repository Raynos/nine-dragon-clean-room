// Goodnight Bridge's second set, what an old film and opera stage left on a bridge people live on; all our own (tools/look/catalogue/stage.py). No words,
// nobody's portrait, nothing shines. One draw for all of it.
//
//   const props = await openStage(), g = new Green();
//   g.at([0, 0, 0], 0, () => props.put(g, 'film-camera', { dirt: 0.2 }));
//   things.push(props.mesh(g));
//
// Origin: the middle of the bounds, at the foot; front to +z.
// - `basket-hoist` (1 x 1.75 m, 2.6 high): its post stands .66 behind the origin, its basket hangs .55 before it, 1.18 to 1.5 up. Let the railing (up to
//   1.1) stand between them, at z 0 or so.
// - `weapon-rack` (1.8 x .5 m, 1.8 high), wood painted like steel. `stage-pine` (1.9 x 1.1 m, 2.6 high): its branch at +x was never finished.
// - `paper-lion` (.7 x .75 m, 1.2 high): papier-mache; the hole that shows it is in its flank at +x.
// - `film-camera` (1.2 x .7 m, 1.8 high) looks to +x and runs along x on `rail-piece` (3 m, .7 wide): set it .09 higher there; the next piece lies 3 m on.
// - `folding-chair` (.6 x .5 m) with a speaking horn on it. `lion-costume` (2.35 x 1.1 m, 1.35 high) over a trestle, its head at +x.
import { opener, type PropFacts } from './catalogue';
import binUrl from './stage.bin?url';
import list from './stage.json';
import pageUrl from './stage.ktx2?url';

export type StageName = keyof typeof list.props;
export const STAGE = list.props as unknown as Readonly<Record<StageName, PropFacts>>;
export const openStage = opener(STAGE, binUrl, pageUrl);
