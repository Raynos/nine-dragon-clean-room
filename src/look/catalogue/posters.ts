// Torn posters of opera masks and faded wall paintings, without a letter, for the bare walls of every district. All our own (tools/look/catalogue/posters.py),
// one material, one sheet.
//
//   const props = await openPosters(), g = new Green();
//   g.at([0, 1.2, 0], 0, () => props.put(g, 'masks-column'));
//   things.push(props.mesh(g));
//
// Origin: the middle at the foot, the back on the wall, front to +z. Torn edges are real edges, the sheet stands 1.4 cm off the wall (a painting 2.2), its corners up to 6.
// - One mask, .65 to 1.05 m wide: `mask-red`, `mask-jade`, `mask-pale`, `mask-black`, `mask-halves`, `mask-monkey`, `mask-old`, `mask-demon`.
// - Pasted over each other: `masks-column` (.9 by 2.6 m), `masks-wall` (2.7 by 1.7 m), `masks-scraps` (.8 by 1.3 m, for a pier).
// - For a big bare wall, 4.2 by 2.8 m: `painting-rice`, `painting-tram`, `painting-carp`, `painting-crane`. One of each in a district is plenty.
import { opener, type PropFacts } from './catalogue';
import binUrl from './posters.bin?url';
import list from './posters.json';
import pageUrl from './posters.ktx2?url';

export type PosterName = keyof typeof list.props;
export const POSTERS = list.props as unknown as Readonly<Record<PosterName, PropFacts>>;
export const openPosters = opener(POSTERS, binUrl, pageUrl);
