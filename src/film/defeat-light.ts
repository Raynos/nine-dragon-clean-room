import { type Object3D, Vector3 } from 'three/webgpu';
import type { Hero } from '../hero/hero';
import type { Deck } from '../move/deck';
import type { Filmed } from '../game/talk-view';
import { Speaking } from '../one/speaking';
import type { ActorPose } from '../scene/score';
import { OFFER, T3 } from './scenes/c03';

/** Zhen offers his place in two lines played on the page's voice bus.
 * Let the ending of each take play out even when its caption is gone. */
export function answers(scene: Object3D) {
  const voice = new Speaking();
  return (t: number, actor: ActorPose & { talk?: number }) => {
    if (t < OFFER[0].at || t >= T3.ask) return;
    const line = t < OFFER[1].at ? OFFER[0] : OFFER[1];
    actor.face = voice.film(scene, line, t - line.at, actor.face);
    actor.talk = 0;
  };
}

/** The market's windows return light from either side of the roof.
 * Stay off the lens axis, low under the cut brim, and keep a fixed
 * bearing as the car rolls. The signs light him as he falls past. */
export function defeatLight(deck: Pick<Deck, 'point'>, tao: Hero, zhen: Hero, ho: Hero) {
  const courier = tao.bones[tao.rig.id.head], officer = zhen.bones[zhen.rig.id.head], guard = ho.bones[ho.rig.id.head];
  const a = new Vector3(), b = new Vector3();
  return (t: number): Filmed | null => {
    if (t >= T3.black) return null;
    if (t >= T3.ho) return { eye: deck.point(-3.5, 4.6), faces: [guard.getWorldPosition(a)], up: .08, much: .31 };
    if (t >= T3.fall) return null;
    if (t >= T3.hat && t < T3.point) return { eye: deck.point(.4, -5.1), faces: [courier.getWorldPosition(a)], up: .015, much: .73 };
    if (t >= T3.words && t < T3.down) return { eye: deck.point(-2.7, -2.6), faces: [officer.getWorldPosition(b)], up: .21, much: .64 };
    const faces = [courier.getWorldPosition(a), officer.getWorldPosition(b)];
    return { eye: t < T3.hat ? deck.point(.45, -.2) : deck.point(-1.82, -4.9), faces, up: .12, much: .81 };
  };
}
