// The screens of the station: Uncle Shing sings with a woman in silver, and then the man who fell through three signs is on. A wall
// of lamps over Mrs Fong's table, a flat screen on each of two posts and one on the back wall, all with one picture. The captions lead and the screens
// only follow them (Game.saying): his voice, how long a line stays and who has heard it are the captions'.
//
//   game.extras.add(await stationScreens(game));
//
// Cost: 2 draws and one small one for each new picture of the film (24 a second), about 900 triangles, 3.5 MB and a film of 1.3 MB. Not timed yet.
import * as THREE from 'three/webgpu';
import type { Extra, Game, Host } from '../../../pages/one/types';
import { Shape } from '../../look/parts/shape';
import { body } from '../../screens/bodies';
import { Channel } from '../../screens/channel';
import { frameOf, glassPictures, Screens, shineOf, type Screen } from '../../screens/screens';
import { type Part, Reel } from './reel';
import parts from './show/station.json';
import film from './show/station.mp4?url';

/** the one on the back wall is what he sees from where he starts, for the first line comes at once; the woman with the flask has the first post before her.
 *  (Under 4 m wide the great one has no walk for its menders: that would hang before the board under it) */
export const SCREENS: readonly Screen[] = [
  { id: 'wall', kind: 'lamps', at: [-12.86, 4.75, 5], turn: 90, lean: 5, wide: 3.96, tall: 2.23, age: 0.35, dirt: 0.25, bright: 0.42 },
  { id: 'post 3', kind: 'panel', at: [3.5, 3.34, 7.8], turn: 90, lean: 6, wide: 1.2, tall: 0.68, age: 0.3, dirt: 0.4, tint: [1, 0.96, 0.9], bright: 0.38 },
  { id: 'post -3', kind: 'panel', at: [-2.5, 3.34, 7.8], turn: 90, lean: 6, wide: 1.2, tall: 0.68, age: 0.55, dirt: 0.55, tint: [0.92, 1, 1], bright: 0.38 },
  { id: 'back', kind: 'panel', at: [7.8, 3.6, 11.88], turn: 180, lean: 6, wide: 2.3, tall: 1.29, age: 0.25, dirt: 0.35, bright: 0.38 },
];
/** In the city: one of lamps on the tiles of East Cliff's station, over the road, which he sees as he comes; and one inside, by the back door that he goes out of */
export const EAST_CLIFF: readonly Screen[] = [
  { id: 'front', kind: 'lamps', at: [184.12, 256.1, 6.9], turn: -90, lean: 5, wide: 3.4, tall: 1.92, age: 0.35, dirt: 0.25, bright: 0.85 },
  { id: 'hall', kind: 'panel', at: [196.16, 254.1, 13.85], turn: -90, lean: 6, wide: 2, tall: 1.13, age: 0.3, dirt: 0.4, tint: [1, 0.96, 0.9], bright: 0.7 },
];
/** the lines of the scene that have a picture, by the names of their voices; between them and after them they sing */
const SCENE = 'm2/station.';

export async function stationScreens(game: Game, /** where they hang */ all: readonly Screen[] = SCREENS, /** the great one's own light on the floor before it. The city has its lamps in a list, so there it has none */ lights = true): Promise<Extra> {
  const { renderer } = (game as Game & Pick<Host, 'screen'>).screen, reel = new Reel(film, parts as Record<string, Part>), channel = new Channel(), screens = new Screens(channel.picture, all, await glassPictures()), group = new THREE.Group(), shape = new Shape(); channel.put(reel);
  for (const s of all) body(shape, s); const boxes = new THREE.Mesh(shape.build(), new THREE.MeshStandardNodeMaterial({ color: 0x14161a, roughness: 0.55, metalness: 0.3 })); boxes.receiveShadow = true;
  // (one lamp, before the great one: what is on it falls on the wall and the floor under it)
  const wall = all[0]!, lamp = new THREE.PointLight(0xffffff, 0, 13, 2), power = 4 * shineOf(wall) * wall.wide * wall.tall; lamp.position.set(0, -0.3, 1.1).applyMatrix4(frameOf(wall)); group.name = 'The screens of the station'; group.add(screens.mesh, boxes); if (lights) group.add(lamp); game.scene.add(group);
  return {
    draw(dt) {
      const is = game.saying; reel.follow(is?.startsWith(SCENE) ? is.slice(SCENE.length) : null); channel.tick(renderer); screens.tick(dt);
      const c = [0, 0, 0]; channel.light.forEach((v, i) => { c[i % 3] += (v * 3) / channel.light.length; }); lamp.color.setRGB(c[0], c[1], c[2]); lamp.intensity = power * screens.level(0);
    },
    stop() { reel.stop(); game.scene.remove(group); channel.dispose(); screens.dispose(); boxes.geometry.dispose(); },
  };
}
