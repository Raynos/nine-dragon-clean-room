import { TOLL, TOLL_BACK } from '../../../districts/west-market/toll';
import { east } from '../../../districts/west-market/where';
import type { Offer, Zone } from '../../open';
import { Instrument } from '../hands';
import { settle, take, turn, type Life, type Ticket, type Work } from '../work';
import { BASKET, basket } from './basket';
import { Carry, lift } from './carry';
import { nameRing, nextRing, strike } from './chime';
import { pole, towel } from './jobs';
import { shoe } from './shoe';
import { stops } from './stops';

type Stop = keyof typeof stops;
function sit(o: Zone): boolean {
  const facing = east(87.5) * Math.PI / 180;
  let elapsed = 0;
  return o.plays({
    hands: 'none', use: () => null,
    get prompt() { return elapsed > .48 ? { press: 'interact' as const, text: 'Get up' } : null; },
    tick(dt) {
      elapsed += dt;
      const { x, y } = o.input.move;
      return elapsed > .48 && (Math.hypot(x, y) > .33 || o.input.consume('interact')) ? 'done' : 'on';
    },
    body: () => ({ pos: { ...stops.seat }, facing, vel: { x: 0, y: 0, z: 0 },
      grounded: true, mode: 'sit', seat: .44, armed: false, action: null, clip: null, blow: null }),
    stop() { o.input.letGo(); o.input.consume('interact', 9); },
  });
}

/** A stale offer, another load and a missed step all leave the fork intact. */
export function hands(o: Zone, life: Life) {
  const now = () => o.visit.city.clock.now, { hero } = o.game;
  const tell = (text: string) => o.mmo.note({ type: 'say', text });
  const clear = () => o.visit.city.campBack(TOLL, TOLL_BACK) > 0;
  const carry = new Carry(o, life);
  let live = true, offered = '';
  function beside(t: Ticket): boolean {
    const p = stops[t.at as Stop];
    return !!p && o.near(p, 1.28) && Math.abs(hero.pos.y - p.y) < .45 && hero.grounded;
  }
  function show(key: string, offer?: Offer): void {
    if (offered === key) return;
    offered = key;
    o.offers(offer ? [offer] : []);
  }
  function local() {
    return live && !carry.pack && o.calm && !o.film && hero.grounded &&
      o.near(stops.porch,1.56) && life.read(BASKET)?.choice==='low';
  }
  // Fook leaves the counter open to anyone. Testing it moves the same pin
  // after a return, without reopening the work order or collecting a wage.
  function reweigh() {
    if(!local() || offered!=='counter')return;
    const hand=new Instrument(BASKET,basket.turns.quiet.tool!);
    if(o.plays(hand.use(o,stops.porch),how=>{
      if(how==='done' && hand.done && local())
        tell('Two tokens, one weight. “If either handle pulls again, bring it straight back here.”');
    }))show('');
  }
  function rest() {
    return live && !carry.pack && o.calm && !o.film && hero.grounded && !hero.how &&
      o.near(stops.seat,1.28) && Math.abs(hero.pos.y-stops.seat.y)<.45 &&
      life.read(shoe.id)?.choice==='together';
  }
  function copper() {
    return live && !carry.pack && o.calm && !o.film && hero.grounded && o.near(stops.copper,1.27);
  }
  function act(work: Work, t: Ticket, index: number): void {
    if (!live || !o.calm || o.film || !beside(t)) return;
    const actual = turn(life, work, now());
    if (actual?.step !== t.step || actual.occurrence !== t.occurrence) return;
    if (work === basket && !index && !clear()) return;
    if (work.kind === 'job') {
      if (!carry.ready(t)) return;
      if (lift(t.step) && !carry.pick(work, t)) {
        tell('Set down what you are carrying first.');
        return;
      }
    }
    if (work === shoe && (hero.how || !sit(o))) return;
    const result = take(life, work, t, index, now());
    if (!result?.changed) {
      if (work.kind === 'job' && lift(t.step)) carry.free();
      return;
    }
    if (work.kind === 'job' && !lift(t.step) && t.step !== 'snag') carry.free();
    if (life.read(work.id)?.result) {
      settle(life, work, k => o.haul.gives(o.visit.earner.errand(k), work.name, work.id));
      if (o.mmo.followed === work.id) o.mmo.follows?.(null);
    }
    tell(result.reply);
    o.game.sound('quest_step', stops[t.at as Stop]);

    o.soon();
    show('');
  }
  carry.parked(towel.id);
  carry.parked(pole.id);
  return {
    tick(dt: number) {
      if (!live) return;
      if (!carry.steady(dt)) {
        carry.reset();
        if (o.calm && !o.film) tell('Safe on the last fork. You can lift again there.');
      }
      if (!o.calm || o.film) return show('');
      for (const work of [basket, towel, pole, shoe]) {
        if (!life.read(work.id) || (carry.pack && carry.pack.work !== work)) continue;
        const t = turn(life, work, now());
        if (!t?.manual || !beside(t) || (work.kind === 'job' && !carry.ready(t))) continue;
        const i = work === basket && !clear() ? 1 : 0;
        const key = [work.id, t.step, t.occurrence, i].join('/');
        return show(key, {
          id: key, at: stops[t.at as Stop], reach: 1.28,
          word: i ? 'Call witnesses instead' : t.word, hold: t.hold,
          press() { if (key === offered) act(work, t, i); },
        });
      }
      if(local())return show('counter',{
        id:BASKET+'/counter', at:stops.porch, reach:1.56, word:'Test Fook’s scale', press:reweigh,
      });
      if(rest())return show('bench',{
        id:shoe.id+'/bench', at:stops.seat, reach:1.28, word:'Sit with the porter again',
        press(){ if(offered==='bench' && rest() && sit(o))show(''); },
      });
      if(copper()){
        const k=nextRing(o.visit), key='market/copper/'+k;
        return show(key,{
          id:key,at:stops.copper,word:nameRing(k),reach:1.27,
          press(){if(offered===key && copper() && strike(o,k))show('');},
        });
      }
      show('');
    },
    end() {
      live = false;
      carry.reset();
      show('');
    },
  };
}
