// The people of the city in stand-ins: a coloured body, a head, a name over it. The real ones take their places here.
import { LevelSeal } from '../look/fx';
import { carried, hungLantern } from '../look/props';
import * as THREE from 'three/webgpu';
import type { PersonId } from '../quests/people';
import { TRACES } from '../quests/sides';
import type { Item } from '../quests/types';
import type { Crown } from '../town/view';
import type { Game } from './game';
import { known } from './where';

const COAT: Record<PersonId, [coat: number, tall: number]> = {
  shan: [0x286a70, 1.01], qiao: [0x525663, .98], mei: [0x85444c, .96],
  diver: [0x276b70, .94], tenant: [0x763e5d, .9], guard: [0x667345, 1],
  yeung: [0x6b6f5c, 0.92], ling: [0xe0a526, 0.86], seven: [0x8a3f5f, 0.94], pang: [0x27496b, 1], yee: [0xb5532a, 0.96], ho: [0xd8d2c0, 1.02], chow: [0x4d7a4a, 1], ma: [0xd06a1c, 1],
  lau: [0x58636e, 0.95], mrs: [0x9a5a6e, 0.9], ping: [0xd98c9a, 0.97], guo: [0x4c5547, 0.99], fei: [0x7a5230, 0.95], bo: [0x3c4a6b, 1], jun: [0x5c7fa8, 1],
  fong: [0xdfe8ea, 0.98], tam: [0x8a7b3c, 1], lan: [0x7d6a9c, 0.96], dou: [0xe86f3a, 0.62],
};
const FAR = 110, NAME = 12, CLOSE = 2.4, WANTS = 45;
/** what is in the Courier's hands is held this far before them and this high (m): the thing itself is look/props.ts */
const HELD: Record<Item, [out: number, up: number]> = { crowbar: [0.36, 1.0], lantern: [0.44, 1.0], kitten: [0.36, 1.08], dumplings: [0.42, 1.05], shoes: [0.4, 1.05] };
/** where Yee's lantern hangs once it is hung: a pole in the corner of the quiet height, off from where one stands to hang it */
const HUNG = { at: 'west-market:quiet-height', flag: 'lantern-hung', off: [-3.55, 0, 1.15] } as const;

/** a name on a small board that always faces the screen */
function board(text: string, back = '#0b0d10cc', ink = '#f4efe4'): THREE.Sprite {
  const c = document.createElement('canvas'), g = c.getContext('2d')!;
  c.width = 512; c.height = 80;
  g.font = '600 46px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = g.measureText(text).width + 36;
  g.fillStyle = back; g.fillRect(256 - w / 2, 4, w, 72);
  g.fillStyle = ink; g.fillText(text, 256, 42);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteNodeMaterial({ map, transparent: true, depthWrite: false }));
  s.scale.set(1.6, 0.25, 1);
  return s;
}

export class FolkView {
  private readonly at: { group: THREE.Group; trunk: THREE.Group; name: THREE.Sprite; wants: THREE.Sprite }[];
  private readonly things = carried();
  private readonly hung = hungLantern();
  private readonly traces: { group: THREE.Group; puffs: THREE.Mesh[]; flag?: string }[];
  constructor(scene: THREE.Scene, private readonly g: Game, private readonly crown: (id: PersonId) => Crown | null = () => null) {
    const skin = new THREE.MeshStandardNodeMaterial({ color: 0xc99a78, roughness: 0.8 }), dark = new THREE.MeshStandardNodeMaterial({ color: 0x1d1a18, roughness: 0.9 });
    const trunk = new THREE.CapsuleGeometry(0.27, 0.85, 6, 16), head = new THREE.SphereGeometry(0.155, 16, 12), hair = new THREE.SphereGeometry(0.165, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.45);
    this.at = g.folk.bodies.map(({ person }) => {
      const [color, tall] = COAT[person.id], group = new THREE.Group(), figure = new THREE.Group(), coat = new THREE.MeshStandardNodeMaterial({ color, roughness: 0.75 });
      const put = (geo: THREE.BufferGeometry, m: THREE.Material, y: number, z = 0): THREE.Mesh => { const o = new THREE.Mesh(geo, m); o.position.set(0, y, z); o.castShadow = true; figure.add(o); return o; };
      put(trunk, coat, 0.7); put(head, skin, 1.5); put(hair, dark, 1.52, -0.02).rotation.x = -0.35;
      const nose = put(new THREE.BoxGeometry(0.05, 0.06, 0.07), skin, 1.48, 0.16);
      nose.castShadow = false;
      figure.scale.setScalar(tall);
      group.add(figure);
      const name = board(person.name);
      group.add(name);
      const wants = board(' ! ', '#ffd257', '#16191d');
      wants.scale.multiplyScalar(1.5);
      group.add(wants);
      scene.add(group);
      return { group, trunk: figure, name, wants };
    });
    for (const m of Object.values(this.things)) { m.visible = false; scene.add(m); }
    this.hung.visible = false;
    if (known(HUNG.at)) { const p = g.at(HUNG.at); this.hung.position.set(p.x + HUNG.off[0], p.y + HUNG.off[1], p.z + HUNG.off[2]); scene.add(this.hung); }
    const white = new THREE.MeshBasicNodeMaterial({ color: 0xe9eef0, transparent: true, opacity: 0.16, depthWrite: false }), wood = new THREE.MeshStandardNodeMaterial({ color: 0x6b4a2f, roughness: 0.85 });
    this.traces = TRACES.filter((t) => known(t.at)).map((t) => {
      const group = new THREE.Group(), p = g.at(t.at), puffs: THREE.Mesh[] = [];
      group.position.set(p.x, p.y, p.z);
      if (t.what === 'steam') for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), white); puffs.push(m); group.add(m); }
      else for (const [x, y, w, h] of [[0, 0.42, 2.2, 0.08], [-0.9, 0.2, 0.1, 0.4], [0.9, 0.2, 0.1, 0.4]] as const) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.45), wood); m.position.set(x, y, 0); m.castShadow = true; group.add(m); }
      scene.add(group);
      return { group, puffs, flag: t.flag };
    });
  }
  draw(eye: THREE.Vector3Like, hero: { pos: THREE.Vector3Like; facing: number }, quiet = false): void {
    const held = this.g.log.save.carry[0];
    for (const [id, m] of Object.entries(this.things) as [Item, THREE.Mesh][]) {
      if (!(m.visible = id === held)) continue;
      const [out, up] = HELD[id], s = Math.sin(hero.facing), c = Math.cos(hero.facing);
      m.rotation.y = hero.facing;
      m.position.set(hero.pos.x + s * out, hero.pos.y + up, hero.pos.z + c * out);
    }
    this.hung.visible = !!this.hung.parent && this.g.log.flag(HUNG.flag) && Math.hypot(this.hung.position.x - eye.x, this.hung.position.z - eye.z) < FAR;
    for (const { group, puffs, flag } of this.traces) {
      group.visible = (!flag || this.g.log.flag(flag)) && Math.hypot(group.position.x - eye.x, group.position.y - eye.y, group.position.z - eye.z) < FAR;
      puffs.forEach((m, i) => { const k = (this.g.time * 0.14 + i / puffs.length) % 1; m.position.set(Math.sin(i * 2.4 + k * 2) * (0.5 + k), 0.4 + k * 3.4, Math.cos(i * 2.4 + k) * (0.5 + k)); m.scale.setScalar((0.5 + k * 1.5) * Math.sin(Math.PI * k)); });
    }
    this.g.folk.bodies.forEach((b, i) => {
      const { group, trunk, name, wants } = this.at[i], off = Math.hypot(b.pos.x - eye.x, b.pos.y - eye.y, b.pos.z - eye.z);
      group.visible = off < FAR;
      // who has a real body is drawn by the scenes or the street: here only what hangs over their head, wherever it is
      const top = this.crown(b.person.id), up = (top?.up ?? 1.75 * COAT[b.person.id][1]) + 0.24;
      trunk.visible = !top;
      name.position.set(0, up, top?.out ?? 0);
      wants.position.set(0, up + 0.34, top?.out ?? 0);
      // (nor where the camera goes by so near that the board would be all there is to see)
      name.visible = !quiet && off < NAME && Math.hypot(b.pos.x - eye.x, b.pos.y + up - eye.y, b.pos.z - eye.z) > CLOSE && !this.g.speaking && this.g.log.met(b.person.id) && !document.body.classList.contains('ended');
      wants.visible = !quiet && off < WANTS && !this.g.speaking && this.g.wants(b.person.id);
      // a walk with a little bob in it
      group.position.set(b.pos.x, b.pos.y + (b.walking ? Math.abs(Math.sin(this.g.time * 9)) * 0.05 : 0), b.pos.z);
      group.rotation.y = b.facing;
    });
  }
}

/** A level, seen: a cinnabar seal pressed on the paving under the Courier, a ring of gold run out, gold paper going up (look/fx.ts). */
export class GrowView {
  private readonly fx = new LevelSeal();
  constructor(scene: THREE.Scene) { scene.add(this.fx.group); }
  burst(): void { this.fx.burst(); }
  /** `yaw`: the lens's, so that the seal's word is upright in the picture */
  draw(dt: number, at: THREE.Vector3Like, yaw = 0): void { this.fx.draw(dt, at, yaw); }
}
