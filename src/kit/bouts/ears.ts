// K4b in grey rooms, the dark: three lamp breakers in a cellar with one lamp (M11, and Madam Rain's last stage in M4). They put it
// out, and then there is nobody to be seen. The rules are src/kit/ears.ts; here is only who comes, and when it is over.
import type * as THREE from 'three/webgpu';
import { type Vec } from '../../core/hook';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import { M } from '../../metrics';
import { Moves } from '../../moves/moves';
import type { Bout, Player, Scene, Yard } from '../bout';
import { Ears } from '../ears';
import { EarsView } from '../ears-view';
import { block } from '../grey';
import { KitPad } from '../pad';
import type { Game } from '../room';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), LAMP = V(0, 3.4, 0);

export class Cellar implements Game {
  readonly goal = 'Stay on your feet'; readonly said: string[] = [];
  ended: Game['ended'] = null;
  t = 0;
  readonly moves: Moves; readonly ears: Ears;
  /** blows he stopped that nobody could see */
  caught = 0;
  private was = false; private left = 3;
  constructor(readonly s: Scene) {
    s.fight.moves = this.moves = new Moves(s.fight, { does: (id) => id === 'stop' || id === 'listen' });
    this.ears = new Ears(s.fight);
    this.ears.field.lamps.push({ at: LAMP, r: 30, lit: true });
    this.moves.on((e) => { if (e.type === 'did' && e.id === 'listen') { this.caught++; if (this.caught === 1) this.say('There.'); } });
    [V(-3, 0, 7), V(0.5, 0, 8), V(3.4, 0, 7)].forEach((at) => { const f = s.fight.spawn('cleaver_boy', 10, at, { facing: Math.PI, committed: true, own: this.ears.wants(OWN.lampbreaker) }); f.wake(); });
  }
  say(t: string): void { if (this.said.at(-1) !== t) this.said.push(t); }
  get up(): Foe[] { return this.s.fight.foes.filter((f) => f.open && f.alive); }
  get lamp(): { lit: boolean } { return this.ears.field.lamps[0]; }
  get count(): string { return `${3 - this.up.length} of 3`; }
  tick(): void {
    this.t += M.tick; this.ears.tick();
    const { dark } = this.ears;
    if (dark && !this.was) this.say('The lamp. Stand still, and hear them.');
    if (this.up.length < this.left) { this.left = this.up.length; if (!this.left && dark) this.say('Nobody. Under the lamp, five seconds.'); }
    if (!dark && this.was) this.say('A match.');
    this.was = dark;
    if (!this.up.length && !dark) this.ended = 'done';
    if (!this.ended && this.s.fight.fighter.down) this.ended = 'failed';
  }
}

/** 'well' stands still and listens, and answers what he has caught; 'idle' stands there; 'chases' runs after them; 'taps' trusts his eyes and parries as it lands */
class Listener implements Player {
  readonly hand = new KitPad(); look = { yaw: Math.PI, pitch: -0.12 };
  private answers = 0; private cutT = 0;
  /** where he last heard or saw somebody: in the dark he knows no more than that */
  private last: Vec | null = null;
  constructor(readonly g: Cellar, readonly s: Scene, readonly how: string) {
    s.fight.on((e) => { if (e.type === 'parry') { this.answers = 0.9; this.last = { ...e.tell.foe.pos }; } });
    g.ears.onRing((r) => { if (r.foe && r.foe.alive) this.last = { ...r.at }; });
  }
  think(): void {
    const { hand, look, how, g } = this, { fight, hero: h } = this.s, far = (p: Vec): number => Math.hypot(p.x - h.pos.x, p.z - h.pos.z);
    const first = [...g.up].sort((a, b) => far(a.pos) - far(b.pos))[0], sees = !!first && (!g.ears.dark || far(first.pos) < 1.7), near = first && { pos: sees ? first.pos : this.last ?? V(0, 0, 0) };
    hand.now += M.tick; this.cutT -= M.tick; this.answers -= M.tick; hand.move.x = hand.move.y = 0;
    if (how === 'idle' || fight.fighter.down) return;
    if (!near) { hand.release('parry'); hand.to(h.pos, LAMP.x, LAMP.z, look); if (Math.hypot(h.pos.x, h.pos.z) < 1) hand.move.x = hand.move.y = 0; return; }
    const d = Math.hypot(near.pos.x - h.pos.x, near.pos.z - h.pos.z), at = (): void => { look.yaw = Math.atan2(near.pos.x - h.pos.x, near.pos.z - h.pos.z) + Math.PI; };
    const cuts = (): void => { hand.release('parry'); at(); if (d > 1.6) hand.to(h.pos, near.pos.x, near.pos.z, look); if (d < 2.4 && this.cutT <= 0 && (sees || how === 'chases')) { hand.tap('attack'); this.cutT = 0.3; } };
    if (!g.ears.dark || how === 'chases') return cuts();
    if (this.answers > 0) return cuts();
    // (one hold for one blow: let go, and take it up again)
    if (how === 'taps') { const t = fight.director.tells.find((x) => !x.struck && !x.cancelled && x.attack.mul > 0); if (t && t.strikeAt - fight.time < 0.12 && fight.inView(t.foe)) hand.tap('parry'); return; }
    if (hand.isHeld('parry') && g.moves.arts.some((a) => a.id === 'stop' && (a as unknown as { held: number }).held <= 0) && hand.heldFor('parry') > 0.2) hand.release('parry'); else hand.press('parry');
  }
}

const wall = (x0: number, x1: number, z0: number, z1: number) => block(x0, x1, 0, 4, z0, z1);
const cellar = (): Yard => ({ solids: [block(-7, 7, -1, 0, -7, 10, 'floor'), wall(-7.4, -7, -7, 10), wall(7, 7.4, -7, 10), wall(-7, 7, -7.4, -7), wall(-7, 7, 10, 10.4)], spawn: V(0, 0, 0), facing: 0 });
export const bouts: Bout<Cellar>[] = [{
  id: 'dark', name: 'Pitch black, by ear', row: 'K4b', keys: 'Stand still and hold {parry}: after a second he hears them. A click answers.', level: 11, yard: cellar,
  begin: (s) => new Cellar(s), bot: (g, s, how) => new Listener(g, s, how), view: (g, _s, scene: THREE.Scene) => new EarsView(g.ears, scene),
}];
