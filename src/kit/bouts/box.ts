// P17, Fei's little box, in one yard. First M5's gate: a bridge in the dark, a man with a spear in the middle of it, a rifle
// over the gate with a lamp that goes four seconds out and four back, and a lock that takes five. Fei can block the lamp
// three times for four seconds. Then what the box does for the rest of the story: a drone that changes sides, a gate that
// shuts behind him, and a lift that comes. What the box itself does is src/hack/.
import type * as THREE from 'three/webgpu';
import { Bot, ORDINARY } from '../../combat/bot';
import type { Vec } from '../../core/hook';
import { Ride } from '../../core/rides';
import { flat } from '../../foes/field';
import type { Foe } from '../../foes/foe';
import { send } from '../../foes/kinds';
import { Box } from '../../hack/box';
import { TAKES } from '../../hack/taken';
import { carries, gate, Gate, Gated, lift } from '../../hack/gate';
import { M } from '../../metrics';
import type { Bout, Player, Scene, Yard } from '../bout';
import { BoxRoomView } from '../box-view';
import { block } from '../grey';
import type { Buttons } from '../pad';
import type { Game } from '../room';
import { Sweep } from '../sweep';
import type { Look } from '../../actors/mover';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
const LEVEL = 7, ROOF = 7, POST = V(2.6, 4.5, -12.5), SHAFT = { x: 0, z: -30.8, h: 1.55 };
export const LOCK = V(1.75, 1.2, -8.5), DRONES = { all: 3, secs: 4 };

export class BoxRoom implements Game {
  readonly said: string[] = [];
  ended: Game['ended'] = null;
  readonly gate: Gate; readonly ride: Ride; readonly box: Box; readonly sweep: Sweep;
  readonly rifle: Foe; readonly spear: Foe;
  /** Fei's own that are left */
  drones: number = DRONES.all;
  /** nobody waits behind the gate until it opens */
  private yardFull = false;
  constructor(readonly s: Scene) {
    const { fight, hero, place } = s;
    this.gate = new Gate(place.phys, { x: 0, y: 1.5, z: -12.2, hx: 1.3, hy: 1.5, hz: 0.12 });
    this.ride = new Ride(place.phys, {
      id: 'goods', kind: 'lift', speed: 4, corners: [V(SHAFT.x, 0, SHAFT.z), V(SHAFT.x, ROOF, SHAFT.z)],
      car: { hx: 1.5, hz: 1.5, doors: [], boxes: [{ x: 0, y: -0.1, z: 0, hx: 1.5, hy: 0.1, hz: 1.5 }] },
      stops: [
        { id: 'yard', at: V(SHAFT.x, 0, SHAFT.z), gates: [{ x: SHAFT.x, y: 1.1, z: SHAFT.z + SHAFT.h + 0.05, hx: SHAFT.h, hy: 1.1, hz: 0.06 }] },
        { id: 'roof', at: V(SHAFT.x, ROOF, SHAFT.z), gates: [{ x: SHAFT.x, y: ROOF + 0.6, z: SHAFT.z - SHAFT.h - 0.1, hx: SHAFT.h, hy: 0.6, hz: 0.06 }] }],
    }, 1);
    const nav = new Gated(fight.nav, [this.gate]);
    this.spear = send(fight, 'spear', LEVEL, V(0, 0, -3), { nav }); this.rifle = send(fight, 'rifle', LEVEL, POST, { nav });
    for (const f of [this.spear, this.rifle]) { f.facing = 0; f.wake(); }
    this.sweep = new Sweep(fight, { from: () => ({ x: this.rifle.pos.x, y: this.rifle.pos.y + 1.7, z: this.rifle.pos.z + 0.3 }), a: V(0, 0, 5), b: V(0.6, 0, -9), secs: 4, r: 1.9, sure: 0.35 });
    // he shoots at what his lamp has found, and at nothing else
    const mind = this.rifle.mind!, own = mind.fight!.bind(mind);
    mind.fight = () => this.sweep.found ? own() : true;
    this.box = new Box(fight, [
      gate(this.gate, V(0, 3.4, -11.9), { at: LOCK, hold: 5, text: 'Open the lock' }),
      lift(this.ride, () => V(-1.9, 1.6, SHAFT.z + SHAFT.h + 0.2), () => hero.pos)], { drones: () => this.gate.open || this.yardFull });
    this.box.onEvent((e) => {
      if (e.type === 'obeys' && e.on!.id === 'gate' && !this.yardFull) this.fill(nav);
      if (e.type === 'starts' && e.on?.id === 'gate' && !this.yardFull) this.fei();
    });
    // a lift moves right after him and before the world's step: there is a place in the tick for that, and this is it
    fight.moves = { hands: (c) => c, meets: () => false, may: () => true, after: () => { this.gate.tick(fight); this.ride.tick(hero); carries(this.ride, fight.foes); } };
  }
  private say(t: string): void { if (this.said.at(-1) !== t) this.said.push(t); }
  get goal(): string { return this.gate.open || this.yardFull ? 'Get up on to the roof' : 'Get through the gate'; }
  get offer() { return this.box.offer; }
  get count(): string | undefined { const { rest, taken } = this.box; return [taken ? `Your drone ${Math.ceil(taken.left * 10)} s` : '', rest > 0 ? `Box ready in ${Math.ceil(rest)}` : ''].filter(Boolean).join('   ') || undefined; }
  /** one of hers in front of the lamp */
  private fei(): void {
    if (this.drones <= 0 || !this.rifle.open) return;
    if (this.drones === DRONES.all) this.say('I can block that lamp. Three drones, four seconds each.');
    this.drones--; this.sweep.block(DRONES.secs);
  }
  private fill(nav: Gated): void {
    this.yardFull = true;
    const { fight } = this.s;
    for (const [id, x, y, z] of [['baton', -3, 0, -27], ['shield', 0.6, 0, -28], ['baton', 3.4, 0, -28], ['cleaver', -6, 0, -30], ['baton', 6, 0, -31], ['gundrone', 4, 3.2, -29], ['watcher', -4, 3.6, -30]] as const) { const f = send(fight, id, LEVEL, V(x, y, z), { nav }); f.facing = 0; f.wake(); }
  }
  tick(c: Buttons, look: Look): void {
    const { hero: h, fight } = this.s;
    const was = this.sweep.blocked;
    if (this.rifle.alive) this.rifle.facing = Math.atan2(this.sweep.spot().x - this.rifle.pos.x, this.sweep.spot().z - this.rifle.pos.z);
    this.sweep.lit = this.rifle.open; this.sweep.tick();
    // when the one she sent for the lock is hit, the light starts back from the far end
    if (was > 0 && this.sweep.blocked === 0 && !this.yardFull && this.box.on?.id === 'gate') this.sweep.restart();
    // two for the bridge, and one for the lock
    if (!this.yardFull && ((this.drones === 3 && h.pos.z < 3.5) || (this.drones === 2 && h.pos.z < -1 && this.sweep.hot > 0.2 && !this.box.asking))) this.fei();
    this.box.tick(c, look);
    if (fight.fighter.down || h.pos.y < -3) this.ended = 'failed';
    else if (h.grounded && h.pos.y > ROOF - 0.3 && h.pos.z < -34) this.ended = 'done';
  }
}

function yard(): Yard {
  const { x, z, h } = SHAFT;
  return {
    solids: [block(-4, 4, -1, 0, 5, 10, 'floor'), block(-2.2, 2.2, -0.5, 0, -12, 5, 'floor'),
      // cover on the bridge, and the post with the lock
      block(0.5, 2, 0, 2.2, 0.8, 1.3), block(-2, -0.5, 0, 2.2, -5.6, -5.1), block(1.85, 2.1, 0, 1.5, -8.7, -8.3),
      // the gatehouse, with the way through under it
      block(-8, -1.3, 0, 4.5, -15, -12), block(1.3, 8, 0, 4.5, -15, -12), block(-1.3, 1.3, 3, 4.5, -15, -12), block(-1.3, 1.3, -1, 0, -15, -12, 'floor'),
      // the yard, with a hole in it for the lift
      block(-8, 8, -1, 0, z + h, -15, 'floor'), block(-8, x - h, -1, 0, z - h, z + h, 'floor'), block(x + h, 8, -1, 0, z - h, z + h, 'floor'), block(-8.4, -8, 0, 5, -33, -15), block(8, 8.4, 0, 5, -33, -15),
      block(x - h - 0.12, x - h, 0, 2.2, z - h, z + h), block(x + h, x + h + 0.12, 0, 2.2, z - h, z + h), block(-5.6, -4.2, 0, 1.3, -20.5, -19), block(4.4, 6, 0, 1.3, -21, -19.6),
      // the building behind, and its roof
      block(-8, 8, -1, ROOF, -40, z - h), block(-8, 8, ROOF, ROOF + 0.02, -40, -34, 'pass')],
    spawn: V(0, 0, 7.5), facing: Math.PI,
    labels: [{ text: 'The lock', x: 1.9, y: 2.2, z: -8.4 }, { text: 'Goods lift', x: 0, y: 3, z: -29 }],
  };
}

/** 'well' plays it through; 'idle' stands in the light; 'taps' never holds the button; 'fights' has no box */
class Hand implements Player {
  readonly bot: Bot;
  private next = 0; private through = 0;
  constructor(readonly g: BoxRoom, readonly s: Scene, readonly how: string) { this.bot = new Bot(s.fight, ORDINARY, 'box', { ranged: false, hook: false, heavy: true }); }
  get hand() { return this.bot.hand; } get look() { return this.bot.look; }
  private face(at: Vec): void { const p = this.s.hero.pos; this.look.yaw = Math.atan2(p.x - at.x, p.z - at.z); }
  think(): void {
    const { g, bot, how } = this, { hero, fight } = this.s, p = hero.pos, { box } = g, hold = (): void => { if (how === 'taps') { bot.hand.release('interact'); if (fight.time > this.next) { bot.hand.tap('interact'); this.next = fight.time + 0.4; } } else if (how !== 'fights') bot.hand.press('interact'); };
    if (how === 'idle') { bot.hand.now += M.tick; bot.goal = V(0, 0, 3); this.look.yaw = 0; bot.hand.move.x = 0; bot.hand.move.y = p.z > 3 ? 1 : 0; return; }
    // (he watches the light go out along the bridge once)
    if (fight.time < 2.6) { bot.hand.now += M.tick; bot.hand.move.x = bot.hand.move.y = 0; this.face(V(0, 0, -9)); return; }
    if (g.goal === 'Get through the gate') {
      const at = V(1.1, 0, -8.4), busy = fight.foes.some((f) => f.open && f !== g.rifle && flat(f.pos, p) < 9);
      bot.goal = at;
      if (!busy && flat(p, at) < 0.5) {
        // he holds when the light has just gone by, or when one of hers is in front of it
        bot.hand.now += M.tick; bot.hand.move.x = bot.hand.move.y = 0; this.face(LOCK);
        if (box.far > 0 || g.drones > 0 || !g.sweep.on || [0, 1, 2, 3, 4, 5].every((t) => flat(g.sweep.spot(t), p) > 2.2)) hold(); else bot.hand.release('interact');
        return;
      }
      bot.hand.release('interact');
      // (not the man over the gate: nothing reaches him from here)
      bot.think(undefined, busy ? { target: g.spear } : { control: { at } });
      return;
    }
    // through the gate and out into the open, before they have him in the gateway
    if (p.z > -18.5 && this.through < 5 && (this.through += M.tick) > 0.8) {
      bot.hand.now += M.tick; bot.hand.release('interact'); this.face(V(0, 0, -30));
      const x = (p.z > -15 ? 0 : -1) - p.x, z = -20 - p.z, d = Math.hypot(x, z) || 1, c = Math.cos(this.look.yaw), n = Math.sin(this.look.yaw);
      bot.hand.move.x = (c * x - n * z) / d; bot.hand.move.y = (-n * x - c * z) / d;
      return;
    }
    this.through = Math.max(this.through, p.z <= -18.5 ? 9 : 0);
    const { ride } = g, on = ride.aboard !== null, up = p.y > ROOF - 1, foot = V(SHAFT.x, 0, SHAFT.z), flies = (f: Foe): boolean => TAKES.has(f.kind.id as string), near = fight.foes.some((f) => f.open && f !== g.rifle && !flies(f) && flat(f.pos, p) < 9);
    if (on || up || (!near && ride.isOpen(0))) {
      const to = up ? V(0, ROOF, -36) : p.z > -28.6 && Math.abs(p.x) > 0.6 ? V(0, 0, -28) : foot;
      bot.hand.now += M.tick; bot.hand.release('interact'); this.face(V(0, 0, -60));
      const x = to.x - p.x, z = to.z - p.z, d = Math.hypot(x, z), go = d > 0.3 && (up || on || ride.gateOpen[0] || p.z > -27) ? 1 : 0;
      bot.hand.move.x = go * (Math.cos(this.look.yaw) * x - Math.sin(this.look.yaw) * z) / (d || 1); bot.hand.move.y = go * (-Math.sin(this.look.yaw) * x - Math.cos(this.look.yaw) * z) / (d || 1);
      return;
    }
    bot.goal = p.z > -16 ? V(0, 0, -17) : V(-2, 0, -26);
    // the box in the middle of the fight: a drone while there are men to turn it on, and then the lift. He looks at it, and steps out of what comes
    const ready = box.rest <= 0 && !box.taken, drone = near && ready ? fight.foes.filter((f) => f.open && f.awake && flies(f) && fight.clear(fight.fighter.eye, f.chest)).sort((a, b) => flat(a.pos, p) - flat(b.pos, p))[0] : undefined;
    const at = drone ? drone.pos : !near && ready && p.z < -13 && !ride.isOpen(0) ? V(-1.9, 0, SHAFT.z + SHAFT.h) : null;
    if (at) this.face(at);
    if (at && !drone) { bot.hand.now += M.tick; bot.hand.move.x = 0; bot.hand.move.y = p.z > -24 ? 1 : 0; } else bot.think();
    if (at && box.on && (box.on.id === 'lift' || box.on.id.startsWith('drone'))) { hold(); bot.hand.release('attack'); if (drone && box.asking) { bot.hand.consume('attack', 9); bot.hand.consume('heavy', 9); } }
    else bot.hand.release('interact');
  }
}

export const bouts: Bout<BoxRoom>[] = [{
  id: 'box', name: 'Fei\'s box: a gate, a drone, a lift', row: 'P17', level: LEVEL,
  keys: 'E, held, points the box at a machine you can see. You may walk while you hold it. A blow breaks it.',
  yard, begin: (s) => new BoxRoom(s), bot: (g, s, how) => new Hand(g, s, how),
  view: (g, s, scene: THREE.Scene) => new BoxRoomView(g, scene),
}];
