import type { Footfall } from '../audio/body-sounds';
import { tap } from '../core/haptics';
import type { Input } from '../core/input';
import { isRanged } from './data';
import { rebound } from './impact';
import type { Fight } from './fight';

/** Weight in the low motor, a metal edge in the high one. One blow can
 * strike several people at once. Keep its strongest contact, and never
 * leave a timer behind in a place the player has since left. */
export function impacts(fight: Fight, hand: Pick<Input, 'device' | 'blocked' | 'vibration'>): (step: Footfall) => void {
  let until = 0, last = 0;
  const pulse = (weight: number, edge: number, duration: number): void => {
    if (hand.device === 'desktop' || hand.blocked || !hand.vibration || globalThis.document?.hidden) return;
    const now = performance.now(), strength = weight + edge * .45;
    if (now < until && strength <= last) return;
    last = strength; until = now + Math.min(65, duration);
    if (hand.device === 'touch') {
      tap(hand, [Math.round(duration * .34)]);
      return;
    }
    try {
      const pad = globalThis.navigator?.getGamepads?.().find((p) => p?.connected);
      void pad?.vibrationActuator?.playEffect?.('dual-rumble', {
        duration, strongMagnitude: weight * hand.vibration, weakMagnitude: edge * hand.vibration,
      }).catch(() => { /* Disconnected during the pulse. */ });
    } catch { /* This frame has no access to a controller. */ }
  };
  fight.on((e) => {
    switch (e.type) {
      case 'rail_hit': {
        if (e.foe) break;
        const force = Math.min(1, e.speed / 8);
        pulse(.47 * force, (e.chain ? .56 : .28) * force, Math.round(24 + 58 * force));
        break;
      }
      case 'hit': {
        const h = e.hit;
        if (!h.stop || isRanged(h.weapon) || h.weapon === 'drop' || h.move === 'finisher') break;
        if (h.blocked) pulse(.08, .45, 36);
        else if (h.heavy || h.killed) pulse(.56, .32, 88);
        else pulse(.2, .27, 46);
        break;
      }
      case 'hurt': case 'scathed':
        if (e.how === 'down') pulse(.88, .45, 132);
        else if (e.how === 'stagger') pulse(.6, .37, 92);
        else pulse(.32, .18, 52);
        break;
      case 'parry': pulse(e.tell.attack.heavy ? .62 : .25, e.precise ? .9 : .58, 64); break;
      case 'clang': {
        if (!e.wall) { pulse(.07,.47,35); break; }
        const k = rebound[e.wall.floor], load = e.wall.heavy ? 1 : .62;
        // The rail checks the blade close to his hand. A short post
        // meets the outer steel and carries less weight into the grip.
        const rail = e.wall.fixture === 'rail', post = e.wall.fixture === 'post';
        pulse((rail ? .47 : post ? .25 : .32)*load,.07+(post ? .66 : .58)*k*load,
          Math.round(19+31*k+11*load+(rail ? 7 : post ? -7 : 0)));
        break;
      }
      case 'finish': case 'drop_strike': pulse(.8, .55, 114); break;
      case 'fire': if (e.charged) pulse(.45, .3, 65); else pulse(.12, .31, 34); break;
    }
  });
  return (step) => {
    if (!step.landing) return;
    const load = Math.max(0, Math.min(1, (step.strength - .58) / .42));
    if (!load) return;
    const ring = step.surface === 'metal' ? .55 : step.surface === 'dirt' ? .05 : .21;
    pulse(load * .6, ring * load, Math.round(30 + load * 76));
  };
}
