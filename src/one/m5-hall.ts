// Foreman Wu on the screen (her rules are m5-wu.ts): the rows and how they sound, her body with a pole that gets shorter, the red handle, the
// lamps going out, and the end, where she steps after her pole and he has her by the collar.
import * as THREE from 'three/webgpu';
import type { Beat, Extra, Game, Playing } from '../../pages/one/types';
import type { Foe } from '../foes/foe';
import type { Hero } from '../hero/hero';
import { HazardView } from '../kit/hazard-view';
import { Hazards, type Cue, type Row } from '../kit/hazards';
import { M } from '../metrics';
import { FoeBody } from '../yard/bodies';
import type { Parts } from '../yard/parts';
import { WU_ROLE } from './m5-folk';
import { hangGlasses } from './m5-glasses';
import { burnsIn, STEAM, ways } from './m5-switch';
import { SWITCH } from './m5-where';
import { once, shot } from './m2/talks';
import { Cast } from './m4/cast';
import { HALL, WU, WuFight } from './m5-wu';
import { headed, type Standing } from './standing';

const PI = Math.PI;
/** what a row says for itself: that it wakes, that it is live, that it is dead, and that it has him */
const HEARD: Partial<Record<Cue['what'], readonly string[]>> = { warn: ['lever', 'neon_buzz'], on: ['drone_zap'], off: ['lever'], hit: ['thunder_crack'] };

/** the rows of the hall as they are drawn, from beat to beat; whichever fight is on brings its own */
class Rows implements Extra {
  now: Hazards = new Hazards([]); private readonly view: HazardView;
  /** `game`: the hall's, in its own metres; `city`: where the rows really lie, and are drawn */
  constructor(private readonly game: Game, private readonly city: Game) { const self = this; this.view = new HazardView({ get all() { return self.now.all; }, onCue() {} } as unknown as Hazards, city.scene, game.fight); game.extras.add(this); }
  wears(h: Hazards): void { this.now = h; h.onCue((c) => { for (const id of HEARD[c.what] ?? []) this.city.sound(id, c.at); }); }
  /** a live row is the light of the hall, once the lamps are out: the one nearest to him, and it flickers */
  private lights(dt: number): void {
    this.t += dt; const b = burnsIn.get(this.game); if (!b) return; const { z } = this.game.hero.pos, at = (h: Row): number => SWITCH.from(h.at).z; let row: Row | null = null; for (const h of this.now.all as unknown as readonly Row[]) if (h.state === 'on' && (!row || Math.abs(at(h) - z) < Math.abs(at(row) - z))) row = h;
    const lies = row ? { x: 0.8 * Math.sin(this.t * 31), y: 0.5, z: at(row) } : { x: 0, y: 2.6, z: z - 2.5 };
    // (in the dark, between two rows, there is a last glow of it left, enough to see her by)
    const power = row ? 13 + 6 * Math.sin(this.t * 47) * Math.sin(this.t * 17.3) : this.dark ? this.glow : 0; b.row = power ? { at: lies, colour: [0.62, 0.82, 1], power } : null; b.lamps = this.dark ? 0 : 1;
  }
  /** her lamps are out */ dark = false; /** what is left then between two live rows */ glow = 4; private t = 0;
  draw(dt: number): void { this.lights(dt); STEAM.time.value += dt; STEAM.light.value = this.dark ? 0.12 : 1; this.view.draw(dt, this.city.hero.pos, this.city.camera); }
  stop(): void { this.now = new Hazards([]); this.dark = false; this.glow = 4; }
}
const rows = new WeakMap<Game, Rows>(); /** made with the place (`city`), and there for every beat in it */ export function rowsOf(game: Game, city?: Game): Rows { let r = rows.get(game); if (!r) rows.set(game, (r = new Rows(game, city ?? game))); return r; }

/** Behind the black that a place opens with they are drawn below the floor in every size of their heads, and stand where they belong with the first tick.
 *  A head whose finest size is first wanted at a cut to its face comes a second late, and somebody without a head says the line */
export const drawnFirst = (game: Game, p: Playing, ...who: Standing[]): Playing => {
  // (he himself stands where he is, and is only drawn whether the lens has him or not)
  const his: THREE.Object3D[] = []; game.him?.group?.traverse((o) => { if (o.frustumCulled) { his.push(o); o.frustumCulled = false; } });
  for (const s of who) s.hide(true); let up = false; const tick = p.tick.bind(p);
  return Object.assign(p, { tick(dt: number) { if (!up) { up = true; for (const s of who) s.hide(false); for (const o of his) o.frustumCulled = true; } return tick(dt); } });
};

const HERS = new WeakMap<object, Promise<void>>();
/** her finished head, once for each of her bodies: the one that talks and the one that fights */
export function wuHead(body: Hero): Promise<void> { let p = HERS.get(body); if (!p) { if (typeof document === 'undefined') p = Promise.resolve(); else { hangGlasses(body); p = headed(body, 'foreman-wu'); } HERS.set(body, p); } return p; }
/** her body in the fight, and the pole: insulated, yellow at its end, as long as there is of it */
export class WuBody {
  readonly body: FoeBody; readonly group: THREE.Object3D; readonly pole = new THREE.Group(); private readonly rod: THREE.Mesh; private readonly tip: THREE.Mesh; private long: number = WU.pole;
  private fight: Pick<WuFight, 'foe' | 'pole'> | null = null;
  constructor(parts?: Parts) {
    this.body = new FoeBody({ kind: { id: 'spear' }, id: 0, gone: true, struck: null } as unknown as Foe, 'npc', WU_ROLE, parts); this.group = this.body.body.group; const { gripR } = this.body.body.sockets; for (const o of gripR.children) if ((o as THREE.Mesh).isMesh) o.visible = false;
    this.rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 1, 12).translate(0, 0.5, 0), new THREE.MeshStandardNodeMaterial({ color: 0xb5541c, roughness: 0.55 })); this.tip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.3, 12), new THREE.MeshStandardNodeMaterial({ color: 0xd8b021, roughness: 0.5 }));
    this.rod.castShadow = this.tip.castShadow = true; this.pole.add(this.rod, this.tip); gripR.add(this.pole);
  }
  /** (her hand is half a metre before her: the rest of the length is pole, and some of it sticks out behind) */
  takes(fight: Pick<WuFight, 'foe' | 'pole'>): this { this.fight = fight; this.long = WU.pole; this.body.takes(fight.foe); return this; }
  draw(dt: number, him: { x: number; y: number; z: number }): void { if (!this.fight) return; this.long += (this.fight.pole - this.long) * Math.min(1, dt * 9); this.rod.position.y = -0.6; this.rod.scale.y = this.long + 0.1; this.tip.position.y = this.long - 0.6; this.body.draw(dt, him, ''); }
}
/** the red rubber handle on its post: up while the row is live, down when he has turned it */
class Handle {
  readonly group = new THREE.Group(); private readonly arm = new THREE.Group(); private down = 0;
  constructor(private readonly foe: Foe, private readonly fight: WuFight) {
    const iron = new THREE.MeshStandardNodeMaterial({ color: 0x3c4146, roughness: 0.5, metalness: 0.5 }), red = new THREE.MeshStandardNodeMaterial({ color: 0xb3150d, roughness: 0.6, emissive: 0x5a0602, emissiveIntensity: 0.8 });
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.15, 0.16), iron), grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.34, 4, 12), red), rod = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.4, 0.04), iron); post.position.y = 0.57; rod.position.y = 0.2; grip.position.y = 0.45; this.arm.position.set(0, 1.1, 0.1); this.arm.add(rod, grip); this.group.add(post, this.arm); for (const m of [post, grip, rod]) m.castShadow = true;
  }
  draw(dt: number): void { const { x, y, z } = this.foe.pos; this.group.position.set(x, y, z); this.group.rotation.y = this.fight.door.out; this.down += ((this.fight.stage > 1 ? 1 : 0) - this.down) * Math.min(1, dt * 14); this.arm.rotation.z = -0.5 + 2.3 * this.down; }
}
const fights = new WeakMap<Game, WuFight>();
/** Her body for the fight, one for every try. It is made while he is still on his way to her, and drawn deep under the floor till her finished head
 *  has been in a picture: a head that is first drawn when the fight begins comes a second late, and she stands there without one */
export const fighterOf = once((/** the city's: she fights in its metres */ game: Game) => {
  const wu = new WuBody(), { body } = wu.body; let left = Infinity, taken = false; const seen = (): void => wu.group.traverse((o) => { o.frustumCulled = false; }); seen(); game.scene.add(wu.group); void wuHead(body).then(() => { /* (the files may come when she is fighting already: then she stays where she is) */ if (taken) return; left = 40; seen(); });
  const waits: Extra = {
    draw(dt) { if (taken || left <= 0) return; if (Number.isFinite(left)) left--; body.update(dt, { pos: { x: 0, y: -40, z: game.hero.pos.z - 4 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: false }); for (const o of body.group.children) o.visible = true; if (left <= 0) game.scene.remove(wu.group); },
    stop() { left = 0; game.scene.remove(wu.group); },
  };
  game.extras.add(waits); return { wu, /** she is wanted now */ takes(fight: WuFight): WuBody { taken = true; return wu.takes(fight); } };
});

/** m: so far before the live row he stands right for the handle, and for her */
export const STANDS = 1;
export const wu = (city: Game): Beat => ({ game, fresh, tries }) => {
  if (fresh) { rowsOf(game).dark = false; game.put('row'); fights.get(game)?.stop(); }
  const cast = Cast.in(game), stood = cast.has('wu'), from = !fresh && stood ? { ...stood.pos } : undefined; (stood ?? cast.put('wu', WU_ROLE, { x: 0, z: -20, facing: 0 })).hide(true); cast.away('yun');
  const fight = new WuFight(game.fight, { tries, level: game.fight.fighter.level, cue: (c) => game.cue(c), from, door: SWITCH, nav: ways(game.fight, -14, HALL.last - 6, 2.5) }); fights.set(game, fight);
  game.wears(fight.foe, fighterOf(city).takes(fight)); game.wears(fight.handle, new Handle(fight.handle, fight)); rowsOf(game).wears(fight.hazards); let won = 0;
  fight.on((e) => { if (e === 'handle') city.sound('lever', fight.handle.pos); if (e === 'inch') city.sound('hit_metal', fight.foe.pos); if (e === 'back') game.sound('enemy_swing', game.hero.pos); if (e === 'dark') { rowsOf(game).dark = true; game.sound('blackout_down'); } });
  const playing: Playing & { readonly to: { x: number; y: number; z: number } | null } = {
    // (upright on a phone what is said stands over his head, right where she is: the lens looks a little higher, and she stands under it)
    get shot() { return game.camera.aspect < 1 ? { tilt: 0.14 } : undefined; },
    // (what to do, said once where he stands right for it)
    get prompt() {
      const far = game.hero.pos.z - fight.frontZ, still = fight.state === 'on' && !fight.moving && far > HALL.hz - 0.2 && far < WU.line - 0.5; if (fight.stage === 1) return still ? { press: 'attack' as const, text: 'Stand still, and strike' } : null;
      return still && fight.taken < 2 && fight.open ? { press: 'attack' as const, text: 'Stand still, and strike' } : null;
    },
    // (Till the handle is down she is not to be got at. The mark lies where he has to stand for it, a metre before the row: the handle itself is beyond it, and whoever went by a mark
    //  there walked into the live row, and lost three tries of three)
    get to() { return fight.stage === 1 && !fight.moving ? { x: HALL.handle.x, y: 0, z: fight.frontZ + HALL.hz + STANDS } : null; },
    get offer() { return fight.stage === 1 ? { press: 'attack' as const, text: 'Up to the yellow line. Stand still, and strike' } : null; },
    tick(dt) { if (fight.state === 'on') fight.tick(); else { won += dt; fight.hazards.tick(dt, []); } return fight.state === 'lost' ? 'lost' : won > 0.45 ? 'done' : 'on'; },
    // (she stays for what comes now)
    stop() { fight.stop(fight.state === 'won'); },
  };
  return playing;
};

/** s: the pole is off down the hall, she is after it; the last row sings; and how long one may press */
export const COLLAR = { steps: 0.7, sings: 0.9, latest: 2.5, holds: 1.9, /** his arm's length from her (m) */ arm: 0.66, /** where he takes hold of her: so far before the last row's middle (m) */ at: 1.15 } as const;
/** She steps after her pole without thinking, straight at a row that is starting to sing. He reaches over and has her; if nobody presses, he does it by himself */
export const collar: Beat = ({ game, fresh }) => {
  if (fresh) game.put('end'); else rowsOf(game).dark = true;
  const cast = Cast.in(game), old = fights.get(game); let row: Row; if (old && !fresh) row = old.last; else { const f = new WuFight(game.fight, { door: SWITCH }); f.stop(); rowsOf(game).wears(f.hazards); row = f.last; fights.set(game, f); }
  const now = fights.get(game)!, was = SWITCH.from(now.foe.pos), z0 = fresh ? HALL.rows[4] - 1.6 : was.z, x0 = fresh ? 0 : was.x; if (!now.foe.gone) game.fight.remove(now.foe);
  const { hero } = game, stops = HALL.last + COLLAR.at, she = cast.put('wu', WU_ROLE, { x: x0, y: 0, z: z0, facing: 0 }); she.looks = null; void wuHead(she.body); she.hide(false);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 2.2, 12), new THREE.MeshStandardNodeMaterial({ color: 0xb5541c, roughness: 0.55 })); pole.castShadow = true; game.scene.add(pole);
  rowsOf(game).glow = 14; let t = 0, caught = -1, sang = false; const from = { x: hero.pos.x, z: hero.pos.z }, hands = { x: 0.1, z: stops + COLLAR.arm };
  const playing: Playing = {
    hands: 'none', get asks() { return t > COLLAR.steps && caught < 0 ? { press: 'attack' as const, done: 0, lasts: Math.max(0, 1 - (t - COLLAR.steps) / (COLLAR.latest - COLLAR.steps)) } : null; },
    tick(dt) {
      t += dt; game.fight.shield = true; now.hazards.tick(dt, []); if (!sang && t > COLLAR.sings) { sang = true; row.wake(1.4); }
      if (t > COLLAR.steps * 0.5 && !she.walking && she.pos.z > stops + 0.05 && caught < 0) she.goes(0.1, stops, PI, (she.pos.z - stops) / (COLLAR.latest - 0.1 - COLLAR.steps * 0.5));
      if (caught < 0 && t > COLLAR.steps && (game.hand.consume('attack', 0.2) || t > COLLAR.latest)) { caught = 0; from.x = hero.pos.x; from.z = hero.pos.z; she.put(she.pos.x, she.pos.z, PI); hands.x = she.pos.x; hands.z = she.pos.z + COLLAR.arm; game.sound('dodge', hero.pos); }
      if (caught >= 0) { caught += dt; const k = Math.min(1, caught / 0.22), e = k * k * (3 - 2 * k); hero.carry({ x: from.x + (hands.x - from.x) * e, y: hero.pos.y, z: from.z + (hands.z - from.z) * e }, 0); hero.facing = PI; if (k >= 1) she.pos.z = hands.z - COLLAR.arm + 0.06 * Math.min(1, (caught - 0.22) / 0.25); }
      return caught > COLLAR.holds ? 'done' : 'on';
    },
    draw() { const u = Math.min(1, t / 0.75), y = u < 1 ? 1.2 + 2.6 * u * (1 - u) * 2 - 1.17 * u : 0.03; pole.position.set(x0 + 0.5 * u, y, z0 - (z0 - HALL.last + 0.2) * u); pole.rotation.set(PI / 2 * (0.2 + 0.8 * u) + (u < 1 ? 7 * (1 - u) : 0), 0, 0.6 * u); },
    // (from the side, so that the yellow line stands between them)
    lens: () => (caught >= 0 ? shot({ x: 2.5, y: 1.35, z: hands.z - 0.35 }, { x: 0.1, y: 1.2, z: hands.z - 0.55 }, 38) : t < 0.45 ? shot({ x: hero.pos.x + 0.8, y: 1.75, z: hero.pos.z + 1.7 }, { x: x0, y: 1.2, z: z0 - 1 }, 48) : shot({ x: 1.7, y: 1.5, z: stops + 3.4 }, { x: 0, y: 0.9, z: HALL.last }, 44)),
    body: () => (caught < 0 ? null : { pos: { x: hero.pos.x, y: hero.pos.y - M.bodySkin, z: hero.pos.z }, facing: PI, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: false, /* (his bare left hand, shut on her collar: with the Inch's lunge it looked as if he ran her through) */ action: { name: 'hookPull', t: Math.min(0.12, caught * 0.5) }, aim: { x: 0, y: -0.06, z: -1 }, blow: null, clip: null }),
    stop() { game.scene.remove(pole); rowsOf(game).stop(); now.stop(); fights.delete(game); },
  };
  return fresh ? drawnFirst(game, playing, she) : playing;
};
