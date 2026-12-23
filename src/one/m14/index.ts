// Mission 14, Left Arm (missions/m11-m15.md, M14), for the page that plays missions (?m=14). So far the white room: the talk before, Doctor Lin's fight, and the
// talk by torchlight after it. Before it the ward at night (night.ts) and the corridor with the hound (long.ts). The counters, the run round the ring and the stool are not built: a line says so, and it goes on.
import type * as THREE from 'three/webgpu';
import type { Beat, Game, Lens, Mission, Playing } from '../../../pages/one/types';
import { expectedTier } from '../../combat/balance';
import type { Vec } from '../../core/hook';
import { LIN_BODY, linThings, PRESSED, type LinThings } from '../../foes/bosses/lin-body';
import type { Foe } from '../../foes/foe';
import { LessBody } from '../../kit/less-body';
import { FoeBody, type HeroBody } from '../../yard/bodies';
import type { Beat as Listed } from '../run';
import { shot } from '../standing';
import { LinFight, type LinEvent } from './lin';
import { hound, long } from './long';
import { night, trail, ward } from './night';
import { cast, light, room, torchOf, unbuilt } from './staged';
import { machine, WHITE, white } from './white';

/** the story's level for it (story/quests/m14.json) */
const LEVEL = 14;
class LinBody {
  readonly body: FoeBody; readonly group: THREE.Group; readonly things: LinThings; /** the needle has been in him: 0 to 1, how far it is pressed */ pressed = 0; needle = false;
  constructor(fight: LinFight) { this.body = new FoeBody(fight.foe, 'npc', LIN_BODY); this.group = this.body.body.group as THREE.Group; this.things = linThings(this.body.body); }
  draw(dt: number, him: Vec): void { this.body.draw(dt, him, ''); this.pressed = this.needle ? Math.min(1, this.pressed + dt / 0.18) : Math.max(0, this.pressed - dt / 1.5); this.things.plunger.position.y = PRESSED * this.pressed; if (this.pressed >= 1) this.needle = false; }
}
const HEARD: Partial<Record<LinEvent['type'], readonly [string, 'hers' | 'mine' | 'his']>> = { comes: ['rustle', 'hers'], pulled: ['block', 'mine'], jab: ['hit_metal', 'mine'], other: ['grapple_zip', 'mine'], click: ['xp_tick', 'his'] };
/** s after which she says it anyway, if he has given her no reason to */
const SAYS = { over: 14, 'like-her': 16 };

const lin: Beat = ({ game, fresh, tries }) => {
  if (fresh || tries) game.put('after'); game.light.reset(); const c = cast(game), m = machine(game), { him, scene } = game; c.lin.hide(true); c.ping.hide(false); c.ping.put(WHITE.corner.x, WHITE.corner.z, 0.86); c.ping.looks = () => fight.foe.pos; m.dead = false;
  let since = 0, end = -1; const said = new Set<string>(), cue = (n: 1 | 2 | 3): void => { const name = `stage-${n}`; if (!said.has(name)) { said.add(name); game.cue(name); } };
  const fight: LinFight = new LinFight(game.fight, { at: WHITE.lin, table: WHITE.table, tries, level: LEVEL, on: (e) => {
    const s = HEARD[e.type]; if (s) game.sound(s[0], s[1] === 'hers' ? fight.foe.pos : s[1] === 'mine' ? game.hero.pos : { x: 1, y: 2.4, z: 0 });
    if (e.type === 'pulled') cue(1); if (e.type === 'jab') since = 0; if (e.type === 'jab' || e.type === 'other') body.needle = true; if (e.type === 'sideOn') cue(2); if (e.type === 'other') cue(3); if (e.type === 'dropped') said.has('down') || (said.add('down'), game.says('m14/lin-fight.down'));
  } });
  m.breath = fight.breath; const body = new LinBody(fight); game.wears(fight.foe as Foe, body); game.light.edge?.on(body.group);
  // (his arms as they hang, and the sword in the other hand: on top of his body for this fight, and off again after it)
  const update = Object.hasOwn(him, 'update') ? him.update : null, before = new Set(scene.children); new LessBody({ body: him, edge: () => null } as unknown as HeroBody, fight.less, scene); const more = scene.children.filter((o) => !before.has(o));
  const playing: Playing = {
    duel: true, get hands() { return end < 0 ? 'all' as const : 'none' as const; }, get prompt() { return fight.offer; },
    // (when it is over, the two of them from the side: his left hand, the sword, her collar)
    lens(): Lens | null { if (end < 0) return null; const h = game.hero.pos, f = fight.foe.pos, x = (h.x + f.x) / 2, z = (h.z + f.z) / 2, d = Math.hypot(f.x - h.x, f.z - h.z) || 1, nx = (f.z - h.z) / d, nz = -(f.x - h.x) / d, s = Math.hypot(x + nx * 2.6, z + nz * 2.6) < Math.hypot(x - nx * 2.6, z - nz * 2.6) ? 1 : -1; return shot({ x: Math.max(-5, Math.min(5, x + nx * 2.6 * s)), y: 1.5, z: Math.max(-4.6, Math.min(4.6, z + nz * 2.6 * s)) }, { x, y: 1.3, z }, 42, game.camera.aspect); },
    tick(dt) {
      if (fight.state === 'on') { fight.tick(); since += dt; if (fight.stage === 1 && since > SAYS.over) cue(1); if (fight.stage === 2 && since > SAYS['like-her']) cue(2); return 'on'; }
      if (fight.state === 'lost') return 'lost'; if (end < 0) end = 0; return (end += dt) > 1.5 ? 'done' : 'on';
    },
    stop() { fight.stop(); m.breath = null; c.ping.looks = null; if (update) him.update = update; else delete (him as { update?: unknown }).update; for (const o of more) scene.remove(o); if (him.sword) him.sword.visible = true; },
  };
  return Object.assign(playing, { lin: fight });
};

const M14 = [
  { id: 'counters', place: 'white', goal: true, step: 'ring' }, { id: 'trail', place: 'night', goal: true }, { id: 'hound', place: 'long', goal: true, step: 'blood' },
  { id: 'room', place: 'white', goal: false }, { id: 'lin', place: 'white', goal: true, step: 'lin' }, { id: 'light', place: 'white', goal: false },
  { id: 'round', place: 'white', goal: true, step: 'breaker' }, { id: 'stool', place: 'white', goal: true, step: 'hand' }, { id: 'ward', place: 'white', goal: true, step: 'ward' },
] as const satisfies readonly Listed[];
export const mission: Mission = {
  id: 'm14', beats: M14, places: { white: { build: white }, night: { build: night }, long: { build: long } },
  starts: { counters: unbuilt('The three counters.'), trail, hound, room, lin, light, round: unbuilt('The way round the ring to the breaker.'), stool: unbuilt('Doctor Lin’s stool.'), ward: unbuilt('The ward, and forty rubber bags.') },
  scenes: { counters: null, trail: 'twelfth', hound: null, room: null, lin: 'lin-fight', light: null }, retry: { lin: 'lin-fight' }, armed: ['hound', 'lin'], plain: ['counters', 'trail', 'hound', 'room', 'lin', 'light', 'round', 'stool', 'ward'],
  async opened(game: Game) { game.fight.fighter.grow(LEVEL, expectedTier(LEVEL)); if (game.id === 'night') ward(game); else if (game.id === 'white') { machine(game); cast(game); torchOf(game); } },
};
