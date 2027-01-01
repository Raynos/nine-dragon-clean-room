// The square can stream out while the courier is gone. Keep the catch
// with his belongings, and hang it from the stall only on a real return.
import { counter, hawker, peg } from '../neighbourhood/dragon-gate/kite-stall';
import type { Ahead } from '../../look/ahead';
import { album } from '../../photos/album';
import { KitePrints } from '../neighbourhood/dragon-gate/kite-prints';
import { kiteView, swallowView, printView } from '../neighbourhood/dragon-gate/approach';
import { showIn } from '../neighbourhood/dragon-gate/show';
import { KiteSeller } from '../neighbourhood/dragon-gate/kite-seller';
import { keepSilk, type Keeper, type Silk } from '../neighbourhood/dragon-gate/silk';
import type { Offer, Part } from '../open';
import { streetLife } from '../street-life';

const red = 'secret/dragon-gate/red-kite', jade = 'secret/dragon-gate/jade-kite';
const ticket = { red, jade };
const colours: readonly Silk[] = ['red', 'jade'];
const reach = 2.4;
const settle = 12; // Let the last embers and their echoes die out, even after a skip.

export default {
  id: 'kites', places: ['city'],
  begin(o) {
    if (o.inside) return;
    const { game, visit } = o, life = streetLife(visit), seller = new KiteSeller(game);
    const entry = (silk: Silk) => life.read(ticket[silk]);
    const pending = () => colours.filter(c => entry(c)?.step === 'caught' && !entry(c)?.result);
    let bag = pending(), offer: Offer | null = null, live = true, called = false;
    let paired = colours.every(c => entry(c)?.result === 'won'), rest = 0;
    let giving: { silk: Silk[]; time: number } | null = null;
    const keeper: Keeper = {
      available(silk) { return live && !entry(silk); },
      take(silk) {
        if (!live || !life.start(ticket[silk], { occurrence: 1, step: 'caught' })) return;
        bag = pending();
        called = false;
        clear();
        o.soon();
      },
      hook(silk) { return entry(silk)?.result === 'won' ? peg[silk] : null; },
      parcel(silk) {
        if (!live) return null;
        if (bag.includes(silk)) return 0;
        if (!giving) return null;
        const n = giving.silk.indexOf(silk);
        return n < 0 ? null : Math.max(0, giving.time - n * .14);
      },
    };
    const leave = keepSilk(game.scene, keeper);
    const { view } = game as { view?: Partial<Pick<Ahead,'makes'>> };
    const prints = new KitePrints(game.scene,album,clear,undefined,root => view?.makes?.(root));
    let accepting = false;

    function clear() {
      if (!offer) return;
      offer = null;
      o.offers([]);
      o.marks([]);
    }
    function give() {
      if (!bag.length || !live || !o.calm || !game.hero.grounded || !o.near(counter, reach)) return;
      const handed = bag.filter(c => life.finish(ticket[c], 1, { result: 'won' }));
      bag = pending();
      clear();
      if (!handed.length) return;
      const both = paired = !!keeper.hook('red') && !!keeper.hook('jade');
      if (both) {
        rest = settle;
        o.haul.gives(visit.earner.errand('job'), 'A pair of kites');
      }
      o.soon();
      seller.hang(handed[0]!, both);
      const other = handed[0] === 'red' ? 'jade' : 'red';
      const line = both
        ? '“Two kites, two children. Now I can go home without picking a favourite.”'
        : '“My youngest made that one. Seen a ' + other + ' kite up there too?”';
      const reply = () => { if (live) o.mmo.note({ type: 'say', text: line }); };
      const shot = kiteView(game.cam, o.fight.phys, game.camera.aspect, both ? 'pair' : handed[0]!);
      if (!shot) return reply();
      // Only the visible handover uses this clock. Loading a save or
      // skipping the shot always finds the silk already on its peg.
      const pass = { silk: handed, time: 0 };
      giving = pass;
      const finish = () => { if (giving === pass) giving = null; };
      if (!o.plays({
        hands: 'none',
        lens: () => shot.at(pass.time),
        tick(dt) { pass.time += dt; return pass.time < shot.secs ? 'on' : 'done'; },
        skip() { pass.time = shot.secs; finish(); },
        stop: finish,
      }, reply)) { finish(); reply(); }
    }
    // The seller can request another firing. No delivery, payout or
    // album write here. The ordinary shutter takes the player's picture.
    function ready() {
      return live && rest <= 0 && o.calm && game.hero.grounded && o.near(counter, reach) && showIn(game.scene)?.swallows;
    }
    function admire(gift: boolean) {
      const photo = prints.shown;
      if (!photo || !ready()) return;
      const reply = () => {
        if (live && gift) o.mmo.note({type:'say',text:'“They keep asking whose flew higher. I’ll let them argue.”'});
      };
      if (gift) {
        seller.wave();
        game.sound('lantern-paper',{ ...counter, y:251.58 });
      }
      let t = 0, waiting = 0;
      const end = 4.1;
      if (!o.plays({
        hands:'none',
        lens: () => prints.drawn ? printView(game.camera.aspect,photo.width,photo.height,t) : null,
        tick(dt) {
          if (t >= end || prints.shown !== photo) return 'done';
          // The workshop may have handed the colour pipeline to the
          // driver without a frame ever containing this photograph.
          if (!prints.drawn) return (waiting += dt) < 2 ? 'on' : 'done';
          t += dt;
          return t < end ? 'on' : 'done';
        },
        skip() { t = end; },
        stop() { t = end; },
      },reply)) reply();
    }

    function share(id: string) {
      accepting = true;
      clear();
      void prints.give(id).then(ok => {
        accepting = false;
        if (!ready()) return;
        if (ok) admire(true);
        else o.mmo.note({type:'say',text:'“I can’t see the print. Still got the negative?”'});
      });
    }

    function watch() {
      if (accepting || !ready()) return clear();
      if (offer) return;
      const id = prints.waiting, photo = prints.shown;
      const encore: Offer = {
        id: 'kites/swallows', at: id ? { ...counter,z:113.79 } : counter, reach, word: 'Watch swallow fireworks', shut: false,
        press() {
          const fire = ready();
          if (!fire || offer !== encore) return;
          const shutter = { press: 'photo' as const, text: 'Take a photo' };
          const start = album.revision;
          let age = 0;
          const end = 7.45;
          if (!o.plays({
            hands: 'none',
            lens: () => swallowView(game.camera.aspect),
            get prompt() { return age >= 2.8 && age < 6.3 && !album.caught('swallows',start) ? shutter : null; },
            tick(dt) { age += dt; return age < end ? 'on' : 'done'; },
            skip() { age = end; },
            stop() { age = end; },
          })) return;
          rest = settle;
          clear();
          fire();
        },
      };
      offer = encore;
      // Step toward the jade tail for another show, or under the red
      // bird to study the gift. There is no automatic shutter or trade.
      if (id) {
        o.offers([{
          id:'kites/share', at:counter, reach, word:'Give swallow print', shut:false,
          press() { if (offer === encore && ready()) share(id); },
        },encore]);
      } else if (photo) {
        o.offers([encore,{
          id:'kites/print', at:{ ...counter,z:112.23 }, reach, word:'Look at print', shut:false,
          press() { if (offer === encore && prints.shown === photo) admire(false); },
        }]);
      } else o.offers([encore]);
    }
    return {
      tick(dt: number) {
        seller.tick(dt);
        if (paired) {
          if (rest > 0) rest -= dt;
          void prints.step(dt,o.near(counter,35) && !!showIn(game.scene)?.swallows);
          return watch();
        }
        if (!bag.length || !o.calm || !game.hero.grounded) return;
        const what = bag.length === 2 ? 'both kites' : bag[0] + ' kite';
        if (!offer) {
          const parcel = bag;
          offer = {
            id: 'kites/' + bag.join('/'), at: counter, reach, word: 'Return ' + what, shut: false,
            press() { if (parcel === bag) give(); },
          };
          o.offers([offer]);
          o.marks([{ id: 'kites', kind: 'giver', name: 'Kite seller', quest: 'ready', at: hawker, district: 'dragon-gate' }]);
        }
        if (!called && o.near(counter, 6)) {
          called = true;
          seller.wave();
          const call = bag.length === 2 ? 'Both my kites!' : 'My ' + what + '!';
          o.mmo.note({ type: 'say', text: '“' + call + ' Here, under the striped awning!”' });
        }
      },
      end() { live = false; prints.clear(); clear(); seller.clear(); leave(); },
    };
  },
} satisfies Part;
