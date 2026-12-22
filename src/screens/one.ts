// One screen in a street that is not mine (row R7): glass, box, light and picture, and nothing asked of the street but its scene,
// a call before each frame, and a word for the light in its air if it has one.
//
//   const one = await oneScreen(scene, renderer, { id: 'shop', kind: 'panel', at: [-5.6, 3.4, -15], turn: 70, wide: 1.9, tall: 1.07 });
//   ticks.push((dt) => one.tick(dt));
//
// Cost: 1 draw for the glass and 1 for its box, about 300 triangles, one lamp without a shadow, and the channel's 3.5 MB.
import * as THREE from 'three/webgpu';
import { Shape } from '../look/parts/shape';
import { body } from './bodies';
import { Card, Channel, type Source } from './channel';
import { FILMS } from './on';
import { Screens, glassPictures, shineOf, frameOf, type Screen } from './screens';
import { Show } from './show';
import deskUrl from './art/desk.webp?url';

export interface One { group: THREE.Group; channel: Channel; screens: Screens; tick(dt: number): void; turn(on: boolean): void; cost: { draws: number; triangles: number; bytes: number } }
export async function oneScreen(renderer: THREE.WebGPURenderer, screen: Screen, o: { air?: (p: unknown) => unknown; still?: boolean; /** candela for a white picture, beside what its size would give */ gain?: number } = {}): Promise<One> {
  const channel = new Channel(), films = Object.values(FILMS), glass = await glassPictures(); let on: Source;
  if (films.length && !o.still) { const show = new Show(); show.play(films); on = show; } else { const t = await new THREE.TextureLoader().loadAsync(deskUrl); t.colorSpace = THREE.SRGBColorSpace; on = new Card(t); } channel.put(on);
  const screens = new Screens(channel.picture, [screen], { ...glass, ...(o.air ? { air: o.air } : {}) }), group = new THREE.Group(), shape = new Shape(); body(shape, screen, { shelf: screen.kind !== 'lamps' });
  const box = new THREE.Mesh(shape.build(), new THREE.MeshStandardNodeMaterial({ color: 0x14161a, roughness: 0.55, metalness: 0.3 })); box.castShadow = box.receiveShadow = true;
  const lamp = new THREE.PointLight(0xffffff, 0, 5 + screen.wide * 3, 2), out = new THREE.Vector3(0, 0, 0.35 + screen.wide * 0.2).applyMatrix4(frameOf(screen)); lamp.position.copy(out); group.add(screens.mesh, box, lamp); group.name = 'One screen';
  const power = 3.5 * shineOf(screen) * screen.wide * screen.tall * (o.gain ?? 1);
  return { group, channel, screens, turn: (is) => screens.turn(screen.id, is), cost: { draws: 2, triangles: shape.triangles + screens.mesh.geometry.index!.count / 3, bytes: 768 * 432 * 8 * 4 / 3 },
    tick: (dt) => { channel.tick(renderer); screens.tick(dt); const c = [0, 0, 0]; channel.light.forEach((v, i) => { c[i % 3] += v / (channel.light.length / 3); }); lamp.color.setRGB(c[0], c[1], c[2]); lamp.intensity = power * screens.level(0); } };
}
