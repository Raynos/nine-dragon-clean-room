// Things for the games people play in the street: a table and stools, dice with their bowl and lid, coins, cards, a lamp, xiangqi with 32 men, mah-jong.
// The dice, bowl, lid, coins, cards and lamp are our own (tools/look/catalogue/things.py), the rest is out of the art catalogue.
//
//   const props = await openGames(), g = new Green();
//   g.at([0, 0, 0], 0, () => props.put(g, 'dice-table'));
//   things.push(props.mesh(g));
//
// Origin: the middle of the foot; `table-lamp` hangs from its top. The table's top is at .76. `xiangqi-board` has its points .049 apart: a man of file f (0 to
// 8) and rank r (0 to 9, 0 is black's back rank) stands at x = (f - 4) * .049, z = (r - 4.5) * .049, on y = .0245 of the board. `mahjong` is a game
// under way, .78 square, without its table. Dice, coins and men are for a close look; from 25 m nobody sees them, so leave them out there.
import { opener, type PropFacts } from './catalogue';
import binUrl from './games.bin?url';
import list from './games.json';
import pageUrl from './games.ktx2?url';

export type GamesName = keyof typeof list.props;
export const GAMES = list.props as unknown as Readonly<Record<GamesName, PropFacts>>;
export const openGames = opener(GAMES, binUrl, pageUrl);
