// Mission 9, Goodnight (missions/m06-m10.md, M9), for the page that plays missions (?m=9). So far Lady Sung's room: the talk at her table, the buttons, both bets, and what the house pays.
// The sledge, the last street, the stair, the film, the gate and the balcony are not built: a line says so, and the mission goes on.
import type { Beat, Game, Mission, Playing } from '../../../pages/one/types';
import { expectedTier } from '../../combat/balance';
import type { Foe } from '../../foes/foe';
import { once } from '../m2/talks';
import { unbuilt } from '../m8/staged';
import type { Beat as Listed } from '../run';
import { SungBody } from './body';
import { CLOCK, LAMP, room, ROOM, setClock } from './room';
import { count, Enters, lady, stateOf, talks } from './staged';
import { SungFight, type SungEvent } from './sung';

const LEVEL = 9, /** m so much higher the lamp hangs until it swings: over his hat */ TIED = 0.55;
const HEARD: Partial<Record<SungEvent['type'], readonly [string, 'his' | 'hers' | 'lamp']>> = { touch: ['duel_point', 'hers'], hers: ['slap', 'his'], caught: ['parry', 'hers'], fooled: ['cloth', 'hers'], hop: ['plank', 'hers'], lamp: ['clang', 'lamp'] };

const bet = (which: 1 | 2): Beat => ({ game, fresh, tries }) => {
  if (fresh || !tries) game.put('floor'); lady(game).away(); const { hero } = game, { right, folk } = stateOf(game); let over = 0, clock = which === 1 ? 32 : 57, talk: Playing | null = null;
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
    duel: true, get hands() { return talk || comes ? 'none' as const : 'all' as const; }, get prompt() { return fight.offer; }, get shot() { return game.camera.aspect < 1 ? { boom: 0.72, tilt: 0.04, rise: 0.12 } : { boom: 0.9 }; },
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
  { id: 'ride', place: 'room', goal: false, step: 'ride' }, { id: 'stair', place: 'room', goal: false, step: 'stair' }, { id: 'cup', place: 'room', goal: true, step: 'cup' }, { id: 'handle', place: 'room', goal: true, step: 'handle' }, { id: 'himself', place: 'room', goal: true, step: 'himself' },
  { id: 'dark', place: 'room', goal: false }, { id: 'take', place: 'room', goal: true, step: 'take' }, { id: 'out', place: 'room', goal: false, step: 'out' }, { id: 'leave', place: 'room', goal: false, step: 'leave' },
] as const satisfies readonly Listed[];
/** her people, and she herself, made before anybody sees the room */
const opens = once((game: Game) => stateOf(game).make());
export const mission: Mission = {
  id: 'm9', beats: M9, places: { room: { build: room } },
  starts: {
    ride: unbuilt('The sledge down to the river streets.'), stair: unbuilt('The last street and its stair.'), cup: ({ game }) => count(game), handle: bet(1), himself: bet(2), dark: unbuilt('The riverside goes dark.'),
    take: ({ game }) => talks(game, 'house-pays'), out: unbuilt('The gate and the people behind it.'), leave: unbuilt('The balcony.'),
  },
  scenes: { ride: null, cup: null, handle: 'show', himself: 'show', dark: null }, retry: { handle: 'again', himself: 'again' }, armed: ['handle', 'himself'], plain: M9.map((b) => b.id),
  async opened(game) { game.fight.fighter.grow(LEVEL, expectedTier(LEVEL)); await opens(game); },
};
