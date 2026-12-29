// A manual wheel and a balance with no twitch window. Resolve against the hero's feet at the
// time of the press, never against the last drawn frame. Each click is a safe point to leave.
import type { Zone, Offer } from '../../open';
import { stops } from '../../../districts/meal-rail/site';
import { settle, take, turn, type Life } from '../work';
import { BALANCE, BOWL, balance, bowl } from './orders';
import { balanceAt, NOTCHES } from './line';

export function workshop(o: Zone, life: Life): () => void {
  const { game } = o, now = () => o.visit.city.clock.now;
  const tell = (text: string) => o.mmo.note({ type: 'say', text });
  const click = () => game.sound('hit_metal', stops.bearing);
  let last = '';
  function show(): void {
    const order = life.read(BOWL), job = life.read(BALANCE);
    const pin = !order?.result && order?.step === 'pin' && o.near(stops.bearing, 5);
    const scale = !job?.result && job?.step === 'level' && o.near(stops.treadle, 5);
    const close = !job?.result && job?.step === 'catch' && o.near(stops.vent, 4);
    const count = Math.min(order?.progress ?? 0, NOTCHES);
    const load = balanceAt(game.hero.pos.x, job?.occurrence ?? 1);
    const landed = close && now() >= job.updated + 6;
    const key = pin ? 'pin-' + count : scale ? 'beam-' + load.word : close ? landed ? 'unload' : 'coming' : 'off';
    if (last === key) return;
    last = key;
    const offers: Offer[] = [];
    if (pin) offers.push({
      id: 'meal-bearing', at: stops.bearing, reach: 1.8,
      word: count === NOTCHES ? 'Seat the pin' : 'Crank · ' + count + ' / ' + NOTCHES,
      press() {
        const t = turn(life, bowl, now()), at = life.read(BOWL);
        if (!o.calm || !t || t.step !== 'pin' || !at || (at.progress ?? 0) !== count || !o.near(stops.bearing, 1.8)) return;
        if (count < NOTCHES) {
          if (!life.advance(BOWL, t.occurrence, { step: 'pin', progress: count + 1 })) return;
          if (count + 1 === NOTCHES) tell('Groove aligned. Push the pin in.');
        } else {
          const result = take(life, bowl, t, 0, now());
          if (!result?.changed) return;
          tell(result.reply);
        }
        click(); o.soon(); show();
      },
    });
    if (scale) offers.push({
      id: 'meal-level', at: stops.treadle, reach: 2.12, word: load.word,
      press() {
        const t = turn(life, balance, now());
        if (!o.calm || !t || t.step !== 'level' || !o.near(stops.treadle, 2.12)) return;
        const foot = balanceAt(game.hero.pos.x, t.occurrence);
        if (!foot.level) { tell(foot.word + ' until the pointer sits between the two marks.'); return; }
        const answer = take(life, balance, t, 0, now());
        if (answer?.changed) {
          game.sound('bell', stops.treadle); tell(answer.reply); o.soon(); show();
        }
      },
    });
    if (close) offers.push({
      id: 'meal-unload', at: stops.vent, reach: 2, word: landed ? 'Unhook the load' : 'Watch the return',
      hold: landed ? .36 : undefined,
      press() {
        const t = turn(life, balance, now()), current = life.read(BALANCE);
        if (!o.calm || !t || t.step !== 'catch' || !current || current.occurrence !== job.occurrence || !o.near(stops.vent, 2)) return;
        if (!landed || now() < current.updated + 6) { tell('The load is still on the line.'); return; }
        const answer = take(life, balance, t, 0, now());
        if (!answer?.changed) return;
        settle(life, balance, (kind) => o.haul.gives(o.visit.earner.errand(kind), balance.name, balance.id));
        if (o.mmo.followed === balance.id) o.mmo.follows?.(null);
        tell(answer.reply); game.sound('bell', stops.vent); o.soon(); show();
      },
    });
    o.offers(offers);
  }
  return show;
}
