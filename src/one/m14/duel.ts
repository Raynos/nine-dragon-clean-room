// Doctor Lin over the sleeping man, as one beat of mission 14: her fight (lin.ts), her body, what is heard of it, and what she says in it.
// The fight itself reckons in the city's metres, as every fight does; whoever stands by, and the lens, in the white room's.
import type * as THREE from 'three/webgpu';
import type { Beat, Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { LIN_HEAD_BODY, linThings, PRESSED, type LinThings } from '../../foes/bosses/lin-body';
import type { Foe } from '../../foes/foe';
import { GridNav } from '../../foes/nav';
import { FoeBody } from '../../yard/bodies';
import { headed, shot } from '../standing';
import { arms } from './arms';
import { bound } from './grip';
import { LinFight, type LinEvent } from './lin';
import { cast } from './staged';
import { WHITE_AT } from './where';
import { machine, WHITE } from './white';

/** the story's level for it (story/quests/m14.json) */
const LEVEL = 14;
class LinBody {
  readonly body: FoeBody; readonly group: THREE.Group; readonly things: LinThings; /** the needle has been in him: 0 to 1, how far it is pressed */ pressed = 0; needle = false;
  constructor(fight: LinFight) { this.body = new FoeBody(fight.foe, 'npc', LIN_HEAD_BODY); this.group = this.body.body.group as THREE.Group; this.things = linThings(this.body.body); if (typeof document !== 'undefined') void headed(this.body.body, 'lin'); }
  draw(dt: number, him: Vec): void { this.body.draw(dt, him, ''); this.pressed = this.needle ? Math.min(1, this.pressed + dt / 0.18) : Math.max(0, this.pressed - dt / 1.5); this.things.plunger.position.y = PRESSED * this.pressed; if (this.pressed >= 1) this.needle = false; }
}
const HEARD: Partial<Record<LinEvent['type'], readonly [string, 'hers' | 'mine' | 'his']>> = { comes: ['rustle', 'hers'], pulled: ['block', 'mine'], jab: ['hit_metal', 'mine'], other: ['grapple_zip', 'mine'], click: ['xp_tick', 'his'] };
/** s after which she says it anyway, if he has given her no reason to */
const SAYS = { over: 14, 'like-her': 16 };

export const lin: Beat = ({ game, fresh, tries }) => {
  if (fresh || tries) game.put('after'); const c = cast(game), m = machine(game), own = (p: Vec): Vec => WHITE_AT.from(p), { at } = WHITE_AT; c.lin.hide(true); c.ping.hide(false); c.ping.put(WHITE.corner.x, WHITE.corner.z, 0.86); c.ping.looks = () => own(fight.foe.pos); m.dead = false;
  let since = 0, end = -1; const said = new Set<string>(), cue = (n: 1 | 2 | 3): void => { const name = `stage-${n}`; if (!said.has(name)) { said.add(name); game.cue(name); } };
  // (the city's ways end at its walls: whoever has no floor under him counts as lost there, and goes)
  const { hx, hz } = WHITE; game.fight.phys.refreshQueries(); const nav = new GridNav(game.fight.phys, { min: WHITE_AT.to(-hx, -0.5, -hz), max: WHITE_AT.to(hx, 2, hz) });
  const fight: LinFight = new LinFight(game.fight, { nav, at: WHITE_AT.to(WHITE.lin.x, 0.05, WHITE.lin.z), table: { ...WHITE.table, x: WHITE.table.x + at.x, z: WHITE.table.z + at.z }, tries, level: LEVEL, on: (e) => {
    const s = HEARD[e.type]; if (s) game.sound(s[0], s[1] === 'hers' ? own(fight.foe.pos) : s[1] === 'mine' ? game.hero.pos : { x: 1, y: 2.4, z: 0 });
    if (e.type === 'pulled') cue(1); if (e.type === 'jab') since = 0; if (e.type === 'jab' || e.type === 'other') body.needle = true; if (e.type === 'sideOn') cue(2); if (e.type === 'other') cue(3); if (e.type === 'dropped') said.has('down') || (said.add('down'), game.says('m14/lin-fight.down'));
  } });
  m.breath = fight.breath; const body = new LinBody(fight); game.wears(fight.foe as Foe, body); game.light.edge?.on(body.group);
  // (his arms as they hang, and the sword in the other hand: on top of his body for this fight, and off again after it)
  const worn = arms(game, fight.less), bare = bound(game, { weak: true });
  const playing: Playing = {
    duel: true, get hands() { return end < 0 ? 'all' as const : 'none' as const; }, get prompt() { return fight.offer; },
    // (when it is over, the two of them from the side: his left hand, the sword, her collar)
    lens(): Lens | null { if (end < 0) return null; const h = game.hero.pos, f = own(fight.foe.pos), x = (h.x + f.x) / 2, z = (h.z + f.z) / 2, d = Math.hypot(f.x - h.x, f.z - h.z) || 1, nx = (f.z - h.z) / d, nz = -(f.x - h.x) / d, s = Math.hypot(x + nx * 2.6, z + nz * 2.6) < Math.hypot(x - nx * 2.6, z - nz * 2.6) ? 1 : -1; return shot({ x: Math.max(-5, Math.min(5, x + nx * 2.6 * s)), y: 1.5, z: Math.max(-4.6, Math.min(4.6, z + nz * 2.6 * s)) }, { x, y: 1.3, z }, 42, game.camera.aspect); },
    tick(dt) {
      if (fight.state === 'on') { fight.tick(); since += dt; if (fight.stage === 1 && since > SAYS.over) cue(1); if (fight.stage === 2 && since > SAYS['like-her']) cue(2); return 'on'; }
      if (fight.state === 'lost') return 'lost'; if (end < 0) end = 0; return (end += dt) > 1.5 ? 'done' : 'on';
    },
    stop() { fight.stop(); m.breath = null; c.ping.looks = null; bare(); worn(); },
  };
  return Object.assign(playing, { fight: { lin: fight } });
};
