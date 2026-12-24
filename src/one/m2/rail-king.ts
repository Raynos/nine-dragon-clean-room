// The Rail King as he is seen on the roofs of the city's 6:10: his body, three metres of rail that he drags beside him in a tail of sparks, his bow before every arm, his knee at the end.
// And Tao going down under them. The rules are src/rides/king.ts and city-king.ts.
import * as THREE from 'three/webgpu';
import type { Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { clamp, damp } from '../../core/rng';
import type { HeroState } from '../../hero/state';
import type { CityKing } from '../../rides/city-king';
import { TRACK } from '../../rides/city-train';
import { CAR } from '../../rides/train';
import { BrakeSparks } from '../../rides/train-view';
import { FoeBody } from '../../yard/bodies';
import type { Parts } from '../../yard/parts';
import { RAIL_KING } from './folk';
import { head } from './heads';

const UP = new THREE.Vector3(0, 1, 0), STILL = new THREE.Matrix4();
/** m of rail, and how much of it is behind his fist */
const RAIL = { long: 3, back: 0.35 } as const, /** s from his knee to his feet */ UP_IN = 0.8;

/** him, for Game.wears: made once for each foe that comes as the King */
export interface Stands extends Pick<CityKing, 'foe' | 'mind' | 'way'> { readonly fight: CityKing['fight']; readonly train: { readonly v: number }; /** on firm ground, and not on a roof: his rail may lie where it likes */ readonly firm?: true; /** s since he was given a hand up; null: he kneels */ readonly up?: number | null }
export function kingBody(game: Game, all: Stands, parts?: Parts): { group: THREE.Group; draw(dt: number, him: Vec): void } {
  const f = all.foe, k = all.mind, b = new FoeBody(f, 'npc', RAIL_KING, parts), group = new THREE.Group(), own = b.body.update.bind(b.body), sparks = new BrakeSparks(0), tip = new THREE.Vector3(0, 0, 1), to = new THREE.Vector3(), hand = new THREE.Vector3(); let dip = 0, drag = 1, owed = 0;
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.075, 1, 0.13).translate(0, 0.5, 0), new THREE.MeshStandardNodeMaterial({ color: 0x8c9196, roughness: 0.34, metalness: 0.85 })); rail.castShadow = true; rail.scale.y = RAIL.long; group.add(b.body.group, rail, sparks.group);
  b.body.update = (dt: number, st: HeroState) => {
    st.carry = 'blade'; dip = damp(dip, f.yielded ? 0 : k.look.k ?? 0, 12, dt); if (dip > 0.02 && !f.yielded) st.contact = { weight: dip, bow: 1.15 * dip, lean: 0.6 };
    if (f.yielded) { st.mode = 'down'; st.down = { t: Math.min(f.stT, 0.9) + (all.up ?? 0), up: all.up == null ? Infinity : Math.min(f.stT, 0.9), knee: true }; st.action = null; if ((all.up ?? 0) > UP_IN) { st.mode = 'move'; st.down = null; } }
    own(dt, st);
  };
  void head(b.body, 'rail-king'); game.light.edge?.on(b.body.group);
  const blade = (dt: number): void => {
    const { pos: p, facing: yaw, act } = f, s = Math.sin(yaw), c = Math.cos(yaw), grip = b.body.sockets.gripR; grip.updateWorldMatrix(true, false); hand.setFromMatrixPosition(grip.matrixWorld); drag = damp(drag, act || f.yielded ? 0 : 1, act ? 14 : 5, dt);
    // (its end lies on the roof, on the side it will come from, and never over the edge)
    const wx = p.x + c * k.side * 1.25 - s * 1.9, lies = p.z - s * k.side * 1.25 - c * 1.9, wz = all.firm ? lies : clamp(lies, TRACK.z - CAR.hx + 0.1, TRACK.z + CAR.hx - 0.1);
    if (act) {
      const left = act.tell.strikeAt - all.fight.time, hit = act.tell.struck, wide = hit ? clamp(1 + act.t / 0.16, 1, 2.1) : left < 0.12 ? 1 - left / 0.12 : 0, first = hit ? -k.side : k.side, a = yaw + first * (hit ? 2.1 - 2.05 * wide : 2.1 * (1 - wide));
      to.set(Math.sin(a), left > 0.12 && !hit ? 0.12 : -0.08, Math.cos(a)).normalize();
    } else to.set(wx - hand.x, p.y + 0.03 - hand.y, wz - hand.z).normalize();
    tip.lerp(to, 1 - Math.exp(-(act ? 40 : 14) * dt)).normalize(); rail.position.copy(hand).addScaledVector(tip, -RAIL.back); rail.quaternion.setFromUnitVectors(UP, tip);
    if (drag > 0.6 && !f.yielded && f.awake && all.train.v > 0.5) for (owed += dt * 45; owed > 1; owed--) {
      const long = Math.min(RAIL.long - RAIL.back, (hand.y - p.y) / Math.max(0.05, -tip.y)); sparks.scrape(hand.x + tip.x * long, p.y + 0.05, hand.z + tip.z * long, Math.sign(wz - p.z) || 1, { x: 0, z: 1 }, { x: all.way === 'west' ? 1 : -1, z: 0 });
    }
    sparks.update(dt, 0, STILL, 0);
  };
  return { group, draw(dt, him) { b.draw(dt, him, all.fight.fighter.act?.move.id ?? ''); blade(dt); } };
}

/** Tao goes down on one hip under an arm, and up again. Gives back what takes it off him */
export function ducks(game: Game, all: CityKing): () => void {
  const { him, hero, fight: { fighter } } = game, was = him.update, own = was.bind(him), { duck, slide } = all.passing, at = { x: 0, z: 0 }; let u = 0;
  him.update = (dt: number, st: HeroState) => {
    u = duck.run ? Math.min(2, u + dt * (u < 1 ? 9 : 0.8)) : u > 0 ? (u < 2 ? 2 : u + dt * 5.5) : 0; if (u > 2.99) u = 0; const { x, z } = st.pos;
    if (u > 0 && !slide.run && !fighter.act && !fighter.down && hero.grounded) {
      st.action = null; st.clip = { name: 'slide' as never, u };
      // (his heels go over the tin with him)
      if (duck.run) for (const foot of [him.anim.feet.L, him.anim.feet.R]) { foot.x += x - at.x; foot.z += z - at.z; foot.fx += x - at.x; foot.fz += z - at.z; }
    } else if (!duck.run) u = 0;
    at.x = x; at.z = z; own(dt, st);
  };
  return () => { him.update = was; };
}
