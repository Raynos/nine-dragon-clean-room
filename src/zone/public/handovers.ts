// No new errand when a delivery arrives. Its old decision is enough to change a working counter.
import { storyHolds } from '../big';
import type { Offer, Running, Zone } from '../open';
import { eats } from '../open/food';
import { stall } from '../shops/food';
import type { Counter } from '../shops/stand';
import { streetLife } from '../street-life';
import { distance } from './work';
import { delivery, stops, type byStreet, type Delivery, type Piece } from './shifts';
import { arrange } from './delivery';
import { askPair } from './callers';

type Use = [string, string, string];
function use(d: Delivery): Use | undefined {
  switch (d.piece) {
    // The fruit seller's clue already offers the little heads by the stair.
    case 'eaves': return;
    case 'credit': return ['Lift the till roll', 'Six names struck through in blue. Under each one, a thumbprint for the money back.', 'The sixth print belongs to a cook. There’s flour in it.'];
    case 'seconds': return ['Try a seconds apron', 'A hook under the seam. The old cloth bleeds in water, so the dyer sells it for half.', '“Turn the hook out when you wash it. Throw a white shirt in there and it comes out blue.”'];
    case 'shared': return ['Ring the supper bell', 'One pull. The striker bounces twice. Six households in the Well come down together.', '“We wrap that hammer in wool once the last load’s in. Hear how long it rings?”'];
    case 'loop': return ['Call the middle window', 'Pull one cord and only its own flag tips up. Even a sleeping house can take a bag.', '“Follow the loop past the chandler. Catch the brass iron when the pennant stands out.”'];
    case 'bench': return ['Tap the teaching strip', 'Two short knocks. A long one folds back on itself. That hook is how you spot the patch that turns blue.', '“The hook goes to the rinse gate. The other two stitches stay white.”'];
    case 'private': return ['Ask for the quiet way', 'Two taps. “We’ll mark the turns. East to the stair, down to the baskets and west to the lift.”', '“We’ve marked it again. Keep the vats on your left. Wait for the cage at the west sill.”'];
    case 'table': return d.late
      ? ['Buy the late soup', '“Last pot from the Four Towers kitchen. We waited till the whole table had eaten.”', '“Spring onion on yours? The late bowls go back on the first empty trolley.”']
      : ['Lift the supper ticket', 'The lid is tied down. Soup from the service hatch arrives at six in the evening.', 'Six at night to two in the morning. Even the night nurse can stop for a bowl.'];
    case 'pad': return ['Test the trolley brake', 'The felt pad takes the whole weight. “Set the rear wheels across the first step. Go down backwards.”', '“Two flights to a strip of felt. Keep the spare tucked under the tray.”'];
    case 'edge': return ['Pull the loose seam', 'The edge lifts a finger’s width before the thread catches. A longer hush between blades.', '“Room for the tip of a thumb. Any more and the first gust takes the stitch.”'];
    case 'pair': return ['Send the little parcel', 'Two lines take the load together. A red parcel lifts clear on the new draft from Engine Row.', '“See the second knot? That’s the stop. No need to lift the parcel higher than the doors.”'];
    case 'tickets': return ['Match the clipped corners', 'One corner gone for oilskin, two for cloth. The dyer finds your order by touch while the porters check their lights.', '“Run a thumb along the edge. The double cut is the wash load.”'];
    case 'winder': return ['Wind the spare cell', 'The mender turns off the charger. Each full turn pushes a brass stud under your hand.', '“Stop at the third stud. That leaves enough for one call even with the stalls dark.”'];
  }
}

function sound(p: Piece) {
  switch (p) {
    case 'shared': return 'bell';
    case 'table': return 'cup';
    case 'winder': case 'pad': case 'loop': return 'lever';
    case 'pair': return 'block';
    default: return 'table_tap';
  }
}

type Mount = ReturnType<typeof arrange> & { fitted: Delivery; offer?: Offer };
function same(a: Delivery, b: Delivery | undefined): boolean {
  return !!b && a.piece === b.piece && a.occurrence === b.occurrence && a.beside === b.beside && a.late === b.late;
}
export function handovers(o: Zone, counters: ReturnType<typeof byStreet>): Running {
  type Name = (typeof counters)[number];
  const active = new Map<Name, Mount>(), life = streetLife(o.visit);
  const ward = stops.ward;
  const soup: Counter = { id: 'late-soup', at: ward.at, by: ward.stand.at, reach: 1.65, stand: null };
  let eaten: string | undefined, refresh = 0, ended = false;
  let hatch: ReturnType<typeof stall> | undefined;
  // A shop button can outlive the landing or the supper shift. It must still belong
  // to this cook when it takes the money, even between refreshes.
  function serving(): boolean {
    return !!hatch && o.mmo.shop === hatch && o.calm && !storyHolds(o)
      && distance(ward.at,o.game.hero.pos) <= 1.66 && !!delivery(o.visit,'ward')?.late;
  }
  function shut(): void {
    if (hatch && o.mmo.shop === hatch) o.mmo.shop = null;
    hatch = undefined;
  }
  function open(): void {
    const shop = stall({ id: soup.id, name: 'The night hatch', word: 'Until two in the morning' },
      ['wonton-soup','rice-porridge'], o.visit, dish => { eaten = dish; shut(); o.soon(); });
    const buy = shop.buy;
    shop.buy = id => hatch === shop && serving() && buy(id);
    hatch = o.mmo.shop = shop;
  }
  function hand(name: Name, item: Mount): Offer | undefined {
    const d = item.fitted, words = use(d);
    if (!words) return;
    const [word, first, again] = words, { at } = stops[name];
    return { id: d.key, at, word, reach: 1.6, waits: 3, hold: d.piece === 'winder' ? 1.1 : .48, press() {
      if (!o.calm || o.mmo.shop || storyHolds(o) || active.get(name) !== item || distance(at, o.game.hero.pos) > 1.66) return;
      const now = delivery(o.visit,name);
      if (!same(d,now)) return;
      const seen = !!now?.seen;
      const showing = d.piece === 'private' && askPair(o.visit);
      if (!seen && life.start(d.key, { step: 'used', occurrence: d.occurrence, where: o.ground.id })) {
        life.finish(d.key, d.occurrence, { result: 'won', choice: d.piece });
        o.soon();
      } else if (showing) o.soon();
      item.turn();
      o.game.sound(sound(d.piece), at);
      o.mmo.note({ type: 'say', text: seen ? again : first });
      if (d.late) open();
    } };
  }
  function update(): void {
    let changed = false;
    for (const name of counters) {
      const d = delivery(o.visit,name), current = active.get(name);
      if (current ? same(current.fitted,d) : !d) continue;
      changed = true;
      current?.stop(); active.delete(name);
      if (!d) continue;
      const item: Mount = { ...arrange(o.game, stops[name].stand, d), fitted: d };
      active.set(name,item); item.offer = hand(name,item);
    }
    if (changed) o.offers(Array.from(active.values()).flatMap(i => i.offer ? [i.offer] : []));
  }
  function end(): void {
    ended = true; shut(); for (const i of active.values()) i.stop();
    active.clear(); o.offers([]);
  }
  try { update(); } catch (e) { end(); throw e; }
  return {
    tick(dt) {
      if (ended) return;
      if (hatch && !serving()) shut();
      if ((refresh -= dt) <= 0) { refresh = .4; update(); }
      if (eaten && !o.played && o.calm && o.plays(eats(o,eaten,soup))) eaten = undefined;
      for (const i of active.values()) i.tick(dt);
    }, end,
  };
}
