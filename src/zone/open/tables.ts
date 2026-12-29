// The tables of a place where they play for coins (Ground.tables): he sits down among them, and bets. Where a table stands, which game it is and what its
// dealer wears is the place's own data. The house's rules (src/life/house.ts) see to it that one night costs at most a fifth of what he came with, at all tables together.
import type { Place } from '../../core/place';
import { boxesByCell } from '../../core/space';
import { sitsDown } from '../../life/at-table';
import { DiceTable, SPECS, type Round } from '../../life/dice-table';
import { House } from '../../life/house';
import { placed, seatOf, TableLook, tableSolids, type Gambling } from '../../life/table-look';
import type { Offer, Part, Zone } from '../open';
import type { Mark } from '../../mmo/state';
import nightPart from '../parts/night';
import racesPart from '../parts/races';
import { owns } from '../stories/pays';

const /** s: the cup comes down, is shaken, and goes up */ DOWN = 0.45, SHAKE = 1.05, UP = 0.4;
/** dice or beads; cards have a part of their own (card-tables.ts) */
type Thrown = Gambling & { game: 'dice' | 'beads' };
/** solids once for a place: he may leave it and come back */
const built = new WeakMap<Place, Set<string>>();
async function sitsAt(o: Zone, { spot, game: kind, name, word, hat }: Thrown): Promise<{ pin: Mark; offer: Offer; end(): void }> {
  const ID = `table ${spot.id}`, WON = `${kind}.house`, SEAT = seatOf(spot), at = o.fight.place as Place, { phys } = at, had = built.get(at) ?? new Set<string>(); built.set(at, had);
  const { game, visit, haul } = o, look = await TableLook.open(game, spot, kind), house = new House(visit.file.hero.get(nightPart), visit.earner, o.clock), prizes = visit.file.hero.get(racesPart).paid; let round: Round | null = null, t = 0, up = false, on = false, turned = 0;
  if (!had.has(ID)) { had.add(ID); for (const [id, boxes] of boxesByCell(tableSolids(spot))) if (phys.hasCell(id)) phys.addBuilding(id, ID, boxes); else at.addCell(id, { boxes, anchors: [], updrafts: [] }); }
  const table = new DiceTable(SPECS[kind], house, () => visit.earner.person.coins, {
    bet(r) { round = r; t = 0; look.stake(r.stake); look.lifted = 0; game.sound('table_tap'); o.soon(); }, turns: () => game.sound('table_tap'), leaves: () => { up = true; },
    marked: () => owns(visit.quests, 'marked-cards'), looked: () => { game.sound('table_tap'); o.soon(); },
  });
  const key = (e: KeyboardEvent): void => { if (on && !e.repeat && !document.body.classList.contains('paused') && table.key(e.code)) e.preventDefault(); }; addEventListener('keydown', key);
  const ends = (r: Round): void => {
    table.settled(r); look.stake(0); game.sound(r.net > 0 ? 'cash' : 'table_tap'); if (r.net > 0) haul.gives({ xp: 0, coins: r.net }, kind); o.soon();
    // (whoever takes all the table pays in one night gets the dealer's own hat, once)
    if (house.no() === 'won enough' && prizes[WON] === undefined) { prizes[WON] = o.clock.day(); haul.finds({ id: visit.gear.next++, base: hat, grade: 1, level: visit.earner.person.level }, placed(spot, 1.6, 0, 0)); table.tell('The table is empty. The dealer gives you his hat.', 'won'); }
  };
  const sits = (): void => {
    const sat = sitsDown(o, spot, {
      tick(dt) {
        // The purse and the dealer's limit renew together, even if he waited at the stool.
        if (!round && !house.night.hand && house.night.day !== o.clock.day()) table.opens();
        if (round) { t += dt; look.shaken = t > DOWN && t < DOWN + SHAKE ? 1 : 0; if (t > DOWN && t - dt <= DOWN) { if ('heap' in round.thrown) look.counts(round.thrown.heap); else look.shows(round.thrown); } if (t > DOWN + SHAKE) look.lifted = 1; if (t > DOWN + SHAKE + UP && (kind === 'dice' || look.draws(dt))) { const r = round; round = null; ends(r); } }
        return up && !round;
      },
      pad: (by) => { table.pad(by); },
      stop() { on = false; up = false; round = null; look.shaken = 0; look.lifted = 1; look.played = false; look.stake(0); table.shuts(); },
    });
    if (sat) { on = true; up = false; look.played = true; table.opens(); }
  };
  return { pin: { id: ID, kind: 'activity', at: spot.at, name }, offer: { id: ID, at: { x: SEAT.at.x, y: SEAT.at.y, z: SEAT.at.z }, reach: 1.7, word, press: sits }, end() { removeEventListener('keydown', key); table.stop(); look.stop(); } };
}
export default {
  id: 'tables',
  async begin(o) {
    const tables = o.ground.tables?.filter((t): t is Thrown => t.game !== 'cards'); if (!tables?.length) return; const all = await Promise.all(tables.map((t) => sitsAt(o, t))); o.marks(all.map((x) => x.pin)); o.offers(all.map((x) => x.offer));
    return { end() { for (const x of all) x.end(); } };
  },
} satisfies Part;
