// The people of the city in stand-ins: a coloured body, a head, a name over it. The real ones take their places here.
import * as THREE from 'three/webgpu';
import type { PersonId } from '../quests/people';
import type { Game } from './game';

const COAT: Record<PersonId, [coat: number, tall: number]> = {
  yeung: [0x6b6f5c, 0.92], ling: [0xe0a526, 0.86], seven: [0x8a3f5f, 0.94], pang: [0x27496b, 1], yee: [0xb5532a, 0.96], ho: [0xd8d2c0, 1.02], chow: [0x4d7a4a, 1], ma: [0xd06a1c, 1],
};
const FAR = 110, NAME = 12;

/** a name on a small board that always faces the screen */
function board(text: string): THREE.Sprite {
  const c = document.createElement('canvas'), g = c.getContext('2d')!;
  c.width = 512; c.height = 80;
  g.font = '600 46px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = g.measureText(text).width + 36;
  g.fillStyle = '#0b0d10cc'; g.fillRect(256 - w / 2, 4, w, 72);
  g.fillStyle = '#f4efe4'; g.fillText(text, 256, 42);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteNodeMaterial({ map, transparent: true, depthWrite: false }));
  s.scale.set(1.6, 0.25, 1);
  return s;
}

export class FolkView {
  private readonly at: { group: THREE.Group; name: THREE.Sprite }[];
  constructor(scene: THREE.Scene, private readonly g: Game) {
    const skin = new THREE.MeshStandardNodeMaterial({ color: 0xc99a78, roughness: 0.8 }), dark = new THREE.MeshStandardNodeMaterial({ color: 0x1d1a18, roughness: 0.9 });
    const trunk = new THREE.CapsuleGeometry(0.27, 0.85, 6, 16), head = new THREE.SphereGeometry(0.155, 16, 12), hair = new THREE.SphereGeometry(0.165, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.45);
    this.at = g.folk.bodies.map(({ person }) => {
      const [color, tall] = COAT[person.id], group = new THREE.Group(), coat = new THREE.MeshStandardNodeMaterial({ color, roughness: 0.75 });
      const put = (geo: THREE.BufferGeometry, m: THREE.Material, y: number, z = 0): THREE.Mesh => { const o = new THREE.Mesh(geo, m); o.position.set(0, y, z); o.castShadow = true; group.add(o); return o; };
      put(trunk, coat, 0.7); put(head, skin, 1.5); put(hair, dark, 1.52, -0.02).rotation.x = -0.35;
      const nose = put(new THREE.BoxGeometry(0.05, 0.06, 0.07), skin, 1.48, 0.16);
      nose.castShadow = false;
      group.scale.setScalar(tall);
      const name = board(person.name);
      name.position.y = 2.02;
      group.add(name);
      scene.add(group);
      return { group, name };
    });
  }
  draw(eye: THREE.Vector3Like): void {
    this.g.folk.bodies.forEach((b, i) => {
      const { group, name } = this.at[i], off = Math.hypot(b.pos.x - eye.x, b.pos.y - eye.y, b.pos.z - eye.z);
      group.visible = off < FAR;
      name.visible = off < NAME && !this.g.box;
      // a walk with a little bob in it
      group.position.set(b.pos.x, b.pos.y + (b.walking ? Math.abs(Math.sin(this.g.time * 9)) * 0.05 : 0), b.pos.z);
      group.rotation.y = b.facing;
    });
  }
}
