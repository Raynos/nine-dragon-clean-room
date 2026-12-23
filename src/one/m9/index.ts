// Mission 9, Goodnight (missions/m06-m10.md, M9), for the page that plays missions (?m=9): the sledge down through the rock, the last street and its stair, Lady Sung's room with the buttons and both
// bets, the lights that go out, the gate by candlelight and the balcony. The film C6 is only its part in her room.
import type { Beat, Game, Mission, Playing } from '../../../pages/one/types';
import { expectedTier } from '../../combat/balance';
import type { Foe } from '../../foes/foe';
import { once } from '../m2/talks';
import type { Beat as Listed } from '../run';
import { SungBody } from './body';
import { balcony, gate, goodnight, opensStreet, stair } from './last';
import { ride, rock } from './ride';
import { CLOCK, LAMP, lights, room, ROOM, setClock } from './room';
import { count, Enters, lady, stateOf, talks } from './staged';
import { street } from './street';
import { SungFight, type SungEvent } from './sung';

const LEVEL = 9, /** m so much higher the lamp hangs until it swings: over his hat */ TIED = 0.55;
const HEARD: Partial<Record<SungEvent['type'], readonly [string, 'his' | 'hers' | 'lamp']>> = { touch: ['duel_point', 'hers'], hers: ['slap', 'his'], caught: ['parry', 'hers'], fooled: ['cloth', 'hers'], hop: ['plank', 'hers'], lamp: ['clang', 'lamp'] };

const bet = (which: 1 | 2): Beat => ({ game, fresh, tries }) => {
  if (fresh || !tries) game.put('floor'); lights(game.scene, 'lamp'); lady(game).away(); const { hero } = game, { right, folk } = stateOf(game); let over = 0, clock = which === 1 ? 32 : 57, talk: Playing | null = null;
  const fight = new SungFight(game.fight, {
    bet: which, at: ROOM.at, tries, level: LEVEL, tables: ROOM.over, lamp: ROOM.lamp, ...(which === 1 && !tries && right !== null ? { first: right ? 'his' as const : 'hers' as const } : {}),
    on(e) {
      const s = HEARD[e.type]; if (s) game.sound(s[0], s[1] === 'his' ? hero.pos : s[1] === 'hers' ? fight.foe.pos : ROOM.lamp.at);
      // (her sleeve is heard in every one of them, and the bracelets only when she means it)
      if (e.type === 'stroke') { game.sound('rustle', fight.foe.pos); if (e.stroke.true && which === 1) game.sound('coin', fight.foe.pos); } if (e.type === 'past') game.sound('swing', fight.foe.pos);
      if (e.type === 'touch' || e.type === 'hers') folk?.pays(); if (e.type === 'touch' && e.n === 2 && which === 2) game.cue('second-touch');
    },
  });
  const body = new SungBody(fight, game), cord = game.scene.getObjectByName(LAMP), dial = game.scene.getObjectByName(CLOCK), { at, low, yaw } = ROOM.lamp; game.wears(fight.foe as Foe, body); game.cue(which === 1 ? 'first-bet' : 'second-bet');
  const hangs = (): void => { if (!cord) return; const { swing } = fight, a = Math.asin(Math.max(-0.9, Math.min(0.9, (swing?.out ?? 0) / (at.y - low)))); cord.rotation.set(-a * Math.cos(yaw), 0, a * Math.sin(yaw)); cord.position.y = at.y + (swing ? Math.max(0, TIED - swing.t * 2) : TIED); };
  // (her entrance once: whoever has lost to her has seen it)
  let comes = which === 1 && !tries ? new Enters(game, fight) : null;
  const playing: Playing = {
    duel: true, get hands() { return talk || comes ? 'none' as const : 'all' as const; }, get prompt() { return fight.offer; }, get shot() { return game.camera.aspect < 1 ? { boom: 0.72, tilt: 0.04, rise: 0.38 } : { boom: 0.9 }; },
    skip() { if (comes) { comes.over(); comes = null; } else talk?.skip?.(); }, lens: (dt) => comes?.lens() ?? talk?.lens?.(dt) ?? null, draw(dt, k) { talk?.draw?.(dt, k); hangs(); },
    tick(dt) {
      if (folk) folk.blades = [hero.pos, fight.foe.pos]; if (talk) return talk.tick(dt); if (comes) { if (comes.tick(dt)) { comes.over(); comes = null; } return 'on'; }
      // (it is a real clock, till a minute to nine: then it waits for him)
      clock = Math.min(59, clock + dt / 60); setClock(dial, clock); fight.tick(); if (fight.state === 'on') return 'on'; if (fight.state === 'lost') return 'lost';
      if ((over += dt) < (which === 1 ? 1.1 : 0.25)) return 'on'; if (which === 2) return 'done'; body.away = true; fight.stop(); talk = talks(game, 'after-first'); return 'on';
    },
    stop() { talk?.stop(); fight.stop(); if (folk) folk.blades = []; if (cord) { cord.rotation.set(0, 0, 0); cord.position.y = at.y + TIED; } },
  };
  return Object.assign(playing, { sung: fight });
};

const M9 = [
  { id: 'ride', place: 'rock', goal: true, step: 'ride', loads: 'street' }, { id: 'stair', place: 'street', goal: true, step: 'stair', loads: 'room' }, { id: 'cup', place: 'room', goal: true, step: 'cup' }, { id: 'handle', place: 'room', goal: true, step: 'handle' }, { id: 'himself', place: 'room', goal: true, step: 'himself' },
  { id: 'dark', place: 'room', goal: false }, { id: 'take', place: 'room', goal: true, step: 'take', loads: 'street' }, { id: 'out', place: 'street', goal: true, step: 'out' }, { id: 'leave', place: 'street', goal: true, step: 'leave' },
] as const satisfies readonly Listed[];
/** her people, and she herself, or the people of the street, made before anybody sees the place */
const opens = once((game: Game) => (game.id === 'room' ? stateOf(game).make() : game.id === 'street' ? opensStreet(game) : Promise.resolve()));
export const mission: Mission = {
  id: 'm9', beats: M9, places: { rock: { build: rock }, street: { build: street }, room: { build: room } },
  starts: {
    ride, stair, cup: ({ game }) => count(game), handle: bet(1), himself: bet(2), dark: goodnight,
    take: ({ game }) => { game.light.blackout(); lights(game.scene, 'candles'); setClock(game.scene.getObjectByName(CLOCK), 60); return talks(game, 'house-pays'); }, out: gate, leave: balcony,
  },
  scenes: { ride: null, stair: null, cup: null, handle: 'show', himself: 'show', dark: null, out: 'gate', leave: null }, streets: { stair: 'street-before' }, retry: { handle: 'again', himself: 'again' }, armed: ['stair', 'handle', 'himself'],
  async opened(game) { game.fight.fighter.grow(LEVEL, expectedTier(LEVEL)); await opens(game); },
};
