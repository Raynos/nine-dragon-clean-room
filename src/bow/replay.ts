import type { OneGame } from '../../pages/one/game';
import type { Playing } from '../../pages/one/types';
import type { Foe } from '../foes/foe';
import { OWN } from '../foes/kinds';
import { SixTen } from '../one/m2/line';
import { within } from '../one/m2/words';
import type { CityKing } from '../rides/city-king';
import { AHEAD, line, TRACK } from '../rides/city-train';
import { comesTo } from '../zone/city/now';
import type { Zone } from '../zone/open';
import type { Harness } from '../zone/parts/bow';
import type { Counter } from '../zone/shops/stand';
import { trainWith, type Drill } from './rail';
import { ArcView } from './view';

/** Same platform, cars, moving combat and signal arms as M2. There is no
 * mission here. Nothing can complete a beat or award the brown bag. */
export type Stop = 'king' | 'car';
const START = { x: 165, y: TRACK.y, z: TRACK.z };

function aboard(game: OneGame, six: SixTen, stop: Stop, leave: (message: string) => void): Drill {
  const { fight, input, hero } = game, { fighter } = fight, arc = fighter.arc!;
  let king: CityKing | undefined, begun = false, over = false;
  const thieves: Foe[] = [];
  six.on(true);
  six.train.stands(START.x + AHEAD);
  six.nine.door(false); six.nine.hatch(false);
  if (stop === 'king') {
    king = six.king(fighter.level);
    arc.signal = () => king?.due != null || king?.passing.duck.run ? 'Low signal. Dodge under it.' : undefined;
  } else {
    six.puts('start');
    for (const id of ['first', 'second'] as const) {
      const { at, facing } = six.nine.mark(id);
      const own = id === 'first' ? { ...OWN.cleaver, hp: OWN.cleaver.hp * 1.7 } : OWN.cleaver;
      thieves.push(fight.spawn('cleaver_boy', fighter.level, at, { nav: six.nine, facing, own, unpaid: true }));
    }
  }
  const trial: Drill = {
    game, hands: 'all',
    get count() { return arc.signal?.() ?? (king ? '6:10 · Rail King practice' : '6:10 · Car nine practice'); },
    prompt: { press: 'interact', text: 'Back to smith' },
    tick() {
      if (over) return 'done';
      if (input.consume('interact')) { trial.end(); return 'done'; }
      if (!begun) {
        begun = true;
        if (king) king.begins();
        else { six.goes('west', 3); for (const foe of thieves) foe.wake(); }
      }
      game.tick(trial, false);
      if (!fighter.alive || fighter.down || hero.dead || king && hero.pos.y < king.mine.at.y - 2.5) {
        finish('Practice over. You kept your gear.'); return 'done';
      }
      if (king ? king.yielded : thieves.every(f => !f.alive || f.yielded)) {
        finish('Practice complete. Back at the counter.'); return 'done';
      }
      return 'on';
    },
    draw(dt, k) { six.draw(dt, k); },
    end() { finish('Back at the counter.'); },
    stop() { over = true; arc.cancel(); input.letGo(); input.rangedMode = game.cam.aims = false; },
  };
  function finish(message: string) {
    if (over) return;
    trial.stop(); leave(message);
  }
  return trial;
}

/** The town holds the counter while the page renders a private fight.
 * All exits, including a load failure, return the train and its hitboxes.
 * Suppress the handoff on page leave, when the old counter is gone. */
export function replay(o: Zone, c: Counter, h: Harness, stop: Stop, back: () => void): void {
  const street = o.game as OneGame, { covered, input } = o;
  const say = (text: string) => o.mmo.note({ type: 'say', text });
  if (!street.comesIn || !covered || line.taken || !o.calm || o.haul.harness !== h || h.active !== 'arc' || !h.owned.includes('arc')) {
    say('Fit the Arc and return when the line is free.'); back(); return;
  }
  const at = { ...street.hero.pos };
  let copy: Awaited<ReturnType<OneGame['rehearsal']>> | undefined, six: SixTen | undefined;
  let arrived = false, stopped = false, message = '';
  const clear = (): void => {
    street.drill?.stop();
    street.drill = null;
    six?.stop(); six = undefined;
    copy?.stop(); copy = undefined;
  };
  const hold: Playing = {
    hands: 'none', tick: () => arrived ? 'done' : 'on',
    stop() { stopped = true; clear(); },
  };
  if (!o.plays(hold, () => {
    if (message) say(message);
    if (o.near(c.at, c.reach + .5) && !o.fight.fighting) back();
  })) { say('Finish this exchange first.'); return; }
  const home = async () => {
    clear();
    if (!stopped) await within(comesTo(at));
  };
  const failed = (e: unknown) => {
    console.warn('The 6:10 practice stopped:', e);
    clear(); message = 'The line is closed. Try again at the counter.'; arrived = true;
  };
  const leave = (s: string) => {
    message = s;
    void covered(home, { place: 'city', name: 'The smith' }).then(() => { arrived = true; }, failed);
  };
  void covered(async () => {
    try {
      await within(comesTo(START));
      if (stopped) return;
      copy = await street.rehearsal();
      if (stopped) { clear(); return; }
      const { game } = copy;
      if (line.taken || !trainWith(o.fight, game.fight, o.haul.harness)) throw Error('The line or fitting has changed');
      game.extras.add(new ArcView(game, o.haul, input));
      six = new SixTen(game);
      await within(six.readies());
      if (stopped) { clear(); return; }
      input.letGo();
      street.drill = aboard(game, six, stop, leave);
    } catch (e) {
      await home();
      throw e;
    }
  }, { place: 'city', name: 'The 6:10 · Practice' }).catch(failed);
}
