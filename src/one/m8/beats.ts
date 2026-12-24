// The beats of mission 8, The Burying (missions/m06-m10.md, M8), in their order, and the fight with Brother Shek in the temple's yard. Where they lie in the city is where.ts; how he
// comes to them, and goes on, is ../stories/city/the-burying.ts. The burying and the show are bury.ts and show.ts.
import * as THREE from 'three/webgpu';
import { float, mx_noise_float, positionWorld, smoothstep, uv, vec3 } from 'three/tsl';
import type { Beat, Extra, Game, Playing } from '../../../pages/one/types';
import type { HeroBody } from '../../yard/bodies';
import type { Vec } from '../../core/hook';
import type { Foe } from '../../foes/foe';
import { SHEK as BODY } from '../../foes/bosses/shek-body';
import { LessBody } from '../../kit/less-body';
import { FoeBody } from '../../yard/bodies';
import type { Nav } from '../../foes/nav';
import { once } from '../m2/talks';
import type { Doorway } from '../m3/where';
import type { Glow } from './closed';
import { ShekFight, type ShekEvent } from './shek';
import { Ends, Enters, hisHead, keeper } from './staged';
import { StrapView } from './strap';
import { FALLS, FIRE, SMOKE, WATER, YARD, zOf } from './yard';

const LEVEL = 8;
/** What the air of the yard does: a little ash always, and in the last part all of it, with the coil that came down burning on the stones */
class Air implements Extra {
  /** 0 as ever, 1 white */ thick = 0; to = 0; private t = 0; private falls = -1; private readonly n = 420; private readonly flakes: THREE.InstancedMesh; private readonly at: Float32Array; private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly e = new THREE.Euler(); private readonly p = new THREE.Vector3(); private readonly s = new THREE.Vector3();
  private readonly coil: THREE.Object3D; private readonly home: THREE.Vector3; private readonly fire: Glow;
  constructor(private readonly game: Game) {
    const flake = new THREE.MeshStandardNodeMaterial({ color: 0xb9b4ac, roughness: 1, side: THREE.DoubleSide }); this.flakes = new THREE.InstancedMesh(new THREE.CircleGeometry(0.016, 5), flake, this.n); this.flakes.frustumCulled = false; this.at = new Float32Array(this.n * 4);
    for (let i = 0; i < this.n; i++) { this.at[i * 4] = (Math.random() - 0.5) * 2 * YARD.hx; this.at[i * 4 + 1] = Math.random() * 5; this.at[i * 4 + 2] = (Math.random() - 0.5) * 2 * YARD.hz; this.at[i * 4 + 3] = Math.random() * 6.28; }
    this.coil = game.scene.getObjectByName(FALLS)!; this.home = this.coil.position.clone(); this.fire = game.scene.getObjectByName(FIRE) as Glow; game.scene.add(this.flakes); game.extras.add(this);
  }
  comes(): void { this.to = 1; this.falls = 0; }
  clears(): void { this.to = this.thick = 0; this.falls = -1; this.coil.position.copy(this.home); this.coil.rotation.set(0, 0, 0); this.coil.scale.setScalar(1.9); this.fire.intensity = 0; }
  draw(dt: number): void {
    const { at, m, q, e, p, s } = this; this.t += dt; this.thick += (this.to - this.thick) * Math.min(1, dt * 0.9); SMOKE.light.value = this.thick; if (SMOKE.mesh) SMOKE.mesh.visible = this.thick > 0.004 || this.t < 0.6; SMOKE.time.value += dt; SMOKE.high.value += dt;
    // (it comes down flat, bounces once, and lies there burning)
    if (this.falls >= 0) { this.falls += dt; const f = this.falls, y = Math.max(0.05, this.home.y - 5.5 * f * f); this.coil.position.y = y; const lies = y <= 0.05; if (lies) this.coil.scale.set(1.9, Math.max(0.12, this.coil.scale.y - dt * 9), 1.9); this.fire.position.set(this.home.x, 0.6, this.home.z); this.fire.intensity = lies ? 10 + 3 * Math.sin(this.t * 23) * Math.sin(this.t * 7.1) : 0; }
    const shown = Math.round(this.n * (0.3 + 0.7 * this.thick)); this.flakes.count = shown;
    for (let i = 0; i < shown; i++) { const j = i * 4, a = at[j + 3]; at[j + 1] -= dt * (0.32 + 0.1 * Math.sin(a * 5)); if (at[j + 1] < 0.02) at[j + 1] = 5; const w = this.t * 0.7 + a; q.setFromEuler(e.set(w * 1.3, w, a)); p.set(at[j] + 0.25 * Math.sin(w), at[j + 1], at[j + 2] + 0.25 * Math.cos(w * 0.8)); this.flakes.setMatrixAt(i, m.compose(p, q, s.setScalar((0.6 + 0.5 * Math.sin(a * 3) ** 2) * Math.min(1, p.distanceTo(this.game.camera.position) / 2.5)))); }
    this.flakes.instanceMatrix.needsUpdate = true;
  }
  stop(): void { this.game.scene.remove(this.flakes); this.fire.intensity = 0; }
}
const airOf = once((game: Game) => new Air(game));

/** water that has found its own way over the stones: it winds, it is thin at its edges and at its end. (By the place in the yard, so that it stays where it is while it runs on) */
function rivulet(): THREE.MeshStandardNodeMaterial {
  const mat = new THREE.MeshStandardNodeMaterial({ color: 0x0c1312, roughness: 0.03, transparent: true, depthWrite: false }), z: any = zOf(positionWorld as never), x: any = uv().x.sub(0.5).mul(2.4), far: any = float(1).sub(uv().y);
  const winds = mx_noise_float(vec3(z.mul(0.42), 3, 1) as any).mul(0.55), half = mx_noise_float(vec3(z.mul(1.3), 9, 4) as any).mul(0.26).add(0.44).sub(far.mul(0.16)), frays = mx_noise_float(vec3(x.mul(5), z.mul(5), 2) as any).mul(0.09);
  (mat as any).opacityNode = smoothstep(0, 0.2, half.add(frays).sub(x.sub(winds).abs()) as any).mul(smoothstep(0, 0.12, float(1).sub(far) as any)).mul(0.6); return mat;
}
/** the pipe over the trough's end, and the jet out of it: into the trough, and once it is cut, down the yard */
class Pipe implements Extra {
  readonly group = new THREE.Group(); private readonly jet: THREE.Mesh; private readonly top: THREE.Mesh; private readonly run: THREE.Mesh; private cut = 0;
  constructor(private readonly fight: ShekFight, private readonly game: Game, private readonly door: Doorway) {
    const lead = new THREE.MeshStandardNodeMaterial({ color: 0x5d6a66, roughness: 0.45, metalness: 0.7 }), wet = new THREE.MeshStandardNodeMaterial({ color: 0xbfd4d6, roughness: 0.05, transparent: true, opacity: 0.55 }), tube = (r: number, h: number): THREE.CylinderGeometry => new THREE.CylinderGeometry(r, r, h, 12);
    const low = new THREE.Mesh(tube(0.05, 0.62), lead); low.position.y = 0.31; this.top = new THREE.Mesh(tube(0.05, 0.62), lead); this.top.position.y = 0.93; const out = new THREE.Mesh(tube(0.04, 0.62).rotateZ(Math.PI / 2), lead); out.position.set(-0.28, 0.31, 0); this.top.add(out);
    this.jet = new THREE.Mesh(tube(0.022, 1), wet); this.run = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 13).rotateX(-Math.PI / 2).translate(0, 0, 6.5), rivulet()); this.run.position.set(-0.2, 0.008, 0.4); this.run.scale.set(1, 1, 0.001); this.run.visible = false;
    this.group.add(low, this.top, this.jet, this.run); for (const o of [low, this.top, out]) o.castShadow = true;
  }
  stop(): void { /* the beat takes it away */ }
  draw(dt: number): void {
    const { pipe, stage } = this.fight, water = this.game.scene.getObjectByName(WATER); const at = this.door.from(pipe.pos); this.group.position.set(at.x, 0, at.z); if (stage > 1) this.cut += dt;
    const k = Math.min(1, this.cut / 0.35), f = Math.min(1, this.cut / 5); this.top.rotation.z = -1.9 * k * k; this.top.position.set(0.3 * k, 0.93 - 0.75 * k * k, 0);
    if (this.cut <= 0) { this.jet.position.set(-0.57, 0.92, 0); this.jet.scale.set(1, 0.62, 1); } else { this.jet.position.set(0, 0.8 - 0.1 * f, 0); this.jet.scale.set(2.2 - f, 0.55 * (1 - 0.6 * f), 2.2 - f); }
    this.run.visible = this.cut > 0; this.run.scale.z = 0.05 + 0.95 * Math.min(1, this.cut / 2.4); if (water) water.position.y = 0.5 - 0.36 * f;
  }
}
/** him, with his strap, and all that is heard of it */
class ShekBody {
  readonly body: FoeBody; readonly group = new THREE.Group(); readonly strap: StrapView; /** he has it in his hands: not while he sweeps, and not when it is folded */ holds = true; /** he sits already, and somebody else is drawn for him */ away = false;
  constructor(private readonly fight: ShekFight, game: Game, /** how high the stones lie */ private readonly floor: number) { this.body = new FoeBody(fight.foe, 'npc', { ...BODY, holds: true }); this.strap = new StrapView(this.body.body, game.him); this.group.add(this.body.body.group, this.strap.group); void hisHead(this.body.body); }
  draw(dt: number, him: Vec): void { this.body.draw(dt, him, ''); this.body.body.group.visible = !this.away; this.strap.group.visible = this.holds; if (this.holds) this.strap.draw(dt, this.fight, this.floor); }
  end(): void { this.strap.end(); }
}
const HEARD: Partial<Record<ShekEvent['type'], readonly [string, 'his' | 'mine' | 'pipe']>> = { wrist: ['rustle', 'his'], throw: ['snap', 'his'], wound: ['grapple_hit', 'mine'], wrapped: ['block', 'mine'], torn: ['grapple_zip', 'mine'], loose: ['rustle', 'mine'], slides: ['slap', 'his'], soak: ['step_wet', 'his'], bucket: ['step_wet', 'his'], pipe: ['hit_metal', 'pipe'], cord: ['block_fall', 'his'] };

/** `city`: the page's game, for the fight and the bodies in it are the city's; the yard itself is told in its own metres, and `door` leads from one to the other */
export const shek = (city: Game, door: Doorway, nav: () => Nav | null = () => null): Beat => ({ game, fresh, tries }) => {
  const to = (p: Vec): Vec => door.to(p.x, p.y, p.z), his = (): Vec => door.from(fight.foe.pos);
  if (fresh || !tries) { game.put('start'); game.light.reset(); } keeper(game).away();
  /* (the guards and the roofs lie before him: with what they have left him of his health nobody begins this. Whoever has lost to him gets up whole) */ { const { fighter } = city.fight; if (fighter.alive) fighter.hp = Math.max(fighter.hp, Math.round(fighter.maxHp * .8)); }
  const air = airOf(game); air.clears(); let over = 0; const { him, scene } = game;
  const fight = new ShekFight(city.fight, { at: to(YARD.at), trough: to(YARD.trough), pipe: to(YARD.pipe), spots: YARD.spots.map(to), nav: nav(), tries, level: LEVEL, on: (e) => {
    const s = HEARD[e.type]; if (s) city.sound(s[0], s[1] === 'his' ? fight.foe.pos : s[1] === 'mine' ? city.hero.pos : fight.pipe.pos); if (e.type === 'cord') air.comes();
  } });
  const body = new ShekBody(fight, city, door.at.y); city.wears(fight.foe as Foe, body);
  // (the pipe is drawn by itself: whom one can hit goes when it is cut, and it lies there bent)
  const lead = new Pipe(fight, game, door); city.wears(fight.pipe as Foe, { group: new THREE.Group(), draw() { /* nobody */ } }); scene.add(lead.group); game.extras.add(lead);
  // (his bare hands, and the sword where it lies: on top of his body for this fight, and off again after it)
  const update = Object.hasOwn(him, 'update') ? him.update : null, before = new Set(city.scene.children); new LessBody({ body: him, edge: () => null } as unknown as HeroBody, fight.less, city.scene); const more = city.scene.children.filter((o) => !before.has(o));
  // (his entrance once; whoever has lost to him has seen it)
  let comes = tries ? null : new Enters(game, fight, body.body.body.sockets.gripR, door), ends: Ends | null = null; const first = comes; if (comes) body.holds = false;
  const todo = (): { text: string; at: Vec } | null => (fight.dries ? { text: 'Cut the pipe', at: YARD.pipe } : fight.less.lies ? { text: 'Fetch the sword', at: door.from(fight.less.lies) } : null);
  const playing: Playing & { readonly to: Vec | null } = {
    // (upright his frame lies where the raised strap goes, and the strap is what one reads: both of them stand lower in the picture)
    get shot() { return game.camera.aspect < 1 ? { tilt: 0.1, rise: 0.5 } : {}; },
    duel: true, get hands() { return comes || ends ? 'none' as const : 'all' as const; }, skip() { if (comes) { comes.over(); Object.assign(fight.foe.pos, to(YARD.at)); fight.foe.facing = 0; comes = null; body.holds = true; } else if (ends) ends.t = 9; }, lens: () => comes?.lens() ?? ends?.lens() ?? null,
    get prompt() { return fight.offer; },
    /* (what he has to do besides cutting at him: the city's hud reads it here) */ get count() { return todo()?.text ?? null; }, get to() { return todo()?.at ?? his(); },
    tick(dt) {
      if (comes) { const there = comes.tick(dt); body.holds = comes.strap; if (there) { comes.over(); comes = null; } return 'on'; }
      if (fight.state === 'on') { fight.tick(); return 'on'; } if (fight.state === 'lost') return 'lost';
      if ((over += dt) < 0.35) return 'on'; ends ??= new Ends(game, fight, door); const there = ends.tick(dt); body.holds = !ends.folds; body.away = ends.folds; return there ? 'done' : 'on';
    },
    stop() { first?.stop(); fight.stop(); game.extras.delete(lead); scene.remove(lead.group); body.end(); if (update) him.update = update; else delete (him as { update?: unknown }).update; for (const o of more) city.scene.remove(o); if (him.sword) him.sword.visible = true; },
  };
  return Object.assign(playing, { shek: fight, /* (under this name the city passes it on) */ fight });
};

/** `place`: the frame it is told in (the-burying.ts); `in`: which of its three stretches, for he goes from one to the next on his own feet */
export type Stretch = 'burial' | 'noon' | 'street';
export const M8 = [
  { id: 'carry', place: 'ledge', in: 'burial', step: 'carry' }, { id: 'flowers', place: 'wall', in: 'burial', step: 'flowers' }, { id: 'sit', place: 'noon', in: 'noon', step: 'sit' }, { id: 'hats', place: 'street', in: 'street', step: 'hats' }, { id: 'roofs', place: 'tops', in: 'street' },
  { id: 'temple', place: 'yard', in: 'street', step: 'temple' }, { id: 'shek', place: 'yard', in: 'street', step: 'shek' }, { id: 'lamp', place: 'yard', in: 'street', step: 'lamp' },
] as const;
export type M8Beat = (typeof M8)[number]['id']; export type Where = (typeof M8)[number]['place'];
