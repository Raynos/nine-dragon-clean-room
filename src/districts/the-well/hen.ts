// How the hen of hen-way.ts looks: herself, in the street, under his arm, or with her head out of her basket on its rope.
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import { hen } from '../dam-gardens/hens';
import { BASKET, HEN } from './hen-way';
import { AT, on } from './where';

export interface Kept { group: THREE.Group; draw(dt: number): void; begin(game: Game): Extra; end(): void }
/** `basket`: the art, hung from its hook. The group is in the tower's metres */
export function henLook(basket: THREE.Object3D): Kept {
  const group = new THREE.Group(), shape = hen(), feathers = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: .8, color: 0xe9e2d2 }), bird = new THREE.Mesh(shape, feathers), hangs = new THREE.Group(); let t = 0, game: Game | null = null;
  group.name = 'the hen and her basket'; bird.castShadow = bird.receiveShadow = true; bird.rotation.order = 'YXZ'; bird.scale.setScalar(1.12); hangs.add(basket); const [x, , z] = on(BASKET.deg, BASKET.r); hangs.position.set(x, HEN.hook, z); hangs.rotation.y = Math.atan2(-x, -z); group.add(bird, hangs);
  const draw = (dt: number): void => {
    t += dt; hangs.position.y = HEN.hook; hangs.rotation.z = Math.sin(t * 1.3) * .03;
    if (HEN.is === 'basket') { bird.position.set(x, HEN.hook - .42, z); bird.rotation.set(Math.sin(t * 2.1) > .8 ? .25 : 0, hangs.rotation.y + Math.sin(t * .9) * .9, 0); return; }
    if (HEN.is === 'held') { const h = game?.hero; if (!h) return; const s = Math.sin(h.facing), c = Math.cos(h.facing); bird.position.set(h.pos.x - AT.x + s * .24 + c * .2, h.pos.y - AT.y + .98, h.pos.z - AT.z + c * .24 - s * .2); bird.rotation.set(Math.sin(t * 3.1) * .08, h.facing + .5, Math.sin(t * 9) * .05); return; }
    const sits = HEN.tired, pecks = !HEN.runs && !sits && Math.sin(t * .37) ** 2 < .3 && Math.sin(t * 1.9) > -.2;
    bird.position.set(HEN.at.x - AT.x, HEN.at.y - AT.y - (sits ? .09 : 0) + (HEN.runs ? Math.abs(Math.sin(t * 19)) * .06 : 0), HEN.at.z - AT.z);
    bird.rotation.set(HEN.runs ? .22 : sits ? Math.sin(t * 7) * .05 : pecks ? .55 + .35 * Math.max(0, Math.sin(t * 9)) : 0, HEN.facing, HEN.runs ? Math.sin(t * 19) * .16 : 0);
  };
  return { group, draw, begin: (g) => { game = g; return { tick: (dt) => HEN.tick(dt, g.hero.pos), stop: () => { game = null; } }; }, end: () => { shape.dispose(); feathers.dispose(); } };
}
