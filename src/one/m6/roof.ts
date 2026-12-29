// Mission 6, the roof (steps 6 to 8). He stands in the brick doorway where the only stair begins, and may not leave it for one exchange: the kit's own
// (src/kit/bouts/stands.ts, Step), forty seconds long. After that nothing is asked of him. The stair runs or it does not, and what counts is whether it is
// clear when the roof cracks, not whether he fought. Then her cart: he strikes, or takes the other end. The two are kept apart.
//
// The doorway's sill is the zero point of the whole place, and he looks +z out of it. She and the squad are the fight's, and that is the city's: `here` says where one of them is on the roof.
import { BLOCK, strayed } from './ground';
import * as THREE from 'three/webgpu';
import type { Beat, Extra, Game, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { angDiff } from '../../core/rng';
import { OneOnOne } from '../../duel/one';
import { send } from '../../foes/kinds';
import type { Foe } from '../../foes/foe';
import type { Nav } from '../../foes/nav';
import { Step } from '../../kit/bouts/stands';
import { StandView } from '../../kit/stand-view';
import { M } from '../../metrics';
import { Moves } from '../../moves/moves';
import { RESIDENTS, type Resident, type Residents } from '../residents';
import type { Standing } from '../standing';
import { Cast } from './cast';
import { AtWork, Fences } from './her';
import { cartThings, painted } from '../../look/terrace/furnish';
import { made } from './homes';
import { crack } from './drop';
import { puts, seat } from './where';
import { sceneOf, stairOf, type CartMark, type StairMark } from './more';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), DT = M.tick, flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);
export const ROOF = {
  /** she asks him for the stair, he says no (s): so long before she comes */ asks: 7,
  /** where she works, and which way she looks: not at him */ work: { at: V(2.8, 0, 4.4), facing: 0.6 },
  /** the free part lasts so long, or until he has nearly had her (s) */ lasts: 150,
  /** he hasn't drawn on her for so long: the arrest squad comes up the stair (s); and she fells one of them every so often */ squad: 60, fells: 11,
  /** he has the doorway while he is this near its middle (m) */ door: 1.35,
  /** he swings this near her, and faces her this far (m, rad): he has drawn on her */ draws: 3.4, off: 1,
  /** he has not swung for so long and is so far from her: she breaks off (s, m) */ calm: 1.2, away: 3.4,
  /** one after another into the stair (s), and with him lending a hand */ apart: [2.4, 1.2], pace: 1.5, room: 0.9, most: RESIDENTS.length,
} as const;
export const CART = {
  /** the middle of it, in the crack */ at: V(-3, 0, 3.4), /** half as long as it is (m) */ long: 0.85,
  /** nothing that is pressed counts for so long (s) */ deaf: 0.75, /** he does nothing for so long, and she asks him (s) */ waits: 8,
  /** a cut reaches her from here, and a stray light one only from there (m) */ reach: 2.4, light: 1.75,
} as const;

/** out of the huts, round, and in at the door */
const WAYS = [[V(9.4, 0, 1.4), V(5.2, 0, 2.6), V(0.5, 0, 1.7)], [V(-9.4, 0, 1.6), V(-5.6, 0, 1.9), V(-0.5, 0, 1.7)]].map((w) => [...w, V(0, 0, 0.2), V(0, 0, -3.4)]);
interface Goes { way: readonly Vec[]; i: number; p: Vec; facing: number; in: boolean }

/** everybody on the roof who is not in a fight: they go down the stair one after another, while there is a way */
export class Leaving {
  readonly all: Goes[] = []; down = 0; private nextT = 0; private n = 0;
  /** true: just now one of them has got in */
  tick(clear: boolean, helped: boolean): boolean {
    if ((this.nextT -= DT) <= 0 && this.all.length < ROOF.most) { const way = WAYS[this.n++ % 2]; this.all.push({ way, i: 1, p: { ...way[0] }, facing: 0, in: false }); this.nextT = ROOF.apart[helped ? 1 : 0]; }
    let went = false; const ahead: Goes[] = [];
    for (const g of this.all) {
      const to = g.way[g.i], d = flat(g.p, to), last = g.i >= g.way.length - 2, held = !clear && !g.in && last, near = ahead.some((o) => o !== g && !(!g.in && o.in) && flat(o.p, to) < d && flat(o.p, g.p) < ROOF.room); ahead.push(g);
      if (!held && !near) { const by = Math.min(d, ROOF.pace * DT); if (d > 1e-4) { g.p.x += ((to.x - g.p.x) / d) * by; g.p.z += ((to.z - g.p.z) / d) * by; g.facing = Math.atan2(to.x - g.p.x, to.z - g.p.z); } if (d - by < 0.05) { if (last && !g.in) { g.in = true; went = true; this.down++; } g.i++; } }
    }
    for (let i = this.all.length - 1; i >= 0; i--) if (this.all[i].i >= this.all[i].way.length) this.all.splice(i, 1);
    return went;
  }
}

/** the roof with everybody on it, from the end of the exchange until it goes */
export class Roof implements Extra {
  /** he neither fights nor helps, for so long already (s) */ idle = 0;
  mode: 'works' | 'drawn' = 'works'; t = 0; calm = 0; readonly leaving = new Leaving(); readonly squad: Foe[] = []; came = false; threads = 0;
  readonly one: OneOnOne; /** what he has in his arms */ carried = false; cracked = false; private helped = 0; private quiet = 0; private fell = 0; private stayed = 0; private readonly told = new Set<string>(); private readonly was: Game['fight']['moves']; private readonly moves: Moves;
  private seen: unknown = null; private leavers: Residents | null = null; private readonly names = new Map<Goes, Resident>(); private readonly were = new Map<Goes, Vec>(); private ho: Standing | null = null; private things: THREE.Group | null = null; private trunk: THREE.Object3D | null = null; private crack: THREE.Object3D | null = null; private stopped = false;
  constructor(readonly game: Game) {
    const { fight } = game; this.was = fight.moves; fight.moves = this.moves = new Moves(fight, { does: (id) => id === 'stop' || id === 'slide' || id === 'listen' });
    const { city, door } = seat(game), floor = new THREE.Group(); city.scene.add(floor); this.nav = floors.get(game);
    this.one = new OneOnOne(fight, 'second', { start: () => ({ at: door.to(ROOF.work.at.x, 0, ROOF.work.at.z), facing: ROOF.work.facing + door.out }), floor, y: door.at.y, ...(this.nav && { nav: this.nav }) }, (e) => { if (e.type === 'cut') this.threads++; if (e.type === 'lifts') city.sound('duel_point', this.one.foe.chest); }, game.him, game.zhen);
    this.floor = floor; this.works(); game.wears(this.one.foe, { group: new THREE.Group(), draw: () => {} }); city.scene.add(this.one.group); game.extras.add(this); roofs.set(game, this);
  }
  private readonly floor: THREE.Group; private readonly nav: Nav | undefined;
  /** where somebody of the fight is, on the roof */ private here(p: Vec): Vec { return seat(this.game).door.from(p); }
  static of(game: Game, fresh: boolean): Roof { const r = roofs.get(game); if (r && !fresh) return r; r?.stop(); return new Roof(game); }
  /** she goes back to work, that second */
  works(): void { const { foe, her } = this.one; this.mode = 'works'; foe.hold(0); foe.yielded = true; foe.awake = false; foe.vel.x = foe.vel.z = 0; her.phase = 'waits'; this.calm = 0; }
  private draws(): void { const { foe, her } = this.one; this.mode = 'drawn'; foe.yielded = false; foe.wake(); her.phase = 'comes'; this.quiet = 0; this.cue('draws'); }
  cue(name: string): void { if (!this.told.has(name)) { this.told.add(name); this.game.cue(name); } }
  get him(): Vec { return this.game.hero.pos; }
  /** he stands where the stair begins */
  get inDoor(): boolean { return Math.hypot(this.him.x, this.him.z) < ROOF.door || (Math.abs(this.him.x) < 1 && this.him.z < 0.6 && this.him.z > -5); }
  /** Who goes over the edge of the roof. He has a moment for his hook, then he is back on it where he last stood well, and it has cost him something; her clock runs on. A guard is gone */
  private stood: Vec = V(0, 0, 3);
  edge(): void {
    const { hero, fight } = this.game, h = hero.pos; if (hero.grounded && h.y > -0.5 && Math.abs(h.x) < BLOCK.side - 1.5 && h.z < BLOCK.front - 1.2 && h.z > 0) this.stood = { ...h };
    if (strayed(h, hero.grounded)) { puts(this.game, { ...this.stood, y: this.stood.y + 0.05 }); this.game.sound('wall_crack', this.stood); return; }
    if (h.y < -12 && hero.st !== 'zip') { const { fighter } = fight; puts(this.game, { ...this.stood, y: this.stood.y + 0.05 }); fighter.hp = Math.max(Math.ceil(fighter.maxHp * 0.15), fighter.hp - Math.ceil(fighter.maxHp * 0.2)); this.game.sound('wall_crack', this.stood); }
    for (const f of this.squad) if (this.here(f.pos).y < -4 && !f.gone && fight.foes.includes(f)) { f.yielded = true; fight.remove(f); }
  }
  get up(): Foe[] { return this.squad.filter((f) => f.alive && this.here(f.pos).y > -4 && !f.gone && !f.yielded); }
  /** may anybody walk down it now? Nobody walks past two swords, or past the squad */
  get clear(): boolean { return this.mode === 'works' && !this.inDoor && !this.up.length; }

  /** one tick of the free part. True: the roof cracks */
  play(): boolean {
    const { game, one } = this, { fight, hero } = game, h = hero.pos, foe = one.foe, act = fight.fighter.act; this.t += DT; one.tick(); this.edge(); const { door } = seat(game), at = this.here(foe.pos);
    const off = Math.abs(angDiff(hero.facing, Math.atan2(at.x - h.x, at.z - h.z))), d = flat(h, at), swings = !!act && act !== this.seen; this.seen = act;
    this.quiet = act || game.hand.isHeld('parry') ? 0 : this.quiet + DT;
    this.idle = this.mode === 'works' && !this.carried && this.helped <= 0 && !this.up.length ? this.idle + DT : 0;
    if (this.mode === 'works') {
      this.calm += DT; if (swings && !this.up.length && d < ROOF.draws && off < ROOF.off) this.draws(); else this.homeward();
      // whoever hasn't drawn again after a minute: they come up against everybody who comes down
      if (!this.came && this.calm > ROOF.squad) { this.came = true; for (const [i, x] of [-0.6, 0.6, 0, 0.4].entries()) this.squad.push(send(fight, i ? 'baton' : 'shield', fight.fighter.level, door.to(x, 0, -1.6 - 0.7 * i), { facing: door.out, committed: true, ...(this.nav && { nav: this.nav }) })); for (const f of this.squad) f.wake(); }
      const { up } = this; if (up.length) { if ((this.fell += DT) > ROOF.fells) { this.fell = 0; const f = up[up.length - 1]; if (flat(this.here(f.pos), h) > 2) this.fells(f); } }
    } else {
      this.calm = 0; if (this.t > 0 && this.threads > 0) this.cue('fighting');
      // she never chases him: he lowers his sword and steps aside, and she breaks off
      if (this.quiet > ROOF.calm && d > ROOF.away && !foe.act) this.works();
    }
    this.lends(); if (this.leaving.tick(this.clear, this.helped > 0)) game.sound('table_tap'); this.helped -= DT;
    this.stayed = this.mode === 'works' && this.inDoor && !this.up.length ? this.stayed + DT : 0; if (this.stayed > 3) this.cue('stays-in-the-doorway');
    return (this.cracked = this.t >= ROOF.lasts || one.over);
  }
  /** she has one of them down for him */
  private fells(f: Foe): void { f.yielded = true; f.awake = false; seat(this.game).city.sound('jian_hit', f.pos); }
  /** back to where she was busy, and with her eyes on that */
  homeward(to: { at: Vec; facing: number } = ROOF.work, pace = 1.7): boolean {
    const { foe } = this.one, { door } = seat(this.game), me = this.here(foe.pos), { x: dx, z: dz } = door.dir(to.at.x - me.x, to.at.z - me.z), d = Math.hypot(dx, dz), there = d < 0.08, want = there ? to.facing + door.out : Math.atan2(dx, dz), turn = angDiff(foe.facing, want);
    if (!there) { const by = Math.min(d, pace * DT); foe.carry((p) => ({ x: p.x + (dx / d) * by, y: p.y, z: p.z + (dz / d) * by }), 0); foe.vel.x = (dx / d) * pace; foe.vel.z = (dz / d) * pace; } else foe.vel.x = foe.vel.z = 0;
    foe.facing += Math.sign(turn) * Math.min(Math.abs(turn), 4 * DT); return there && Math.abs(turn) < 0.05;
  }
  /** a trunk by the hut: he can take it to the stair, and they get down faster for it */
  private readonly load = V(5.4, 0, 4.6);
  private lends(): void { if (this.carried && Math.hypot(this.him.x, this.him.z - 1) < 2) { this.carried = false; this.game.hero.empty(); this.helped = 25; } }
  use(): { at: Vec; word: string; press(): void } | null {
    const { hero } = this.game; if (this.mode !== 'works' || this.carried || this.helped > 0 || flat(this.him, this.load) > 1.6) return null;
    return { at: this.load, word: 'Lift', press: () => { if (hero.take({ id: 'trunk', kilos: 24, how: 'front' })) { this.carried = true; this.cue('fighting'); } } };
  }
  end(): void { if (this.carried) { this.carried = false; this.game.hero.empty(); } for (const f of this.squad) if (this.game.fight.foes.includes(f)) this.game.fight.remove(f); this.squad.length = 0; this.works(); }

  draw(): void { /* (with the beats, which know where between two ticks this is) */ }
  picture(dt: number, between: number): void {
    const { game, one, leaving } = this, { scene } = game;
    if (!this.things) {
      if (painted()) void made(game).then(({ all }) => { if (this.stopped) all.stop(); else this.leavers = all; }, (e: unknown) => console.warn('the people of the roof do not come:', e));
      this.things = new THREE.Group(); const cart = new THREE.Group(); cart.position.set(CART.at.x, 0, CART.at.z); cart.rotation.set(0, 0, -0.1); this.trunk = new THREE.Group(); this.trunk.position.set(this.load.x, 0, this.load.z);
      void cartThings().then((t) => { if (this.stopped) return; cart.add(...t.cart); this.trunk!.add(...t.trunk); }).catch((e: unknown) => console.warn('the cart does not come:', e));
      this.crack = crack(); this.things.add(cart, this.trunk, this.crack); scene.add(this.things);
      this.ho = Cast.of(game).take('ho', this, { x: 1.7, z: 1.9, facing: -2.2 }); this.ho.looks = () => this.him;
    }
    const h = game.hero.pos, y = game.hero.facing; if (this.trunk) { /* across his arms, whichever way he goes */ this.trunk.rotation.y = this.carried ? y : 0; if (this.carried) this.trunk.position.set(h.x + Math.sin(y) * 0.47, h.y + 0.82, h.z + Math.cos(y) * 0.47); else if (this.helped > 0) this.trunk.position.set(1.5, 0, 0.4); else this.trunk.position.set(this.load.x, 0, this.load.z); }
    this.crack!.visible = this.cracked; if (this.inDoor && this.mode === 'works') this.ho!.goes(0.35, 1.45, Math.PI); else this.ho!.goes(1.7, 1.9, -2.2); this.ho!.tick(dt); this.ho!.draw(dt);
    if (this.leavers) this.goes(this.leavers, dt); one.draw(dt, between);
  }
  /** those who leave, each as one of the house's people for as long as he is on the roof */
  private goes(them: Residents, dt: number): void {
    const { names, were, leaving } = this; for (const [g, who] of names) if (!leaving.all.includes(g)) { them.away(who); names.delete(g); were.delete(g); }
    for (const g of leaving.all) {
      let who = names.get(g); if (!who) { const taken = new Set(names.values()), n = RESIDENTS.length; for (let i = 0; i < n && !who; i++) { const q = RESIDENTS[(this.turn + i) % n]; if (!taken.has(q)) { who = q; this.turn += i + 1; } } if (!who) continue; names.set(g, who); }
      const was = were.get(g), speed = was && dt > 0 ? Math.min(ROOF.pace, flat(was, g.p) / dt) : 0; were.set(g, { ...g.p }); them.put(who, g.p, g.facing, { speed });
    }
    them.tick(dt); them.draw(dt);
  }
  private turn = 0;
  stop(): void {
    if (this.stopped) return; this.stopped = true; const { game } = this; this.end(); this.one.end(); this.floor.removeFromParent(); this.moves.end(); game.fight.moves = this.was;
    this.things?.removeFromParent(); this.leavers?.stop(); Cast.of(game).give('ho', this); game.extras.delete(this); roofs.delete(game);
  }
}
const roofs = new WeakMap<Game, Roof>();
const ENDLESS = 1e7;
/** the ways of whoever fights on the roof: the city's own know nothing of what the story has put there */
const floors = new WeakMap<Game, Nav>(); export const waysOf = (game: Game, nav: Nav): void => { floors.set(game, nav); };

// ---------------------------------------------------------------- the three beats
/** Step 6. Compulsory: nothing he does shortens it, and it can't be left */
export const exchange: Beat = ({ game, fresh, tries }) => {
  const { fight, scene } = game, { city, door } = seat(game), was = fight.moves; let t = tries ? ROOF.asks - 0.6 : 0, step: Step | null = null, seen = 0, view: StandView | null = null, her: { draw(dt: number, him: Vec): void } | null = null, lost = 0, /** off his step, and not on his way back (s) */ away = 0; const own = new THREE.Group();
  if (fresh || flat(game.hero.pos, V(0, 0, 0)) > 0.02) game.put('doorway'); game.cam.pitch = -0.12; game.cam.cut(); scene.add(own); if (game.zhen) scene.add(game.zhen.group);
  /* (the four who come up later: their bodies are made now, while she speaks) */ void game.readies?.({ shield: 1, baton: 3 }).catch((e: unknown) => { console.warn('not made beforehand:', e); });
  return {
    /** the kit's own, for a bot */ get step() { return step; },
    /** nobody can beat her here, and he may not leave: that is what he can do */ get todo() { return step ? { text: 'Stand against Zhen' } : null; },
    get hands() { return step ? 'all' as const : 'none' as const; }, get duel() { return step ? true as const : undefined; },
    tick() {
      t += DT; if (!step) { if (t < ROOF.asks) return 'on'; game.put('doorway'); game.cam.pitch = -0.12; step = new Step(sceneOf(city), { at: door.to(0, 0, 0), out: door.out }, floors.get(game)); const { foe } = step.her; /* (nothing he does to her ends it: her health is no number to show, and "Beat Zhen" no goal. From a million on the page shows neither) */ (foe as { maxHp: number }).maxHp = foe.hp = ENDLESS; /* (no tap of parry stops her thrust, and on the step no dodge gets him out of it: only the held one, which the sign has to say) */ foe.change(foe.kind.attacks.map((a) => ({ ...a, does: a.heavy ? 'hold' : 'parry' })), foe.kind.speed, 0); if (game.zhen) city.scene.add(game.zhen.group); if (game.zhen) game.wears(foe, { group: new THREE.Group(), draw: (dt, him) => { her = her instanceof Fences ? her : new Fences(foe, game.zhen!); her.draw(dt, him); } }); }
      // (Every cut of his carries him a little towards her. Out on the roof her clock stands still and she waits, for good: so he is taken back to the doorway, and if his feet can't, he is put there)
      { const f = fight.fighter, h = game.hero.pos, far = flat(h, V(0, 0, 0)); away = step.stand.held || f.floored || !f.alive ? 0 : away + DT; if (away > 3.5) { away = 0; game.put('doorway'); } else if (away > 0.7) f.step(Math.atan2(-h.x, -h.z) + door.out, far, far / 3); }
      step.tick(); if (step.lostTries > lost) { lost = step.lostTries; game.sound('m6/stair-head.again'); }
      if (step.stand.stopped > seen) { seen = step.stand.stopped; game.sound('table_tap'); }
      return step.ended === 'done' ? 'done' : step.ended === 'failed' ? 'lost' : 'on';
    },
    draw(dt: number) {
      if (!step) { if (game.zhen) (her ??= new AtWork(game.zhen, { pos: V(0.3, 0, 4.2), facing: 0.2 })).draw(dt, game.hero.pos); return; }
      if (!view) {
        view = new StandView(step, own as unknown as THREE.Scene); city.scene.add(own); /* (the kit draws it where the fight is; and a lamp more would have every shader of the city made anew) */ own.children.find((o) => (o as THREE.PointLight).isPointLight)?.removeFromParent();
        // (what else the kit shows here is made between the pictures, and is there as soon as it can be drawn)
        const v = (game as unknown as { view?: { makes?(o: THREE.Object3D): Promise<void> } }).view; if (v?.makes) { own.visible = false; void v.makes(own).then(() => { own.visible = true; }); }
      }
      view.draw(dt);
    },
    stop() { if (step) { step.stand.end(); step.moves.end(); if (fight.foes.includes(step.her.foe)) fight.remove(step.her.foe); if (step.ended === 'done') game.cue('exchange-over'); } fight.moves = was; own.removeFromParent(); game.zhen?.group.removeFromParent(); },
  } as Playing;
};

/** Step 7. The game asks for nothing */
export const free: Beat = ({ game, fresh, tries }) => {
  // (who is beaten up here gets up in the doorway, and the roof has not waited for him: only his last ten seconds are played again)
  const before = tries ? spent.get(game) ?? 0 : 0, roof = Roof.of(game, fresh); if (fresh) { game.put('doorway'); roof.t = Math.max(0, before - 10); }
  return {
    /** the goal stands there as ever; whoever has done nothing about it for twenty seconds is told what can be done */ get todo() { return roof.idle > 20 ? { text: 'Draw on Zhen, or carry a trunk to the stair' } : null; },
    get hands() { return roof.carried ? 'walk' as const : 'all' as const; }, get duel() { return roof.mode === 'drawn' ? true as const : undefined; }, use: () => roof.use(),
    tick() {
      const over = roof.play(); spent.set(game, roof.t); if (!over) return 'on';
      // what counts is this moment, and it is kept before anybody has a word about it
      game.mark('stair', roof.clear ? 'clear' : 'blocked'); chosen.set(game, roof.clear ? 'clear' : 'blocked');
      game.sound('wall_crack', CART.at); game.sound('groan', V(0, 0, 0)); game.cue('crack'); roof.end(); return 'done';
    },
    draw: (dt, between) => roof.picture(dt, between), stop() { if (!roof.cracked) roof.stop(); },
  };
};
/** how long the roof has stood, over a defeat */
const spent = new WeakMap<Game, number>();
/** what it was, until the page has it */
const chosen = new WeakMap<Game, StairMark>();

/** Step 8. Nothing on the screen says attack, and nothing says don't */
export const cart: Beat = ({ game, fresh }) => {
  const roof = Roof.of(game, fresh), { fight, hero } = game; let t = 0, asked = false, is: CartMark | null = null, over = 0, seen: unknown = null, hit = false;
  if (fresh) { game.put({ at: V(0.6, 0.03, 3.2), facing: -Math.PI / 2 }); if (!game.chose('stair')) game.mark('stair', chosen.get(game) ?? 'clear'); game.cue('crack'); }
  roof.cracked = true; const her = roof.one.foe, hers = V(CART.at.x + 0.2, 0, CART.at.z + 1.05), other = V(CART.at.x + CART.long + 0.9, 0, CART.at.z);
  const ends = (how: CartMark): void => { if (is) return; is = how; game.mark('cart', how); over = how === 'cut' ? 1.6 : 3.6; if (how === 'lifted') game.cue('takes-the-cart'); };
  return {
    get hands() { return is ? 'none' as const : t < CART.deaf ? 'walk' as const : 'all' as const; },
    tick() {
      t += DT; roof.one.tick(); roof.edge(); const h = hero.pos, at = seat(game).door.from(her.pos);
      // (she bends to it with her open side to him: her left, a third of the way round)
      roof.homeward({ at: hers, facing: Math.atan2(h.x - at.x, h.z - at.z) - 1.9 }, 4);
      if (is) return (over -= DT) <= 0 ? 'done' : 'on';
      const a = fight.fighter.act; if (a !== seen) { seen = a; hit = false; }
      if (a && !hit && t > CART.deaf && a.t >= a.move.wind) { hit = true; if (flat(h, at) < (a.move.heavy ? CART.reach : CART.light) && Math.abs(angDiff(hero.facing, Math.atan2(at.x - h.x, at.z - h.z))) < 0.8) { fight.freeze(16); seat(game).city.sound('jian_heavy', her.chest); ends('cut'); return 'on'; } }
      if (!asked && t > CART.waits) { asked = true; game.cue('does-nothing'); } if (asked && t > CART.waits + 3) ends('lifted');
      return 'on';
    },
    use: () => (!is && t > CART.deaf && flat(hero.pos, other) < 1.5 ? { at: other, word: 'Lift', press: () => ends('lifted') } : null),
    draw: (dt, between) => roof.picture(dt, between), stop() { roof.stop(); },
  } as Playing;
};
export { stairOf };
