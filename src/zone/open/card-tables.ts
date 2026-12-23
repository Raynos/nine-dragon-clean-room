// The tables of a place where they play three cards each (Ground.tables, game 'cards'): one stake, and one raise that may be a lie. Whoever sits across touches
// his ear when he lies, mostly, and now and then when he does not (src/life/cards.ts). A hand that is open is kept: closing the page deals no other cards.
import type { Place } from '../../core/place';
import { boxesByCell } from '../../core/space';
import { sitsDown } from '../../life/at-table';
import { CardLook, called } from '../../life/card-look';
import { CardTable, strength } from '../../life/cards';
import { CardWindow, type Now } from '../../life/card-window';
import { why } from '../../life/dice-table';
import { House } from '../../life/house';
import { placed, seatOf, TableLook, tableSolids, TOP, type Gambling } from '../../life/table-look';
import type { Mark } from '../../mmo/state';
import type { Offer, Part, Zone } from '../open';
import nightPart from '../parts/night';
import racesPart from '../parts/races';

/** s: from the deal until he says what he does, and from when to when after that his hand is at his ear; and how long the turned cards lie before it is said who won */
const THINKS = 2.7, EAR = [0.25, 1.7] as const, REST = 0.9;
/** how an ordinary man plays (a guess) */
const MAN = { bluffs: 0.5, shows: 0.8, alsoTrue: 0.1 } as const, WON = 'cards.house';
const built = new WeakMap<Place, Set<string>>();

async function sitsAt(o: Zone, { spot, name, word, hat, rival = MAN }: Gambling): Promise<{ pin: Mark; offer: Offer; end(): void }> {
  const ID = `table ${spot.id}`, SEAT = seatOf(spot), at = o.fight.place as Place, { phys } = at, had = built.get(at) ?? new Set<string>(); built.set(at, had);
  const { game, visit, haul } = o, look = await TableLook.open(game, spot, 'cards'), cards = new CardLook(look.group), house = new House(visit.file.hero.get(nightPart), visit.earner, o.clock), table = new CardTable(house, rival), prizes = visit.file.hero.get(racesPart).paid;
  if (!had.has(ID)) { had.add(ID); for (const [id, boxes] of boxesByCell(tableSolids(spot))) if (phys.hasCell(id)) phys.addBuilding(id, ID, boxes); else at.addCell(id, { boxes, anchors: [], updrafts: [] }); }
  let now: Now = 'stake', t = 0, on = false, up = false, ended: (() => void) | null = null;
  const goes = (to: Now): void => { now = to; t = 0; win.goes(to); };
  /** the cards are open: who won, and what he gets */
  const settled = (mine: string, theirs: string, net: number): void => {
    win.tell(`You: ${mine}. He: ${theirs}. ${net > 0 ? `You win ${net}.` : net < 0 ? `You lose ${-net}.` : 'Nobody wins.'}`, net > 0 ? 'won' : net < 0 ? 'lost' : ''); game.sound(net > 0 ? 'cash' : 'table_tap'); if (net > 0) haul.gives({ xp: 0, coins: net }, 'cards'); look.stake(0);
    if (house.no(2, 2) === 'won enough' && prizes[WON] === undefined) { prizes[WON] = o.clock.day(); haul.finds({ id: visit.gear.next++, base: hat, grade: 1, level: visit.earner.person.level }, placed(spot, 1.6, 0, 0)); win.tell('He has no coins left. He gives you his hat.', 'won'); o.soon(); }
  };
  const win = new CardWindow(table, house, () => visit.earner.person.coins, {
    deals(stake) { const no = table.sit(stake); if (no) { win.tell(why(no, 2)); return; } cards.deals(table.dealt!); look.stake(stake); game.sound('table_tap'); win.tell('He deals.'); goes('deals'); o.soon(); },
    ends(how) {
      const d = table.dealt!, mine = called(d.mine, strength(d.mine)), theirs = called(d.theirs, strength(d.theirs)); if (how === 'stay' && d.raise) look.stake(table.stake * 3); const net = table.end(how); game.sound('table_tap'); o.soon();
      if (how === 'fold') { win.tell(`You fold and lose ${-net}.`, 'lost'); cards.clears(); look.stake(0); goes('stake'); return; }
      cards.turns(); ended = () => settled(mine, theirs, net); win.tell('The cards are turned.'); goes('turns');
    },
    leaves: () => { up = true; }, turns: () => game.sound('table_tap'),
  });
  /** what he does, once he has looked at his cards */
  const says = (): void => { const d = table.dealt; if (!d) return; win.tell(d.raise ? `He raises by ${table.stake}.` : 'He stays in.'); goes(d.raise ? 'raised' : 'stays'); };
  /** where his right hand is just then, in the table's own directions: at the pack, at his ear when he gives himself away, or on the cloth before him */
  const hand = (): { x: number; y: number; z: number } => (now === 'raised' && table.dealt?.habit && t > EAR[0] && t < EAR[1] ? { x: -0.76, y: 1.17 + Math.sin(t * 13) * 0.012, z: 0.13 } : now === 'deals' && t < 1 ? { x: -0.16, y: TOP + 0.07, z: -0.2 + Math.abs(Math.sin(t * 12)) * 0.16 } : { x: -0.33, y: TOP + 0.045, z: 0.14 });
  const key = (e: KeyboardEvent): void => { if (on && !e.repeat && !document.body.classList.contains('paused') && win.key(e.code)) e.preventDefault(); }; addEventListener('keydown', key);
  const sits = (): void => {
    const sat = sitsDown(o, spot, {
      tick(dt) {
        t += dt; cards.draw(dt); if (now === 'deals' && cards.lies && t > THINKS) says(); if (now === 'turns' && cards.open && t > REST) { ended?.(); ended = null; goes('stake'); }
        const to = hand(), h = look.hand ?? to, k = Math.min(1, dt * 7); look.hand = { x: h.x + (to.x - h.x) * k, y: h.y + (to.y - h.y) * k, z: h.z + (to.z - h.z) * k };
        return up && now === 'stake';
      },
      pad: (by) => { win.pad(by); },
      // (coins that were won while he was taken away are his all the same: the house has settled them)
      stop() { on = false; up = false; ended = null; now = 'stake'; look.played = false; look.hand = null; look.stake(0); if (!table.dealt) cards.clears(); win.shuts(); },
    });
    if (!sat) return; on = true; up = false; look.played = true;
    // (a hand that he left open lies there as he left it)
    if (table.dealt) { cards.deals(table.dealt, true); look.stake(table.stake); win.opens('deals'); says(); } else { cards.clears(); win.opens('stake'); }
  };
  return { pin: { id: ID, kind: 'activity', at: spot.at, name }, offer: { id: ID, at: { ...SEAT.at }, reach: 1.7, word, press: sits }, end() { removeEventListener('keydown', key); win.stop(); cards.stop(); look.stop(); } };
}
export default {
  id: 'card-tables',
  async begin(o) {
    const tables = o.ground.tables?.filter((t) => t.game === 'cards'); if (!tables?.length) return;
    const all = await Promise.all(tables.map((t) => sitsAt(o, t))); o.marks(all.map((x) => x.pin)); o.offers(all.map((x) => x.offer));
    return { end() { for (const x of all) x.end(); } };
  },
} satisfies Part;
