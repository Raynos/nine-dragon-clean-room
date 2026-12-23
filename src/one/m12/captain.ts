// Mission 12 in the nave: six helmets and a sword come in by the back door, and Captain Yip stands on the walkway. What she says, her fight as it is seen and
// heard (its rules: yip.ts), and the way out of it: through the double doors, both of them.
import * as THREE from 'three/webgpu';
import type { Beat, Extra, Game, Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { angDiff } from '../../core/rng';
import { YIP_BODY as WHO, yipThings } from '../../foes/bosses/yip-body';
import type { Foe } from '../../foes/foe';
import { FoeBody } from '../../yard/bodies';
import { says } from '../cabin';
import { flat, once, shot } from '../m2/talks';
import { ROLES } from '../m3/folk';
import { headed, Standing } from '../standing';
import { clearWay } from '../../town/clearing';
import { RUNS } from './nave';
import { WALK } from './walkway';
import { YipFight, type YipEvent } from './yip';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), LEVEL = 12;

/** Lamps that say when an arm is on its way: one over each slot in the walkway, on both sides. They blink for the second before it, and burn while it is there */
class Warns implements Extra {
  private readonly bulbs: { mesh: THREE.Mesh; light: THREE.PointLight; mat: THREE.MeshStandardNodeMaterial }[] = []; private t = 0; fight: YipFight | null = null;
  constructor(private readonly game: Game) {
    const ball = new THREE.SphereGeometry(0.055, 14, 10);
    for (const g of WALK.gaps) { const mat = new THREE.MeshStandardNodeMaterial({ color: 0x2a1008, emissive: 0xff5a1e, emissiveIntensity: 0.1, roughness: 0.4 }), light = new THREE.PointLight(0xff6a2a, 0, 6, 1.6); light.castShadow = false; light.position.set(0, 1.2, g.at.z); for (const x of [-1, 1]) { const mesh = new THREE.Mesh(ball, mat); mesh.position.set(x * (WALK.hx - 0.05), 1.16, g.at.z + 0.72); game.scene.add(mesh); this.bulbs.push({ mesh, light, mat }); } game.scene.add(light); }
    game.extras.add(this);
  }
  draw(dt: number): void { this.t += dt; this.bulbs.forEach((b, i) => { const s = this.fight?.wheels[i >> 1].state ?? 'off', k = s === 'on' ? 1 : s === 'warn' && Math.sin(this.t * 24) > -0.2 ? 0.8 : 0.02; b.mat.emissiveIntensity = 6 * k; b.light.intensity = 7 * k; }); }
  stop(): void { for (const b of this.bulbs) { b.mesh.removeFromParent(); b.light.removeFromParent(); } }
}
/** she herself while nobody fights, the child, the ball and the lamps: made as the nave opens, so that no picture waits for them */
export const people = once((game: Game) => {
  const yip = new Standing(game.scene, WHO, { x: WALK.at.x, z: WALK.at.z, facing: 0 }, { parts: { fittings: WHO.fittings } as never }), kit = new Standing(game.scene, ROLES.boy, { x: 0.9, z: WALK.near + 0.4, facing: Math.PI });
  yipThings(yip.body); if (typeof document !== 'undefined') void headed(yip.body, 'yip'); yip.st.stance = 'yip_points' as never; for (const s of [yip, kit]) { game.extras.add(s); game.light.edge?.on(s.body.group); }
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), new THREE.MeshStandardNodeMaterial({ color: 0xb8402a, roughness: 0.55 })); ball.castShadow = true; ball.visible = false; ball.name = 'a ball'; game.scene.add(ball);
  return { yip, kit, ball, warns: new Warns(game) };
});

/** whoever has the word is in the picture, past the other's shoulder */
function between(game: Game, id: string, them: Standing, who: string): Playing {
  const talk = game.talk(`m12/${id}`), quest = `m12/${id}`; let last = who; them.looks = () => game.hero.pos; them.speaks = () => says(quest, game.line) === who;
  return {
    hands: 'none', ...(talk.skip ? { skip: () => talk.skip!() } : {}), draw: (dt, k) => talk.draw?.(dt, k), stop() { them.speaks = null; talk.stop(); },
    tick(dt) { const { hero } = game, off = angDiff(hero.facing, Math.atan2(them.pos.x - hero.pos.x, them.pos.z - hero.pos.z)); hero.facing += Math.sign(off) * Math.min(Math.abs(off), 5 * dt); last = says(quest, game.line) ?? last; return talk.tick(dt); },
    lens(): Lens { const his = last === 'tao', p = game.hero.pos, a = his ? p : them.pos, b = his ? them.pos : p, d = Math.max(0.8, flat(a, b)), x = (b.x - a.x) / d, z = (b.z - a.z) / d, far = Math.min(2, d * 0.7); return shot({ x: a.x + x * far + z * 0.55, y: a.y + 1.6, z: a.z + z * far - x * 0.55 }, { x: a.x, y: a.y + 1.42, z: a.z }, 42); },
  };
}
/** Two short, one long, and one stroke of a bell. On this side of the wall there is nothing to see yet */
export const knock: Beat = ({ game }) => {
  const at = [0.5, 0.85, 1.35], door = V(0, 1.2, WALK.near + 1); let t = 0, n = 0, rung = false, end: (() => void) | null = null; people(game).yip.hide(false);
  return { hands: 'none', get black() { return t < 5.2 ? (true as const) : undefined; }, skip() { t = 9; }, stop() { end?.(); },
    tick(dt) { t += dt; while (n < 3 && t > at[n]) { game.sound('step_wood', door); if (++n === 3) end = game.says('m12/wall.knock'); } if (!rung && t > 4) { rung = true; game.sound('bell', door); } return t > 7 ? 'done' : 'on'; },
    lens() { const k = Math.min(1, Math.max(0, (t - 5.2) / 1.8)); return shot(V(1.2, 2.3 - 0.3 * k, WALK.near - 0.6), V(-0.8, 3.4 - 1.6 * k, -4), 58); } };
};
/** "Six helmets and a sword" */
export const helmets: Beat = ({ game, fresh }) => { if (fresh) game.put('helmets'); game.light.reset(); const { yip, kit } = people(game); yip.hide(false); yip.put(WALK.at.x, WALK.at.z, 0); kit.hide(false); kit.put(0.9, WALK.near - 2.4, Math.PI); game.put('helmets'); return between(game, 'helmets', yip, 'yip'); };

/** her, with the pike in her hand */
class Body {
  readonly body: FoeBody; readonly group = new THREE.Group(); /** the child's cut on her arm, from then on */ readonly cut: THREE.Object3D;
  constructor(foe: Foe, game: Game) { this.body = new FoeBody(foe, 'npc', { ...WHO, holds: true }); this.cut = yipThings(this.body.body).cut; this.group.add(this.body.body.group); if (typeof document !== 'undefined') void headed(this.body.body, 'yip'); game.light.edge?.on(this.body.body.group); }
  draw(dt: number, him: Vec): void { this.body.draw(dt, him, ''); }
}
const HEARD: Partial<Record<YipEvent['type'], readonly [string, 'hers' | 'his' | 'doors']>> = { gives: ['dodge', 'hers'], rides: ['dodge', 'his'], falls: ['hit_metal', 'his'], stopped: ['parry', 'his'], turned: ['guandao_swing', 'hers'], ball: ['land_heavy', 'doors'], kick: ['land_heavy', 'hers'] };
/** the child behind him: in by the back door, down low at the rail behind his back, and off again */
class Child { private t = 0; private back = false;
  constructor(private readonly kit: Standing, private readonly game: Game) { const h = game.hero.pos; kit.hide(false); kit.put(0.9, Math.min(WALK.near - 0.5, h.z + 6), Math.PI); this.runs(); }
  private runs(): void { const h = this.game.hero.pos; this.kit.goes(Math.sign(-h.x || 1) * 1.5, Math.min(WALK.near - 0.8, h.z + 1.7), Math.PI, 4.6); }
  tick(dt: number): boolean { this.t += dt; if (this.t > 3.4 && !this.back) { this.back = true; this.kit.goes(0.4, WALK.near + 0.4, Math.PI, 4.2); } if (this.back && !this.kit.walking) { this.kit.hide(true); return true; } return false; }
}
export const yip: Beat = ({ game, fresh, tries }) => {
  if (fresh || tries) game.put('helmets'); game.light.reset(); const { yip: still, kit, ball, warns } = people(game); still.hide(true); kit.hide(true); ball.visible = false; RUNS.open = 0;
  let /** s since she dragged it wide */ cuts = -1, child: Child | null = null, over = 0, rolls = -1, kicked = -1, word: (() => void) | null = null, said = false;
  const say = (line: string): void => { word?.(); word = game.says(`m12/walkway.${line}`); };
  const fight = new YipFight(game.fight, { at: WALK.at, doors: WALK.doors, gaps: WALK.gaps, tries, level: LEVEL, on: (e) => {
    const s = HEARD[e.type]; if (s) game.sound(s[0], s[1] === 'hers' ? fight.foe.pos : s[1] === 'his' ? game.hero.pos : V(0, 0, WALK.far));
    if (e.type === 'rides' && !said) { said = true; say('push'); } if (e.type === 'child') { child = new Child(kit, game); cuts = 0; } if (e.type === 'stage' && e.n === 3) say('away'); if (e.type === 'ball') { rolls = 0; kicked = -1; } if (e.type === 'kick') kicked = rolls;
    if (e.type === 'won') { game.sound('wall_crack', V(0, 1.5, WALK.far)); game.sound('land_heavy', V(0, 0, WALK.far)); }
  } });
  const body = new Body(fight.foe, game); game.wears(fight.foe, body); RUNS.turns = fight.wheels; warns.fight = fight;
  const playing: Playing & { readonly fight: YipFight } = {
    fight, duel: true, get hands() { return fight.state === 'won' ? 'none' as const : 'all' as const; }, get prompt() { return fight.offer; }, get shot() { return game.camera.aspect < 1 ? { tilt: 0.06, rise: 0.3 } : {}; },
    get black() { return over > 0.75 ? (true as const) : undefined; },
    tick(dt) {
      fight.tick(); if (child?.tick(dt)) child = null; if (cuts >= 0 && (cuts += dt) > 1.1) body.cut.visible = true;
      if (rolls >= 0) { rolls += dt; const f = fight.foe.pos, from = WALK.far - 0.2, to = f.z - 0.6; ball.visible = rolls < 4; const k = kicked < 0 ? Math.min(1, rolls / 1.15) : Math.max(0, 1 - (rolls - kicked) / 0.5); ball.position.set(f.x * k, 0.13, from + (to - from) * k); ball.rotation.x = (ball.position.z - from) / 0.13; if (kicked >= 0 && k <= 0) { ball.visible = false; rolls = -1; } }
      if (fight.state === 'on') return 'on'; if (fight.state === 'lost') return 'lost';
      over += dt; RUNS.open = Math.min(1, over / 0.3); fight.foe.pos.z = Math.max(WALK.far - 1.6, fight.foe.pos.z - dt * 9); return over > 1.3 ? 'done' : 'on';
    },
    // (an arm of a wheel that comes between the lens and her gives way there)
    draw() { const c = game.camera.position, f = fight.foe.pos; clearWay(c, { x: f.x, y: f.y + 1.1, z: f.z }); },
    lens: () => (over ? shot(V(1.9, 1.5, WALK.far + 5.4), V(0, 1.1, WALK.far), 50) : null),
    stop() { word?.(); clearWay({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }); fight.stop(); warns.fight = null; RUNS.turns = null; ball.visible = false; kit.hide(true); },
  };
  return playing;
};
