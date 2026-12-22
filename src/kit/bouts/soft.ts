// K4b in a grey room, softly: floor thirty-one (M18, step 3). A landing three metres wide with a rail along it, six hired
// blades, and two hundred people asleep behind the doors. Each man he beats is caught by the collar and let down.
import * as THREE from 'three/webgpu';
import { type Vec } from '../../core/hook';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import { M } from '../../metrics';
import { Moves } from '../../moves/moves';
import type { Bout, Player, Scene, Yard } from '../bout';
import { block } from '../grey';
import type { Hero } from '../../hero/hero';
import type { HeroState } from '../../hero/state';
import { Many } from '../hazard-view';
import { KitPad, type Buttons } from '../pad';
import type { Game } from '../room';
import { Soft, SOFT } from '../soft';
import { Sounds } from '../sounds';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), RAIL = 1.75;

export class Landing implements Game {
  readonly goal = 'Put them down, softly'; readonly said: string[] = [];
  ended: Game['ended'] = null;
  t = 0;
  readonly soft: Soft; readonly all = 6;
  private sent = 0;
  constructor(readonly s: Scene) {
    s.fight.moves = new Moves(s.fight, { does: (id) => id === 'stop' });
    this.soft = new Soft(s.fight, s.hero, RAIL);
    this.soft.onEvent((e) => {
      if (e.type === 'falls') this.say(this.soft.falls > 1 ? 'Doors, all the way down.' : 'He falls. A door opens.');
      if (e.type === 'boom') this.say('The rail. Nobody moves.');
      if (e.type === 'laid' && this.soft.laid === 1) this.say('Like a sleeping child.');
    });
    this.sends(); this.sends();
  }
  say(t: string): void { if (this.said.at(-1) !== t) this.said.push(t); }
  private sends(): void { const f = this.s.fight.spawn('cleaver_boy', 12, V(this.sent % 2 ? 0.7 : -0.7, 0, 7 + this.sent % 2), { facing: Math.PI, committed: true, own: this.soft.wants(OWN.cleaver) }); f.wake(); this.sent++; }
  get up(): Foe[] { return this.s.fight.foes.filter((f) => f.open && f.alive); }
  get offer(): Game['offer'] { return this.soft.offer; }
  get count(): string { return `${this.soft.laid + this.soft.falls} of ${this.all}`; }
  tick(c: Buttons): void {
    this.t += M.tick; this.soft.tick(c);
    if (this.up.length < 2 && this.sent < this.all) this.sends();
    if (this.soft.falls > 1 || this.s.fight.fighter.down) this.ended = 'failed';
    else if (this.soft.laid + this.soft.falls === this.all) this.ended = 'done';
  }
}

/** 'well' fights and catches; 'rough' fights as anywhere else, and lets them fall; 'idle' stands there; 'rail' does as 'well', but begins with a heavy blow at the rail */
class Quiet implements Player {
  readonly hand = new KitPad(); look = { yaw: Math.PI, pitch: -0.12 };
  private cutT = 0;
  constructor(readonly g: Landing, readonly s: Scene, readonly how: string) {}
  think(): void {
    const { hand, look, how, g } = this, { fight, hero: h } = this.s, { soft } = g, d = (f: Foe) => Math.hypot(f.pos.x - h.pos.x, f.pos.z - h.pos.z);
    hand.now += M.tick; this.cutT -= M.tick; hand.move.x = hand.move.y = 0;
    if (how === 'idle' || fight.fighter.down) return;
    const next = [...soft.sway.keys()].sort((a, b) => d(a) - d(b))[0], foe = [...g.up].filter((f) => !soft.sway.has(f) && soft.held?.foe !== f).sort((a, b) => d(a) - d(b))[0];
    const blow = fight.director.tells.filter((t) => !t.struck && !t.cancelled && t.attack.mul > 0 && d(t.foe) < 4).sort((a, b) => a.strikeAt - b.strikeAt)[0], left = blow ? blow.strikeAt - fight.time : 9;
    if (soft.held) return;
    if (how === 'rail' && !soft.booms) { if (h.pos.x < 0.9) hand.world(1, 0, look); else if (this.cutT <= 0) { hand.tap('heavy'); this.cutT = 0.8; } return; }
    if (next && how !== 'rough' && (left > 0.35 || soft.sway.get(next)! < 0.5)) { hand.release('parry'); if (soft.near) hand.tap('interact'); else hand.to(h.pos, next.pos.x, next.pos.z, look); return; }
    if (left < 0.3) { if (fight.fighter.act === null || left < 0.2) hand.press('parry'); return; }
    if (hand.isHeld('parry')) { hand.release('parry'); return; }
    if (!foe) return;
    look.yaw = Math.atan2(foe.pos.x - h.pos.x, foe.pos.z - h.pos.z) + Math.PI;
    if (d(foe) > 2) hand.to(h.pos, foe.pos.x, foe.pos.z, look);
    if (d(foe) < 2.4 && this.cutT <= 0 && left > 0.7) { hand.tap('attack'); this.cutT = 0.32; }
  }
}

const landing = (): Yard => ({ solids: [block(-1.5, 2, -1, 0, -6, 12, 'floor'), block(-1.9, -1.5, 0, 3.4, -6, 12), block(RAIL + 0.1, RAIL + 0.2, 0, 1.05, -6, 12), block(-1.5, 2, 0, 3.4, -6.4, -6), block(-1.5, 2, 0, 3.4, 12, 12.4)], spawn: V(0, 0, 0), facing: 0 });

function view(g: Landing, s: Scene, scene: THREE.Scene) {
  const doors = new Many(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicNodeMaterial(), 16), rings = new Many(new THREE.RingGeometry(0.93, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicNodeMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 12);
  scene.add(doors.mesh, rings.mesh);
  const m = new THREE.Matrix4(), c = new THREE.Color(), live: { at: Vec; t: number; far: number; soft: boolean }[] = [];
  g.soft.onEvent((e) => {
    const n = Sounds.now;
    if (e.type === 'boom') { live.push({ at: V(RAIL, 0.6, s.hero.pos.z), t: 0, far: 7, soft: false }); n?.play('boss_slam', { volume: 0.7, pitch: 0.7 }); }
    if (e.type === 'falls') { live.push({ at: { ...e.foe.pos }, t: 0, far: 9, soft: false }); n?.play('land_heavy', { pos: e.foe.pos, volume: 1.3 }); }
    if (e.type === 'laid') { live.push({ at: { ...e.foe.pos }, t: 0, far: 0.9, soft: true }); n?.play('land', { pos: e.foe.pos, volume: 0.12 }); }
  });
  return { /** his hands on the collar, for as long as he lets somebody down */ wears(foe: Foe | null, body: Hero) {
    if (foe) return;
    const update = body.update.bind(body); let had = false;
    body.update = (dt: number, st: HeroState) => {
      const at = g.soft.collar, sx = Math.cos(st.facing) * 0.13, sz = -Math.sin(st.facing) * 0.13;
      if (at) st.contact = { weight: 1, lean: 0.8, left: { x: at.x + sx, y: at.y, z: at.z + sz, curl: 0.8 }, right: { x: at.x - sx, y: at.y - 0.08, z: at.z - sz, curl: 0.8 } }; else if (had) st.contact = undefined;
      had = !!at; update(dt, st);
    };
  }, draw(dt: number) {
    // six doors, and a line of light under each that has woken
    doors.begin();
    for (let i = 0; i < 6; i++) { const z = -4 + i * 2.8, on = g.soft.falls > 0 && i % 3 < g.soft.falls * 2; doors.add(m.makeScale(0.03, 2.05, 0.95).setPosition(-1.49, 1.03, z), c.setRGB(0.09, 0.05, 0.03)); doors.add(m.makeScale(0.05, 0.04, 0.95).setPosition(-1.47, 0.03, z), on ? c.setRGB(1.9, 1.2, 0.5) : c.setRGB(0.02, 0.02, 0.02)); }
    doors.end(); rings.begin();
    for (let i = live.length - 1; i >= 0; i--) { const r = live[i]; if ((r.t += dt) > 0.9) { live.splice(i, 1); continue; } const u = r.t / 0.9, k = r.far * (1 - (1 - u) ** 2); rings.add(m.makeScale(k, 1, k).setPosition(r.at.x, r.at.y + 0.04, r.at.z), (r.soft ? c.setRGB(0.2, 0.3, 0.32) : c.setRGB(1.4, 0.3, 0.1)).multiplyScalar(1 - u)); }
    // who sways: a thin ring that closes as he goes
    for (const [f, t] of g.soft.sway) { const k = 0.35 + 0.7 * (t / SOFT.sways); rings.add(m.makeScale(k, 1, k).setPosition(f.pos.x, f.pos.y + 0.03, f.pos.z), c.setRGB(0.9, 0.8, 0.5)); }
    rings.end();
  } };
}
export const bouts: Bout<Landing>[] = [{
  id: 'soft', name: 'Let them down softly', row: 'K4b', keys: 'Who has had enough sways: {interact} catches him. A heavy blow by the rail booms.', level: 12, yard: landing,
  begin: (s) => new Landing(s), bot: (g, s, how) => new Quiet(g, s, how), view,
}];
