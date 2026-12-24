// Lady Sung's two bets as beats of the ninth mission: rules in sung.ts, how she looks in body.ts, how she comes in staged.ts. The room thinks in its own metres; the fight itself, and all
// that is drawn of it, are the city's (`city`).
import { breathes } from '../../duel/breathes';
import type { Beat, Extra, Game, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Foe } from '../../foes/foe';
import { GridNav } from '../../foes/nav';
import { SungBody } from './body';
import { CLOCK, LAMP, lights, ROOM, setClock } from './room';
import { Enters, lady, stateOf, talks } from './staged';
import { SungFight, type SungEvent } from './sung';
import { ROOM_AT } from './where';

const /** m so much higher the lamp hangs until it swings: over his hat */ TIED = 0.55, inCity = (p: Vec): Vec => ROOM_AT.to(p.x, p.y, p.z);
const HEARD: Partial<Record<SungEvent['type'], readonly [string, 'his' | 'hers' | 'lamp']>> = { touch: ['duel_point', 'hers'], hers: ['slap', 'his'], caught: ['parry', 'hers'], fooled: ['cloth', 'hers'], hop: ['plank', 'hers'], lamp: ['clang', 'lamp'] };
/** the bet's places, in the city */
export const PLACES = { at: inCity(ROOM.at), tables: ROOM.over.map(({ a, b }) => ({ a: inCity(a), b: inCity(b) })), lamp: { at: inCity(ROOM.lamp.at), low: ROOM_AT.at.y + ROOM.lamp.low, yaw: ROOM.lamp.yaw + ROOM_AT.out } };
/** the clear floor and the tables round it, for her ways over it */ const FLOOR = { min: inCity({ x: -ROOM.hx, y: -0.3, z: -ROOM.hz }), max: inCity({ x: ROOM.hx, y: 1.5, z: ROOM.hz }) };

export const bet = (which: 1 | 2, city: Game): Beat => ({ game, fresh, tries }) => {
  if (which === 2) breathes({ game: city, fresh, tries });
  if (fresh || !tries) game.put('floor'); lights(game.scene, 'lamp'); lady(game).away(); const { hero } = city, { right, folk } = stateOf(game); let over = 0, clock = which === 1 ? 32 : 57, talk: Playing | null = null;
  const fight = new SungFight(city.fight, {
    bet: which, ...PLACES, nav: new GridNav(city.fight.phys, FLOOR), tries, level: city.fight.fighter.level, ...(which === 1 && !tries && right !== null ? { first: right ? 'his' as const : 'hers' as const } : {}),
    on(e) {
      const s = HEARD[e.type]; if (s) city.sound(s[0], s[1] === 'his' ? hero.pos : s[1] === 'hers' ? fight.foe.pos : PLACES.lamp.at);
      // (her sleeve is heard in every one of them, and the bracelets only when she means it)
      if (e.type === 'stroke') { city.sound('rustle', fight.foe.pos); if (e.stroke.true && which === 1) city.sound('coin', fight.foe.pos); } if (e.type === 'past') city.sound('swing', fight.foe.pos);
      if (e.type === 'touch' || e.type === 'hers') folk?.pays(); if (e.type === 'touch' && e.n === 2 && which === 2) game.cue('second-touch');
    },
  });
  const body = new SungBody(fight, city), cord = game.scene.getObjectByName(LAMP), dial = game.scene.getObjectByName(CLOCK), { at, low, yaw } = ROOM.lamp; city.wears(fight.foe as Foe, body); game.cue(which === 1 ? 'first-bet' : 'second-bet');
  const hangs = (): void => { if (!cord) return; const { swing } = fight, a = Math.asin(Math.max(-0.9, Math.min(0.9, (swing?.out ?? 0) / (at.y - low)))); cord.rotation.set(-a * Math.cos(yaw), 0, a * Math.sin(yaw)); cord.position.y = at.y + (swing ? Math.max(0, TIED - swing.t * 2) : TIED); };
  // (her entrance once: whoever has lost to her has seen it)
  let comes = which === 1 && !tries ? new Enters(game, fight, ROOM_AT) : null; const local: Extra = { tick() { if (folk) folk.blades = [ROOM_AT.from(hero.pos), ROOM_AT.from(fight.foe.pos)]; }, stop() { /* it goes with the beat */ } }; city.extras.add(local);
  const playing: Playing = {
    duel: true, get hands() { return talk || comes ? 'none' as const : 'all' as const; }, get prompt() { return fight.offer; }, get shot() { return game.camera.aspect < 1 ? { boom: 0.72, tilt: 0.04, rise: 0.38 } : { boom: 0.9 }; },
    skip() { if (comes) { comes.over(); comes = null; } else talk?.skip?.(); }, lens: (dt) => comes?.lens() ?? talk?.lens?.(dt) ?? null, draw(dt, k) { talk?.draw?.(dt, k); hangs(); },
    tick(dt) {
      if (talk) return talk.tick(dt); if (comes) { if (comes.tick(dt)) { comes.over(); comes = null; } return 'on'; }
      // (it is a real clock, till a minute to nine: then it waits for him)
      clock = Math.min(59, clock + dt / 60); setClock(dial, clock); fight.tick(); if (fight.state === 'on') return 'on'; if (fight.state === 'lost') return 'lost';
      if ((over += dt) < (which === 1 ? 1.1 : 0.25)) return 'on'; if (which === 2) return 'done'; body.away = true; fight.stop(); talk = talks(game, 'after-first'); return 'on';
    },
    stop() { talk?.stop(); fight.stop(); city.extras.delete(local); if (folk) folk.blades = []; if (cord) { cord.rotation.set(0, 0, 0); cord.position.y = at.y + TIED; } },
  };
  return Object.assign(playing, { fight });
};
