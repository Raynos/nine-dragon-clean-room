// The kitchen of the side story The Other Pot: twenty jars of dried goods and what stands round them; all our own (tools/look/catalogue/jars.py).
// Nothing shines, nothing is written. One draw for all of it.
//
//   const props = await openJars(), g = new Green();
//   g.at([0, 1.2, 0], 0, () => props.put(g, 'jar-ginger', { dirt: 0 }));
//   things.push(props.mesh(g));
//
// Origin: the middle of the foot; front to +z.
// - `jar-` and an id of story/games.json (three-jars-of-twenty): .13 to .16 wide, .2 to .27 high. Each is told by what lies in it, by how full it is and by the
//   form of the jar. There is no real glass: a thick foot, a rim and streaks of light at the left stand for it, so show them from the front, not from behind.
// - `poison-pot` (.2 wide, .14 high, of blue enamel) and `poison-lid`, which lies on it at y .138.
// - `black-pot` (.45 wide, .3 high; soup with red dates in it) and `black-pot-lid`, on it at y .295 or beside it.
// - `soup-ladle` lies, .38 long, its bowl at +x. `flour-tin` (.22 wide, .28 high); `flour-paper` (.21 x .28 m) sticks out from under it towards +z.
// - `bell-board` (.94 wide, .3 high) hangs on a wall at -z: five bells; its wires go down at both ends.
import { opener, type PropFacts } from './catalogue';
import binUrl from './jars.bin?url';
import list from './jars.json';
import pageUrl from './jars.ktx2?url';

export type JarsName = keyof typeof list.props;
export const JARS = list.props as unknown as Readonly<Record<JarsName, PropFacts>>;
export const openJars = opener(JARS, binUrl, pageUrl);
