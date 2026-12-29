// A second neighbourhood keeps a physical trace of the crossing. No reading or visiting pays the event again.
import type { Vec } from '../../core/hook';
import { on } from '../../districts/coffin-row/where';
import { storyHolds } from '../big';
import type { Running, Zone } from '../open';
import { Cast } from '../stories/cast';
import { Props } from '../stories/props';
import { streetLife, type StreetResult } from '../street-life';
import { aftermath } from './away';
import { worker } from './cast';
import { hatch } from './hatch';
import { causes, freightReport, incidents, onFreight, type PublicCause } from './sites';
import { distance } from './work';
import * as art from './props';

export function landing(district: string): PublicCause | undefined {
  return district === 'rope-street' ? 'on-the-cart' : causes.find(id => incidents[id].receives === district);
}

type Word = [string, string];
type Tale = { spot: string; won: Word; lost: Word; left: Word; mend: string };
const tales: Record<PublicCause, Tale> = {
  'on-the-cart': {
    spot: 'hall',
    won: ['Show the porter the bed knot', '“Two turns and a tuck. We got that bed past twelve corners without waking her.”'],
    lost: ['Read the chalk number', 'Seventy-two in a square. The porter has the boards ready to come off.'],
    left: ['Tighten the birdcage strap', '“Listen for the bell at the foot of West Market. The bed still needs a dry place.”'],
    mend: 'The porter has tied the last blue binding round the key.',
  },
  'one-tap': {
    spot: 'head',
    won: ['Follow the red bucket', 'Two colours of cord on one handle. Both queues leave their cups at one bench now.'],
    lost: ['Lift the double yoke', '“Water weighs twice as much two rings down. Don’t let them keep that padlock.”'],
    left: ['Read the chalk on the tin', '“Evens go first tomorrow. Nobody has to take turns if we can get a second draw.”'],
    mend: 'A second tin has been carried back to the bench. The chalk is washing off.',
  },
  'last-boat-up': {
    spot: 'noodles',
    won: ['Buy noodles from the third boat', '“I kept the stock boiling all the way up.”'],
    lost: ['Trace a name on the baggage', 'Behind the shut flood doors, six painted prows. The families here still need the names.'],
    left: ['Read the ladder tally', 'One ladder short. A painter still swings beside the burial stair.'],
    mend: 'Each household has signed for the things it could bring.',
  },
  'lamp-line': {
    spot: 'view',
    won: ['Count the white strokes', 'Four strokes on the station table. A wet paw print beside the last.'],
    lost: ['Turn the broken search lamp', '“We marked the turning point twice. Take the next search light there first.”'],
    left: ['Count the burnt wicks', 'The searchers brought the wicks back in a cloth. Their empty tins are still in the lane.'],
    mend: 'The returning group has set its lamp on the west table.',
  },
  'the-knot': {
    spot: 'camp',
    won: ['Check the red rope order', 'Seven coils in red, all going to one street in Hanging Village.'],
    lost: ['Count the unused hooks', '“All four hooks came back. Now we need good beams where they’re moving.”'],
    left: ['Unroll the plank measure', 'One end is marked a storey down. The other is marked a hand too low.'],
    mend: 'Gold Street has sent another length for the new entrance.',
  },
  payday: {
    spot: 'gate',
    won: ['Turn out a sleeve for sale', 'An unpaid guard left a brass button in the hem. The rest of the coat went for rice.'],
    lost: ['Compare the two prices', 'Fresh paste and an extra zero. The old slip is still under there.'],
    left: ['Look inside a new coat', '“They stitched the delivery route right through this lining. Take it to the bridge.”'],
    mend: 'An empty cage has brought back a list of the real prices.',
  },
  runaway: {
    spot: 'lip',
    won: ['Match the keeper’s flag', '“See it on the high roof? The blade holds. It hasn’t turned an engine since.”'],
    lost: ['Feel the cut line', 'Every end has snapped in the same gust. There’s a place for a marker at the bare mast.'],
    left: ['Read the broken hub tag', '“We lost a blade and its hub. Meet the clear-up crew by the lone pine after dawn.”'],
    mend: 'The keepers have returned their borrowed line.',
  },
  blackout: {
    spot: 'tea',
    won: ['Read the night meal ticket', 'The porters have put out an extra setting by the public scale.'],
    lost: ['Find the two handprints', '“One of us on each end. We took every parcel down by hand.”'],
    left: ['Count the lanterns on loan', 'Seven lanterns went to the gate. The high stalls lost the last trade of the night.'],
    mend: 'The day porter signed the equipment back in.',
  },
};

const thirds = [-115.41, -109.46, -103.52, -97.58, -85.79, -74.32];
const third = on('low', thirds[2]!, 1.67, .05);
const cook = on('low', thirds[2]! + 1.24, 4.13, -.4);
function flotilla(p: Props): void {
  thirds.forEach((z, i) => {
    const at = on('low', z, 4.17, i === 2 ? -.4 : -2.48 - (i % 2) * .48);
    const g = p.add(art.boat(i), at); g.name = 'boat/' + (i + 1); g.visible = true;
    const line = p.add(art.davit(150 - at.y), at); line.visible = true;
  });
  const tray = p.add(art.meal, on('low', thirds[2]!, 2.5, .37), Math.PI / 2);
  tray.name = 'third-boat-counter'; tray.visible = true;
}
const trace = (id: PublicCause, how: StreetResult, fixed: boolean): art.Draw => {
  const good = how === 'won' || fixed, lost = how === 'lost';
  switch (id) {
    case 'on-the-cart': return good ? art.post(true) : lost ? art.tick : art.cage;
    case 'one-tap': return art.pails(good, lost);
    case 'last-boat-up': return lost ? art.cage : art.post(good);
    case 'lamp-line': return good ? art.lamp(true) : lost ? art.lamp(false) : art.tick;
    case 'the-knot': return lost ? art.hooks : art.post(good);
    case 'payday': return lost ? art.tick : art.coats(good);
    case 'runaway': return good ? art.flagPost : lost ? art.post(false) : art.wheel;
    case 'blackout': return good ? art.meal : lost ? art.pails(false, true) : art.lamp(true);
  }
};

export async function receiving(o: Zone, id: PublicCause): Promise<Running> {
  const life = streetLife(o.visit), account = tales[id];
  let refresh = 0, last = '', ended = false, props: Props | undefined;
  const keeper = id === 'last-boat-up' && aftermath(o.visit, id)?.result === 'won' ? new Cast(o.game) : undefined;
  if (keeper) {
    try { await keeper.makes('soup', worker('last-boat-up', false), async () => {}); }
    catch (e) { keeper.stop(); throw e; }
  }
  const boat = id === 'last-boat-up' ? hatch(o, { id: 'third-boat', at: third, by: cook, reach: 1.8, stand: null },
    'The third boat', 'Hot from the winch road', ['beef-noodles', 'wonton-soup']) : undefined;
  const show = (): void => {
    const event = aftermath(o.visit, id), how = event?.result;
    if (!event || !how) return;
    const fixed = !!event.repaired, stamp = event.occurrence + '/' + how + '/' + fixed;
    if (stamp === last) return;
    const market = id === 'last-boat-up' && how === 'won';
    const spot = o.ground.id === 'rope-street' ? 'road' : account.spot;
    const anchor = o.game.marks[spot];
    if (!anchor && !market) return;
    const at: Vec = market ? third : { x: anchor!.at.x + .64 * Math.cos(anchor!.facing), y: anchor!.at.y - .035, z: anchor!.at.z - .64 * Math.sin(anchor!.facing) };
    props?.stop(); last = stamp;
    const p = props = new Props(o.game);
    if (market) {
      flotilla(p);
      keeper?.put('soup', { ...cook, facing: -Math.PI / 2, hangs: true });
    }
    else {
      keeper?.hide('soup');
      const a = p.add(trace(id, how, fixed), at, anchor!.facing);
      a.name = 'witness/' + id + '/' + how; a.visible = true;
    }
    void p.readies().catch((e: unknown) => { if (last === stamp) console.warn('Receiving street', e); });
    const fromHall = id === 'blackout' && onFreight(event);
    const [word, words] = account[how], key = 'witness/' + id;
    const current = (): boolean => {
      if (ended || last !== stamp) return false;
      const fresh = aftermath(o.visit, id);
      return fresh?.occurrence === event.occurrence && fresh.result === how && !!fresh.repaired === fixed;
    };
    o.offers([{ id: key, word, at, waits:3, reach: 1.65, press() {
      if (!o.calm || storyHolds(o) || o.mmo.shop || distance(at, o.game.hero.pos) > 1.8 || !current()) return;
      if (life.start(key, { occurrence: event.occurrence, step: 'seen', where: o.ground.id })) {
        life.finish(key, event.occurrence, { result: how });
        o.soon();
      }
      const thanks = id === 'blackout' && how !== 'won' && (event.progress ?? 0) > 0 ? ' They counted your help on the lower shift.' : '';
      o.mmo.note({ type: 'say', text: (fixed ? account.mend : fromHall ? freightReport[how] : words) + thanks });
      o.game.sound(market ? 'cup' : 'block', at);
      if (market) boat?.open(current);
    } }]);
  };
  return {
    tick(dt) {
      if (ended) return;
      boat?.tick();
      if ((refresh -= dt) <= 0) { refresh = .5; show(); }
    },
    end() { if (ended) return; ended = true; last = ''; boat?.end(); props?.stop(); keeper?.stop(); o.offers([]); },
  };
}
