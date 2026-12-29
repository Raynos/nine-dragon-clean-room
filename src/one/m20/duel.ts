// Mission 20, fight five: "watch the water". Four stages, and each of them a beat, so that whoever loses begins that stage again and no other (src/duel/both.ts has the
// rules, twin.ts draws her). It ends at her last tenth, which no blow of his can take. What opens there is the owner's, and is not here.
import * as THREE from 'three/webgpu';
import type { Beat, Game, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { STAGES, zhenBoth, type BothEvent, type BothHands, type StageId } from '../../duel/both';
import type { Foe } from '../../foes/foe';
import { Moves } from '../../moves/moves';
import { Doorway } from '../m3/where';
import { roofOf } from '../roof/roof';
import { Twin } from './twin';

/** the twelve who taught him: all of it works or no longer works on her, as both.ts says */
const KNOWS = ['stop', 'listen', 'slide', 'wrap', 'false-cut', 'break', 'change', 'drop', 'draw', 'inch', 'turn', 'pull'];
const HERE: Readonly<Record<StageId, { she: Vec; he: Vec }>> = { gap: { she: { x: -1.6, y: 0, z: 0 }, he: { x: 3.4, y: 0, z: 0 } }, pairs: { she: { x: -1.6, y: 0, z: 0 }, he: { x: 2.4, y: 0, z: 0 } }, runs: { she: { x: -1.6, y: 0, z: 0 }, he: { x: 2.4, y: 0, z: 0 } }, hers: { she: { x: -1.6, y: 0, z: 0 }, he: { x: 2.4, y: 0, z: 0 } } };
/** where they stand as one stage ends and the next begins */
const stood = new WeakMap<Game, { at: Vec; facing: number }>();
/** they look at each other after the last cut of a stage (s): after the first she asks him something */
const ENDS: Readonly<Record<StageId, number>> = { gap: 5, pairs: 1.4, runs: 3.2, hers: 1.2 };
/** Advice on the second denial follows the moving blades. The first surprise is hers to show. */
export function duelPrompt(her: BothHands): Playing['prompt'] {
  if (her.denied < 2 || her.phase === 'over' || her.phase === 'waits' || her.phase === 'back') return null;
  if (her.phase === 'open') return her.canCut ? { press: 'attack', text: 'Guard open. Step in and strike.' } : null;
  const g = her.going;
  if (her.id === 'gap') {
    if (!g && (her.stops || her.landed)) return { press: 'walk', text: 'Step past her left shoulder.' };
    return { press: 'parry', text: g ? 'Stand still. Parry the rising point.' : 'Watch the water. Parry as she strikes.' };
  }
  if (g?.shape === 'cross') return { press: 'dodge', text: 'Both points up. Dash back.' };
  if (g && (!g.second || g.stops)) return { press: 'parry', text: g.shape === 'breath' ? 'Stay still through the sweep.' : 'Hold for the second blade.' };
  if (g?.shape === 'breath') return { press: 'parry', text: 'Stand still. Parry the thrust.' };
  if (g?.lead === 'left') return { press: 'parry', text: 'Left point first. Parry and hold.' };
  if (!g && her.id === 'runs') return { press: 'parry', text: 'Parry each pair. Wait for the cross.' };
  return { press: 'parry', text: 'Parry the first blade. Hold for two.' };
}
/** `door`: where the roof is (its own metres); the fight is in the city's */
export const stageAt = (id: StageId, door: Doorway): Beat => ({ game, fresh, tries }) => {
  const { fight, hero } = game, from = id === 'gap' || fresh || tries ? null : stood.get(game) ?? null, { she, he } = HERE[id]; game.light.reset(); roofOf(game).lever(0); if (!from) game.put({ at: { ...he, y: 0.02 }, facing: -Math.PI / 2 });
  const was = fight.moves; const moves = fight.moves = new Moves(fight, { does: (x) => KNOWS.includes(x) }); let twin: Twin | null = null, over = 0, landed = false, asked = false; const start = from ?? { at: door.to(she.x, she.y, she.z), facing: Math.PI / 2 + door.out }, inner = (p: Vec): Vec => door.from(p);
  const hears = (e: BothEvent): void => { twin?.hears(e); if (e.type === 'lands' && !landed) { landed = true; game.cue('first-left-cut-lands'); } else if (e.type === 'stopped') game.sound('parry', inner(foe.chest)); else if (e.type === 'cut') game.sound('jian_hit', inner(foe.chest)); };
  const foe: Foe = fight.spawn('cleaver_boy', fight.fighter.level, { ...start.at }, { own: zhenBoth(id, hears), facing: start.facing, nav: game.ways as never, committed: true }), her = foe.mind as unknown as BothHands; foe.hp = foe.maxHp * STAGES[id].from; foe.wake(); twin = new Twin(game, foe, door); const t = twin; game.wears(foe, { group: new THREE.Group(), draw: (dt, him) => { t.draw(dt, inner(him)); } });
  const playing: Playing & { her: BothHands; foe: Foe } = {
    her, foe, duel: true, get hands() { return over > 0 ? 'walk' as const : 'all' as const; }, skip() { /* there is nothing to skip in it */ },
    get prompt() { return duelPrompt(her); },
    tick(dt) {
      if (fight.fighter.down || !fight.fighter.alive) return 'lost'; if (her.phase !== 'over') return 'on'; over += dt; if (id === 'gap' && over > 0.6 && !asked) { asked = true; game.cue('after-stage-one'); } return over > ENDS[id] ? 'done' : 'on';
    },
    stop() { hero.rooted = false; stood.set(game, { at: { ...foe.pos }, facing: foe.facing }); if (!foe.gone) fight.remove(foe); moves.end(); fight.moves = was; t.stop(); },
  };
  return playing;
};
const HOME = new Doorway(); export const gap = stageAt('gap', HOME), pairs = stageAt('pairs', HOME), runs = stageAt('runs', HOME), hers = stageAt('hers', HOME);
