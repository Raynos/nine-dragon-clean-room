// What a blow does to the picture: the world holds (Fight.freeze), the lens is knocked the way the blade went, the picture
// closes in, and time drags for a moment when something has been won. One place for it, so the arena and the city feel alike.
import type { SpringCamera } from '../actors/camera';
import { PERKS } from '../game/items';
import { isRanged, RULES } from './data';
import type { Hit } from './events';
import type { Fight } from './fight';

/** What a blow of his own does to the lens: the shake (it counts squared: under 0.2 nobody sees it), the nod along the blade (rad), and how far the
 *  picture closes in (degrees). An ordinary cut is a tap; the last of three, a heavy one, and one that ends a man each say so */
export const LANDS = {
  blocked: { shake: 0.14, nod: 0.004, close: 0 }, cut: { shake: 0.24, nod: 0.012, close: 0 }, strong: { shake: 0.32, nod: 0.016, close: -1 },
  ends: { shake: 0.42, nod: 0.02, close: -2 }, heavy: { shake: 0.42, nod: 0.024, close: -2.8 },
} as const;
/** from this hold on (ticks) a cut that is not a heavy one is a strong one: the third of a row */
const STRONG = 6;
export const landsAs = (h: Pick<Hit, 'blocked' | 'heavy' | 'killed' | 'crit' | 'stop'>): keyof typeof LANDS => (h.blocked ? 'blocked' : h.heavy ? 'heavy' : h.killed ? 'ends' : h.crit || h.stop >= STRONG ? 'strong' : 'cut');

export function feel(fight: Fight, cam: SpringCamera): void {
  /** along the blow: to the side it turns the lens, away from it that is a nod */
  const knock = (dx: number, dz: number, by: number): void => { const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw); cam.kick(-(c * dx - s * dz) * by, (-s * dx - c * dz) * by * 0.6); };
  fight.on((e) => {
    switch (e.type) {
      case 'rail_hit':
        if (!e.foe) knock(-e.dx, -e.dz, Math.min(1, e.speed / 8) * (e.chain ? .005 : .009));
        break;
      case 'hit': {
        const { hit: h } = e, bow = isRanged(h.weapon), l = LANDS[landsAs(h)];
        if (h.stop && h.weapon !== 'drop' && h.move !== 'finisher') {
          cam.shake(l.shake * (bow ? 0.5 : 1));
          if (!bow) { knock(h.dx, h.dz, l.nod); if (l.close) cam.punch(l.close); }
        }
        // the last of them
        if (h.killed && !bow && !fight.foes.some((f) => f !== h.foe && f.alive && f.awake)) fight.slow(...RULES.slow.last);
        break;
      }
      // (a blow slipped at the last moment: a breath in which to use it)
      case 'evade': if (e.slip) { const [k, secs] = RULES.slow.slip; fight.slow(k, secs * (fight.fighter.hasPerk('slow-watch') ? PERKS['slow-watch'].slip : 1)); } break;
      // (by how he took it: one that puts him down shakes twice as hard as one he only flinches at, and closes the picture in)
      case 'hurt': case 'scathed': cam.shake({ flinch: 0.3, stagger: 0.42, down: 0.6 }[e.how]); knock(e.dx, e.dz, { flinch: 0.006, stagger: 0.014, down: 0.024 }[e.how]); if (e.how !== 'flinch') cam.punch(e.how === 'down' ? -2.5 : -1.2); break;
      case 'parry': {
        // (turned aside or stood against: a heavy one goes through his arms)
        const { tell: t } = e, heavy = !!t.attack.heavy, d = Math.hypot(fight.hero.pos.x - t.foe.pos.x, fight.hero.pos.z - t.foe.pos.z) || 1;
        cam.shake(heavy ? 0.52 : 0.34); if (e.near) knock((fight.hero.pos.x - t.foe.pos.x) / d, (fight.hero.pos.z - t.foe.pos.z) / d, heavy ? 0.022 : 0.01); if (e.near) { cam.punch(3); fight.slow(...RULES.slow.parry); }
        break;
      }
      // (a cut that rings on iron: his own arm feels it)
      case 'clang': cam.shake(0.26); break;
      case 'broken': cam.shake(0.3); cam.punch(-2); if (e.foe.rank !== 'common') fight.slow(...RULES.slow.broken); break;
      case 'finish': cam.shake(0.75); cam.punch(-6); fight.slow(...RULES.slow.finish); break;
      // (a tin or his own firework: as near as it was)
      case 'blast': { const { x, y, z } = fight.hero.pos, d = Math.hypot(e.at.x - x, e.at.y - y, e.at.z - z); cam.shake(0.75 * Math.max(0, 1 - d / (e.radius * 5))); break; }
      case 'drop_strike': cam.shake(0.6); cam.punch(-4); break;
      case 'fire': {
        const recoil = e.weapon === 'rail-rifle' ? 1.65 : e.weapon === 'firework' ? 1.2 : 1;
        cam.shake((e.charged ? .25 : .08) * recoil);
        cam.turn(0, (e.charged ? -.03 : -.006) * recoil);
        break;
      }
    }
  });
}
