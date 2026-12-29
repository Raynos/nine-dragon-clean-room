import { card } from '../../../districts/mask-yard/card';
import { stands } from '../../city/now';
import type { Running, Zone } from '../../open';
import { take, turn, type Life } from '../work';
import { leaving, open } from './conditions';
import { programme } from './programme';
import { bearing, incline, stops } from './stops';

export function aim(yaw: number, pitch: number): string | null {
  const offset = Math.atan2(Math.sin(yaw - bearing + Math.PI), Math.cos(yaw - bearing + Math.PI));
  if (Math.abs(offset) > .3) return offset > 0 ? 'Turn right until the cuts meet' : 'Turn left until the cuts meet';
  if (pitch < incline - .3) return 'Look up through the saw cuts';
  if (pitch > incline + .3) return 'Lower your eyes to the cuts';
  return null;
}

// Look through the hanging flats with the player's own camera. Nothing
// takes the hands. Step back or look away and the offered reading changes.
export function sight(o: Zone, life: Life): Running {
  const { game, visit } = o, at = stops.slit;
  const nearby = () => game.hero.grounded && o.near(at, 1.38) &&
    Math.abs(game.hero.pos.y - at.y) < .42 && stands(card.id) && o.calm && !o.film && open() && !leaving(visit.quests);
  const now = () => visit.city.clock.now;
  let wait = 0, last = '', ended = false;
  const clear = () => { if (last) { last = ''; o.offers([]); } };
  return {
    tick(dt) {
      if (ended || (wait -= dt) > 0) return;
      wait = .17;
      if (!nearby()) { clear(); return; }
      const t = turn(life, programme, now());
      if (!t || t.step !== 'look') { clear(); return; }
      const word = aim(game.cam.yaw, game.cam.pitch) ?? t.word;
      const key = programme.id + '/' + t.at + '/' + word;
      if (key === last) return;
      last = key;
      o.offers([{
        id: key, at, word, reach: 1.38, waits: 6,
        press() {
          if (ended || last !== key || !nearby()) return;
          const hint = aim(game.cam.yaw, game.cam.pitch);
          if (hint) { o.mmo.note({ type: 'say', text: hint + '. One gold rim should hide the other.' }); return; }
          const result = take(life, programme, t, 0, now());
          if (!result?.changed) return;
          clear();
          o.mmo.note({ type: 'say', text: result.reply });
          game.sound('table_tap', at);
          o.soon();
        },
      }]);
    },
    end() { ended = true; clear(); },
  };
}
