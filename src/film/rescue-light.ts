import { Vector3 } from 'three/webgpu';
import type { Hero } from '../hero/hero';
import type { Deck } from '../move/deck';
import type { Filmed } from '../game/talk-view';
import { AT_HATCH, TURNS } from './scenes/c02';

/** Use the city's spare talk light for the warm return from the side
 * of the station and then the hatch. Its bearing is in car space so
 * the reverse angle doesn't swing the reflections around their faces. */
export function rescueLight(deck: Pick<Deck, 'point'>, ho: Hero, zhen: Hero) {
  const guard = ho.bones[ho.rig.id.head], officer = zhen.bones[zhen.rig.id.head];
  const a = new Vector3(), b = new Vector3();
  return (t: number): Filmed => {
    guard.getWorldPosition(a);
    officer.getWorldPosition(b);
    if (t >= TURNS) return { eye: deck.point(1.15, 1.2), faces: [b], up: .27, much: .47 };
    if (t >= AT_HATCH) return { eye: deck.point(3.75, -7.1), faces: [a, b], up: .045, much: .58 };
    return { eye: deck.point(4, 6), faces: [a], up: .12, much: .48 };
  };
}
