// The tables of a place where they play for coins (Ground.tables): he sits down among them, and bets. Where a table stands, which game it is and what its
// dealer wears is the place's own data. The house's rules (src/life/house.ts) see to it that one night costs at most a fifth of what he came with, at all tables together.
import type { Playing } from '../../../pages/one/types';
import type { Place } from '../../core/place';
import { boxesByCell } from '../../core/space';
import { M } from '../../metrics';
import { DiceTable, SPECS, type Round } from '../../life/dice-table';
import { House } from '../../life/house';
import { placed, seatOf, STOOL, TableLook, tableSolids, TOP, type Gambling } from '../../life/table-look';
import { shot } from '../../one/standing';
import type { Offer, Part, Zone } from '../open';
import type { Mark } from '../../mmo/state';
import nightPart from '../parts/night';
import racesPart from '../parts/races';
import { owns } from '../stories/pays';

const /** s: the cup comes down, is shaken, and goes up */ DOWN = 0.45, SHAKE = 1.05, UP = 0.4;
/** solids once for a place: he may leave it and come back */
const built = new WeakMap<Place, Set<string>>();
async function sitsAt(o: Zone, { spot, game: kind, name, word, hat }: Gambling): Promise<{ pin: Mark; offer: Offer; end(): void }> {
  const ID = `table ${spot.id}`, WON = `${kind}.house`, SEAT = seatOf(spot), at = o.fight.place as Place, { phys } = at, had = built.get(at) ?? new Set<string>(); built.set(at, had);
  const { game, visit, haul, input } = o, look = await TableLook.open(game, spot, kind), house = new House(visit.file.hero.get(nightPart), visit.earner, o.clock), prizes = visit.file.hero.get(racesPart).paid; let round: Round | null = null, t = 0, up = false, on = false, turned = 0;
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
    let sat = 0; const playing: Playing = {
      hands: 'none', use: () => null,
      tick(dt) {
        input.blocked = true; sat += dt; if (round) { t += dt; look.shaken = t > DOWN && t < DOWN + SHAKE ? 1 : 0; if (t > DOWN && t - dt <= DOWN) { if ('heap' in round.thrown) look.counts(round.thrown.heap); else look.shows(round.thrown); } if (t > DOWN + SHAKE) look.lifted = 1; if (t > DOWN + SHAKE + UP && (kind === 'dice' || look.draws(dt))) { const r = round; round = null; ends(r); } }
        if (input.device === 'gamepad') { const pad = navigator.getGamepads?.().find((p) => p?.connected), x = Math.abs(pad?.axes[0] ?? 0) > 0.5 ? Math.sign(pad!.axes[0]!) : pad?.buttons[15]?.pressed ? 1 : pad?.buttons[14]?.pressed ? -1 : pad?.buttons[0]?.pressed && sat > 0.4 ? 9 : 0; if (x && x !== turned) table.pad(x === 9 ? 0 : x); turned = x; }
        return up && !round ? 'done' : 'on';
      },
      lens: () => { const tall = game.camera.aspect < 1, s = tall ? 0.42 : 0.62; return shot(placed(spot, 0.86 + (tall ? 0.52 : 0.2), tall ? 1.95 : 1.62, s), placed(spot, -0.12, tall ? 0.62 : TOP - 0.06, -0.04), tall ? 52 : 50, game.camera.aspect); },
      body: () => ({ pos: { x: SEAT.at.x, y: SEAT.at.y, z: SEAT.at.z }, facing: SEAT.facing, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'sit', seat: STOOL, armed: false, action: null, clip: null, blow: null, lookAt: placed(spot, 0, TOP, 0) }),
      stop() { on = false; up = false; round = null; look.shaken = 0; look.lifted = 1; look.played = false; look.stake(0); table.shuts(); input.letGo(); input.blocked = false; input.consume('interact', 9); if (input.device === 'desktop') input.lock(); },
    };
    if (!o.plays(playing)) return; on = true; up = false; look.played = true; game.put({ at: placed(spot, 0.92, M.bodySkin, 0), facing: SEAT.facing }); input.letGo(); input.blocked = true; if (document.pointerLockElement) document.exitPointerLock(); table.opens();
  };
  return { pin: { id: ID, kind: 'activity', at: spot.at, name }, offer: { id: ID, at: { x: SEAT.at.x, y: SEAT.at.y, z: SEAT.at.z }, reach: 1.7, word, press: sits }, end() { removeEventListener('keydown', key); table.stop(); look.stop(); } };
}
export default {
  id: 'tables',
  async begin(o) {
    const { tables } = o.ground; if (!tables?.length) return; const all = await Promise.all(tables.map((t) => sitsAt(o, t))); o.marks(all.map((x) => x.pin)); o.offers(all.map((x) => x.offer));
    return { end() { for (const x of all) x.end(); } };
  },
} satisfies Part;
