// The sergeant with the ram-shield alone, in a grey corridor as wide as the stair of M6. The rules are src/kit/ram.ts.
import type { Vec } from '../../core/hook';
import type { Foe } from '../../foes/foe';
import { M } from '../../metrics';
import { Moves } from '../../moves/moves';
import type { Bout, Player, Scene, Yard } from '../bout';
import { block } from '../grey';
import { KitPad } from '../pad';
import { ram, ramOf, type Ram } from '../ram';
import type { Game } from '../room';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
export class Lane implements Game {
  readonly goal = 'Get past him'; readonly said: string[] = []; ended: Game['ended'] = null;
  readonly moves: Moves; readonly foe: Foe;
  constructor(readonly s: Scene) {
    s.fight.moves = this.moves = new Moves(s.fight, { does: (id) => id === 'stop' || id === 'slide' });
    this.foe = s.fight.spawn('cleaver_boy', 8, V(0, 0.05, 7), { facing: Math.PI, committed: true, own: ram() }); this.foe.wake();
    this.moves.on((e) => { if (e.type === 'did') this.said.push(e.id === 'stop' ? 'The shield is wide.' : 'His heel!'); });
  }
  get him(): Ram { return ramOf(this.foe)!; }
  tick(): void { if (!this.foe.alive) this.ended = 'done'; else if (this.s.fight.fighter.down) this.ended = 'failed'; }
}
/** 'stops' holds the block and answers; 'slides' goes under and cuts from behind; 'cuts' only cuts at the shield; 'idle' stands there */
class Meets implements Player {
  readonly hand = new KitPad(); look = { yaw: Math.PI, pitch: -0.12 }; private cutT = 0; private slid = 0;
  constructor(readonly g: Lane, readonly s: Scene, readonly how: string) {}
  think(): void {
    const { hand, look, g, how } = this, { fight, hero } = this.s, h = hero.pos, f = g.foe, d = Math.hypot(f.pos.x - h.x, f.pos.z - h.z), { him } = g;
    hand.now += M.tick; this.cutT -= M.tick; this.slid -= M.tick; hand.move.x = hand.move.y = 0; if (how === 'idle' || fight.fighter.down || !f.alive) return;
    look.yaw = Math.atan2(f.pos.x - h.x, f.pos.z - h.z) + Math.PI;
    const cuts = (): void => { hand.release('parry'); if (d > 1.7) hand.to(h, f.pos.x, f.pos.z, look); if (d < 2.4 && this.cutT <= 0) { hand.tap('attack'); this.cutT = 0.3; } };
    if (how === 'cuts' || him.open > 0) return cuts();
    const t = fight.director.tells.find((q) => q.foe === f && !q.struck && !q.cancelled), left = t ? t.strikeAt - fight.time : 9;
    if (how === 'slides' && t?.attack.id === 'ram') { if (left < 0.4 && this.slid <= 0) { hand.world(f.pos.x - h.x, f.pos.z - h.z, look); hand.tap('dodge'); this.slid = 1; } return; }
    if (t && left < 0.7) hand.press('parry'); else if (!t || left > 0.7) hand.release('parry');
  }
}
const lane = (): Yard => ({ solids: [block(-3, 3, -1, 0, -10, 12, 'floor'), block(-3.4, -3, 0, 4, -10, 12), block(3, 3.4, 0, 4, -10, 12), block(-3, 3, 0, 4, -10.4, -10), block(-3, 3, 0, 4, 12, 12.4)], spawn: V(0, 0, 0), facing: 0 });
export const bouts: Bout<Lane>[] = [{
  id: 'ram', name: 'The sergeant and his ram', row: 'K8', level: 8, yard: lane, keys: 'Hold {parry} and Stop his run, or {dodge} into it, slide under, and cut his heel.',
  begin: (s) => new Lane(s), bot: (g, s, how) => new Meets(g, s, how),
}];
