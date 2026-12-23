// Mission 8 around Brother Shek's fight: he sweeps the yard and is spoken to, he comes on with his strap, he sits on the trough's edge when it is over, and
// gives him the lamp. And, till they are built, what stands there in place of the burying and the street.
import * as THREE from 'three/webgpu';
import type { Beat, Game, Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { angDiff } from '../../core/rng';
import { SHEK as BODY } from '../../foes/bosses/shek-body';
import { says } from '../cabin';
import { flat, once, shot } from '../m2/talks';
import { headed, Standing } from '../standing';
import type { Hero } from '../../hero/hero';
import type { ShekFight } from './shek';
import { DOOR, FIRE, YARD } from './yard';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
/** where he sweeps, where the broom leans afterwards, and where he sits in the end */
export const STANDS = { sweeps: V(-1.5, 0, -5.2), broom: V(-1.95, 0, -6.9), sits: V(-0.35, 0, -7.0) } as const;

/** a broom of split bamboo; its middle line is the blade's, so it hangs in his hand as a sword would */
export function broom(): THREE.Group {
  const g = new THREE.Group(), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 1.3, 8), new THREE.MeshStandardNodeMaterial({ color: 0x9a7b45, roughness: 0.7 })), n = 46, twigs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0035, 0.0055, 0.46, 4).translate(0, 0.23, 0), new THREE.MeshStandardNodeMaterial({ color: 0x6b5026, roughness: 0.95 }), n), bound = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.07, 10), new THREE.MeshStandardNodeMaterial({ color: 0x3a2b18, roughness: 0.9 }));
  pole.position.y = 0.2; bound.position.y = 0.72; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < n; i++) { const a = i * 2.39996, r = Math.sqrt(i / n); twigs.setMatrixAt(i, m.compose(new THREE.Vector3(Math.cos(a) * r * 0.02, 0.68, Math.sin(a) * r * 0.02), q.setFromEuler(e.set(Math.sin(a) * r * 0.3, 0, -Math.cos(a) * r * 0.3)), new THREE.Vector3(1, 0.85 + 0.15 * Math.sin(i * 7), 1))); }
  g.add(pole, bound, twigs); for (const o of [pole, twigs]) { o.castShadow = true; o.frustumCulled = false; } g.name = 'the broom'; return g;
}
/** against the end of the trough, its twigs on the stones */
export function leans(b: THREE.Group): void { b.position.set(STANDS.broom.x - 0.12, 1.12, STANDS.broom.z - 0.62); b.rotation.set(Math.PI + 0.12, 0, 0.2); }

/** his own head: shaved, the nose once broken (src/faces, `shek`). Not in a test, where there are no pictures */
export const hisHead = (body: Hero): Promise<void> => (typeof document === 'undefined' ? Promise.resolve() : headed(body, 'shek'));
/** he himself outside the fight, with his broom */
export const keeper = once((game: Game) => {
  const at = STANDS.sweeps, s = new Standing(game.scene, BODY, { ...at, facing: 0 }, { parts: { fittings: BODY.fittings } as never }), b = broom(), head = hisHead(s.body); game.extras.add(s); game.light.edge?.on(s.body.group);
  const away = (): void => { b.removeFromParent(); s.hide(true); };
  return {
    s, away, broom: b, /** his head is on */ head,
    sweeps(): void { s.hide(false); s.st.mode = 'move'; s.st.stance = 'shek_sweeps' as never; s.put(at.x, at.z, 0); s.pos.y = 0; b.position.set(0, 0, 0); b.rotation.set(0, 0, 0); s.body.sockets.gripR.add(b); },
    /** `folds`: what lies on his knees */
    sits(folds?: THREE.Object3D): void { s.hide(false); if (folds) { folds.position.set(0, 0.04, 0.05); s.body.sockets.gripL.add(folds); } s.st.stance = null; s.st.mode = 'sit'; s.st.seat = 0.62; s.put(STANDS.sits.x, STANDS.sits.z - 0.25, 0.12); leans(b); game.scene.add(b); },
  };
});

/** a talk between the two: whoever has the word is in the picture, past the other's shoulder */
function between(game: Game, id: string, them: Standing, sits = false): Playing {
  const talk = game.talk(id), quest = `m8/${id}`; let last = 'shek'; them.looks = () => game.hero.pos; them.speaks = () => says(quest, game.line) === 'shek';
  return {
    hands: 'none', ...(talk.skip ? { skip: () => talk.skip!() } : {}), draw: (dt, k) => talk.draw?.(dt, k), stop() { them.speaks = null; talk.stop(); },
    tick(dt) { const { hero } = game, off = angDiff(hero.facing, Math.atan2(them.pos.x - hero.pos.x, them.pos.z - hero.pos.z)); hero.facing += Math.sign(off) * Math.min(Math.abs(off), 5 * dt); last = says(quest, game.line) ?? last; return talk.tick(dt); },
    lens() {
      const his = last === 'tao', p = game.hero.pos, a = his ? p : them.pos, b = his ? them.pos : p, d = Math.max(0.8, flat(a, b)), x = (b.x - a.x) / d, z = (b.z - a.z) / d, high = his ? 1.52 : sits ? 1.36 : 1.6, far = Math.min(1.8, d * 0.8);
      return shot({ x: a.x + x * far + z * 0.5, y: a.y + high + 0.04, z: a.z + z * far - x * 0.5 }, { x: a.x, y: a.y + high - 0.1, z: a.z }, 40);
    },
  };
}
/** Into the yard, up to the man with the broom, and then the word he gave */
export const temple: Beat = ({ game, fresh }) => {
  if (fresh) game.put('start'); game.light.reset(); const k = keeper(game); k.sweeps(); k.s.looks = () => (flat(game.hero.pos, k.s.pos) < 6 ? game.hero.pos : null); let talk: Playing | null = null, brush = 0;
  return {
    get hands() { return talk ? 'none' as const : 'walk' as const; }, get to() { return talk ? null : k.s.pos; }, skip() { talk?.skip?.(); }, draw: (dt, b) => talk?.draw?.(dt, b), lens: (dt) => talk?.lens?.(dt) ?? null,
    tick(dt) {
      if (talk) return talk.tick(dt); if ((brush -= dt) < 0) { brush = 1.3; game.sound('rustle', k.s.pos); }
      if (flat(game.hero.pos, k.s.pos) < 2.9 && game.hero.grounded) { talk = between(game, 'my-word', k.s); k.s.st.stance = null; } return 'on';
    },
    stop() { talk?.stop(); k.away(); },
  };
};
/** From the broom to the water and out to him, and the strap lies behind him along the stones. One picture without a cut */
export class Enters {
  t = 0; private stage = 0; private readonly b = broom(); private readonly socket: THREE.Object3D;
  constructor(private readonly game: Game, private readonly fight: ShekFight, socket: THREE.Object3D) { this.socket = socket; socket.add(this.b); const { foe, mind } = fight; Object.assign(foe.pos, STANDS.sweeps); foe.facing = 0; mind.look.wet = 0.25; mind.acts = { stance: 'sweeps', wet: 0.25 }; }
  /** has he the strap in his hands yet? */ get strap(): boolean { return this.stage > 2; }
  tick(dt: number): boolean {
    const { fight, game } = this, { foe, mind } = fight, near = (p: Vec): boolean => flat(foe.pos, p) < 0.08, L = STANDS.broom; this.t += dt; const { t } = this;
    if (this.stage === 0 && t > 0.7) { this.stage = 1; mind.acts = { stance: 'sweeps', wet: 0.25, at: { ...L, z: L.z + 0.15 }, pace: 1.5 }; }
    else if (this.stage === 1 && near(mind.acts!.at!)) { this.stage = 2; leans(this.b); game.scene.add(this.b); game.sound('rustle', foe.pos); mind.acts = { stance: 'walks', wet: 0.25, at: YARD.trough, pace: 1.6, face: V(0, 0, -8) }; }
    else if (this.stage === 2 && near(YARD.trough)) { this.stage = 3; this.at = t; game.sound('step_wet', foe.pos); mind.acts = { stance: 'soaks', wet: 1, face: V(0, 0, -8) }; }
    else if (this.stage === 3 && t - this.at > 1.6) { this.stage = 4; mind.acts = { stance: 'walks', wet: 1, at: YARD.at, pace: 1.7, face: game.hero.pos }; }
    else if (this.stage === 4 && flat(foe.pos, YARD.at) < 1.6) { this.stage = 5; this.at = t; game.says('m8/entrance.shek'); }
    else if (this.stage === 5 && t - this.at > 2.4) return true;
    return t > 14;
  }
  private at = 0;
  lens(): Lens { const { foe } = this.fight, k = Math.min(1, this.t / 8), e = k * k * (3 - 2 * k); return shot(V(1.9 - 0.7 * e, 0.75 + 0.35 * e, -2.4 + 3.6 * e), V(foe.pos.x * 0.9, 1.02, foe.pos.z), 46 - 6 * e); }
  /** he fights now: the strap is wet, and the broom stays where it leans */
  over(): void { this.fight.mind.acts = null; this.fight.mind.look.wet = 1; leans(this.b); this.game.scene.add(this.b); }
  stop(): void { this.b.removeFromParent(); }
}
/** The strap as he folds it: six layers of damp canvas, none quite on the other. It has a canvas of its own, for the strap's shines when it is wet */
function folded(): THREE.Group {
  const g = new THREE.Group(), damp = new THREE.MeshStandardMaterial({ color: 0xb5a78c, roughness: 0.95 }), dark = new THREE.MeshStandardMaterial({ color: 0x8d8069, roughness: 0.95 });
  for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.27 - (i % 3) * 0.008, 0.0085), i % 2 ? dark : damp); l.position.set(Math.sin(i * 2.4) * 0.004, Math.cos(i * 1.7) * 0.006, i * 0.0095 - 0.024); l.rotation.z = Math.sin(i * 3.1) * 0.03; l.castShadow = true; g.add(l); }
  return g;
}
/** His own strap has him. It sits him down, he looks at it, and folds it as one folds such a thing */
export class Ends {
  t = 0; private down = false; readonly fold = folded();
  constructor(private readonly game: Game, private readonly fight: ShekFight) {
    fight.mind.acts = { stance: 'caught', wet: 0.6 }; 
  }
  /** does he still have it round his arm, or is it folded already? */ get folds(): boolean { return this.down; }
  tick(dt: number): boolean {
    const { game, fight } = this; this.t += dt;
    if (!this.down && this.t > 1.15) { this.down = true; Object.assign(fight.foe.pos, STANDS.sits); fight.mind.acts = { stance: 'walks', wet: 0.6 }; const k = keeper(game); k.sits(this.fold); k.s.looks = () => ({ x: STANDS.sits.x + 0.1, y: -0.75, z: STANDS.sits.z + 0.55 }); game.put('after'); game.sound('block_fall', fight.foe.pos); }
    if (this.down) { const n = this.fold.children.length, k = (this.t - 1.15) / 3; this.fold.children.forEach((l, i) => { l.visible = i < 2 || i / n <= k; }); } return this.t > 5.2;
  }
  lens(): Lens {
    const { foe } = this.fight, h = this.game.hero.pos; if (this.down) { const k = Math.min(1, (this.t - 1.15) / 4); return shot(V(1.25 - 0.25 * k, 1.15, -4.75 - 0.35 * k), V(STANDS.sits.x, 0.92, STANDS.sits.z), 42); }
    const x = (h.x + foe.pos.x) / 2, z = (h.z + foe.pos.z) / 2, d = flat(h, foe.pos) || 1, nx = (foe.pos.z - h.z) / d, nz = -(foe.pos.x - h.x) / d, s = Math.abs(x + nx * 3.4) < 7.6 && Math.abs(z + nz * 3.4) < 8.4 ? 1 : -1; return shot(V(x + nx * 3.4 * s, 1.35, z + nz * 3.4 * s), V(x, 1.15, z), 44);
  }
}
/** the lamp from the foot of the bier: brass, a little flame. (It is the one that hangs from his belt in mission 10. Its light is the yard's own: FIRE) */
function bierLamp(): THREE.Group {
  const g = new THREE.Group(), brass = new THREE.MeshStandardNodeMaterial({ color: 0x9a6a2c, roughness: 0.35, metalness: 0.9 }), glass = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.14, 16), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(2.4, 1.1, 0.3) })), ring = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.006, 8, 20), brass);
  for (const y of [-0.075, 0.075]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 18), brass); c.position.y = y; c.castShadow = true; g.add(c); } ring.position.y = 0.13; g.add(glass, ring); g.name = 'the lamp of the bier'; return g;
}
/** s after the beginning: he leans into the wall, it gives, it slides aside, and the talk */
export const OPENS = { leans: 0.9, gives: 1.7, slides: 2.6, open: 4.3, talk: 5.2 } as const;
/** the picture that stays when all is over, wherever the player looked last: from the side, him before the opening and Shek beside it */
const last = (game: Game): void => { game.put({ at: { ...game.hero.pos }, facing: Math.PI }); game.cam.yaw = 1.15; game.cam.cut(); };
/** The old stair. He puts his shoulder to the blank wall, and it was never a wall; then he gives him the lamp, and Ren Tao goes to the opening with it */
export const lamp: Beat = ({ game }) => {
  const D = DOOR, k = keeper(game), { s } = k, { scene, hero } = game, slab = scene.getObjectByName(D.slab)!, cold = scene.getObjectByName(D.cold) as THREE.PointLight, fire = scene.getObjectByName(FIRE) as THREE.PointLight, light = bierLamp(), w = new THREE.Vector3(), home = ((slab.userData.home as THREE.Vector3 | undefined) ?? (slab.userData.home = slab.position.clone())) as THREE.Vector3, ease = (a: number, b: number, t: number): number => { const e = Math.min(1, Math.max(0, (t - a) / (b - a))); return e * e * (3 - 2 * e); };
  let t = 0, talk: Playing | null = null, talked = false, through = false; game.light.reset(); game.put({ at: { x: 1.9, y: D.y, z: D.z + 1.1 }, facing: -2.2 }); s.hide(false); s.pos.y = D.y; s.st.mode = 'move'; s.st.stance = null; s.put(-0.25, D.z + 0.62, Math.PI); s.looks = null; leans(k.broom); scene.add(k.broom); light.position.set(D.foot.x, D.y + 0.085, D.foot.z); scene.add(light);
  const heard = new Set<number>(), once_ = (at: number, id: string): void => { if (t >= at && !heard.has(at)) { heard.add(at); game.sound(id, { x: 0, y: 1, z: D.z }); } };
  const stands = (): void => { t = Math.max(t, OPENS.talk); s.st.stance = null; game.put('wall'); s.put(-0.75, D.z + 0.75, Math.PI / 2); s.body.sockets.gripR.add(light); light.position.set(0, -0.16, 0.02); };
  return {
    get hands() { return talked ? 'walk' as const : 'none' as const; }, get to() { return talked ? { x: 0, y: D.y, z: D.z } : null; }, skip() { if (talk) talk.skip?.(); else if (!talked) t = OPENS.talk; }, 
    lens(dt) { if (talk && game.line === 'feet') return shot(V(0.3, 1.5, D.z + 1.95), V(-0.6, 1.22, D.z + 0.95), 40); if (talk) return talk.lens?.(dt) ?? null; if (talked) return null; const e = ease(0, OPENS.talk, t); return shot(V(1.75 - 0.25 * e, 1.8, D.z + 2.5 - 0.15 * e), V(-0.3 + 0.15 * e, 1.4, D.z), 46); },
    draw(dt, b) { talk?.draw?.(dt, b); light.getWorldPosition(w); fire.position.copy(w); fire.intensity = 3.2 + 0.35 * Math.sin(t * 17) * Math.sin(t * 5.3); const back = ease(OPENS.gives, OPENS.slides, t), side = ease(OPENS.slides, OPENS.open, t); slab.position.set(home.x - 2.3 * side, home.y, home.z - 0.36 * back); cold.intensity = 16 * ease(OPENS.gives, OPENS.open, t); },
    tick(dt) {
      t += dt; once_(OPENS.leans, 'thud'); once_(OPENS.gives, 'drag'); once_(OPENS.slides, 'scrape'); once_(OPENS.open - 0.5, 'wind');
      if (!talk && !talked) {
        s.st.stance = t > OPENS.leans && t < OPENS.open ? ('shek_pushes' as never) : null; if (t < OPENS.open) s.pos.z = D.z + 0.62 - 0.3 * ease(OPENS.gives, OPENS.slides, t); if (t < OPENS.talk) return 'on'; stands(); talk = between(game, 'lamp', s);
      }
      if (talk) { if (talk.tick(dt) !== 'done') return 'on'; talk.stop(); talk = null; talked = true; game.him.sockets.gripL.add(light); light.position.set(0, -0.16, 0.02); game.sound('pickup', hero.pos); return 'on'; }
      if (!(through = hero.pos.z < D.z + 0.75 && Math.abs(hero.pos.x) < 0.8)) return 'on'; last(game); return 'done';
    },
    // (at its end the last picture stays: the stair open, and the lamp in his hand)
    stop() { if (through) return; talk?.stop(); light.removeFromParent(); fire.intensity = cold.intensity = 0; slab.position.copy(home); s.pos.y = 0; k.away(); },
  } as Playing;
};
/** the page opened again when all is over: he stands at the open stair, the lamp in his hand, as the last beat left him */
export const stairStands = (game: Game): void => {
  const { scene, him } = game; last(game);
  const slab = scene.getObjectByName(DOOR.slab)!, home = (slab.userData.home ??= slab.position.clone()) as THREE.Vector3, light = bierLamp(), fire = scene.getObjectByName(FIRE) as THREE.PointLight; slab.position.set(home.x - 2.3, home.y, home.z - 0.36); (scene.getObjectByName(DOOR.cold) as THREE.PointLight).intensity = 16;
  him.sockets.gripL.add(light); light.position.set(0, -0.16, 0.02); fire.position.set(0.35, DOOR.y + 0.8, DOOR.z + 1); fire.intensity = 3.2;
};
/** a part that is still being built: it says so, and goes on */
export const unbuilt = (what: string): Beat => () => { let t = 0; return { hands: 'none', black: `${what} That part is still being built.`, skip() { t = 9; }, tick: (dt) => ((t += dt) > 2.6 ? 'done' : 'on'), stop() { /* nothing to leave */ } }; };
