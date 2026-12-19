// `?scene=demo`: the scene player at work on the test course, with stand-ins for people. It shows the machinery, not the
// acting: the real scenes, faces and light are elsewhere. First a framed scene, then people who talk while you walk.
import * as THREE from 'three/webgpu';
import type { SceneData } from './data';
import type { ScenePlayer } from './player';
import type { ActorPose } from './score';

/** on the open floor in front of the course's start */
const origin = { x: 0, y: 20, z: 27 };

export const DEMO: SceneData = {
  id: 'demo', title: 'The warning', kind: 'framed', origin,
  marks: { hero: { x: 0.2, y: 0, z: 1.5, yaw: Math.PI }, old: { x: -0.7, y: 0, z: -0.4, yaw: 0.3 }, girl: { x: 1, y: 0, z: -0.5, yaw: -0.6 } },
  cast: { hero: { at: [0, 0, 6.6], facing: Math.PI }, yeung: { at: 'old', height: 1.62 }, ling: { at: [5.5, 0, -3.5], facing: -1.2, height: 1.58 } },
  lines: [
    { id: 'warn', at: 1.2, who: 'yeung', line: 'yeung.up-there', take: 1 },
    { id: 'answer', at: 'warn$+0.5', who: 'ling', line: 'ling.new-here', take: 1 },
  ],
  moves: { hero: [{ t: 0, to: 'hero', speed: 2.1 }], ling: [{ t: 'warn$-2.2', to: 'girl', speed: 3 }, { t: 'answer$-0.4', to: [4.5, 0, -6], speed: 2.4 }] },
  turns: { yeung: [{ t: 0, to: 'hero:feet' }, { t: 'answer', to: 'ling:feet' }], ling: [{ t: 'answer#5', to: 'hero:feet' }], hero: [{ t: 'answer', to: 'ling:feet' }] },
  looks: {
    hero: [{ t: 0.5, at: 'yeung:eyes' }, { t: 'answer', at: 'ling:eyes' }],
    yeung: [{ t: 0, at: 'hero:eyes' }, { t: 'warn#4', at: [0, 9, -20] }, { t: 'warn#6', at: 'hero:eyes' }, { t: 'answer-0.2', at: 'ling:eyes' }],
    ling: [{ t: 0, at: 'yeung:eyes' }, { t: 'answer#4', at: 'hero:eyes' }],
  },
  gestures: { yeung: [{ t: 'warn#4', name: 'pointUp', for: 1.4 }], ling: [{ t: 'answer#10', name: 'beckon', for: 1.2 }] },
  shots: [
    { t: 0, name: 'arrive', frame: ['hero:top', 'hero:hips', 'yeung:head'], az: 14, el: 9, fov: 40, track: 3, follow: { who: 'hero', from: [0.2, 2.2] }, tall: { fov: 56, fill: 0.7 } },
    { t: 'warn#2-0.4', name: 'the warning', frame: ['yeung:top', 'yeung:chest'], az: 34, el: 3, fov: 22, fill: 0.5, push: 0.9, lead: [-0.22, 0.05], tall: { frame: ['yeung:top', 'yeung:hips'], fov: 30, lead: [0, 0.1] } },
    { t: 'answer-0.3', name: 'the girl', frame: ['ling:top', 'ling:chest', 'yeung:head'], az: -24, el: 3, fov: 28, push: 0.94, tall: { frame: ['ling:top', 'ling:hips'], az: -10, fov: 32, lead: [0, 0.08] } },
    { t: 'answer#10-0.2', name: 'hand back', frame: ['hero:top', 'hero:hips', 'ling:head'], az: -20, el: 8, fov: 40, track: 3, follow: { who: 'hero', into: [0.7, 2.3] }, tall: { fov: 54, fill: 0.7 } },
  ],
  sets: [{ t: 0, set: 'sun', to: 0.45, over: 2 }],
  events: [{ t: 'warn$', do: 'warned' }, { t: 'answer$', do: 'guide', with: 'ling' }],
  length: 'answer$+1',
};

/** walk along, or away: it is not the scene's business */
export const WALK: SceneData = {
  id: 'demo-walk', kind: 'around', origin,
  cast: { ling: { at: [4.5, 0, -6], facing: 2.4, height: 1.58 }, yeung: { at: [-0.7, 0, -0.4], facing: 0.3, height: 1.62 } },
  lines: [{ id: 'on', at: 1.5, who: 'ling', line: 'ling.new-here', take: 2 }],
  moves: { ling: [{ t: 0, to: [12, 0, -3], speed: 1.5 }] },
  turns: { ling: [{ t: 'on', to: 'hero:feet' }] },
  looks: { ling: [{ t: 'on', at: 'hero:eyes' }], yeung: [{ t: 0, at: 'ling:eyes' }] },
  leans: [{ t: 'on', for: 3, to: 'ling:eyes', pull: 0.6, zoom: 6 }],
  events: [{ t: 'on$', do: 'walked with ling' }],
  leash: 16, length: 'on$+3',
};

const HUES: Record<string, number> = { yeung: 0x8a6f4a, ling: 0xc9782b };

/** a capsule, a head that turns and a mouth that moves */
class Puppet {
  readonly group = new THREE.Group();
  private head = new THREE.Group();
  private mouth: THREE.Mesh;
  private arm: THREE.Mesh;
  constructor(hue: number, height: number) {
    const mat = (c: number) => new THREE.MeshStandardNodeMaterial({ color: c, roughness: 0.75 }), k = height / 1.75;
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 1.0, 6, 20), mat(hue));
    body.position.y = 0.74;
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 18), mat(0xd9b08c));
    this.mouth = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), mat(0x2a0d0d));
    this.mouth.position.set(0, -0.065, 0.128);
    for (const x of [-0.055, 0.055]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), mat(0x15181c)); eye.position.set(x, 0.02, 0.138); this.head.add(eye); }
    this.head.position.y = 1.6;
    this.head.add(skull, this.mouth);
    this.arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.5, 4, 10), mat(hue));
    this.arm.position.set(-0.3, 1.5, 0.25); this.arm.rotation.x = 1.1;
    this.group.add(body, this.head, this.arm);
    this.group.scale.setScalar(k);
    this.group.traverse((o) => { o.castShadow = true; });
  }
  show(a: ActorPose): void {
    const g = this.group, f = a.face;
    g.position.set(a.pos.x, a.pos.y, a.pos.z);
    g.rotation.y = a.facing;
    this.arm.visible = a.action !== null;
    let yaw = 0, pitch = 0;
    const to = a.gaze ?? a.lookAt;
    if (to) {
      const dx = to.x - a.pos.x, dy = to.y - (a.pos.y + 1.6 * g.scale.y), dz = to.z - a.pos.z, d = Math.atan2(dx, dz) - a.facing;
      yaw = Math.max(-1.2, Math.min(1.2, Math.atan2(Math.sin(d), Math.cos(d)))); pitch = Math.max(-0.6, Math.min(0.6, Math.atan2(dy, Math.hypot(dx, dz))));
    }
    this.head.rotation.order = 'YXZ';
    this.head.rotation.y += (yaw - this.head.rotation.y) * 0.18; this.head.rotation.x += (-pitch - this.head.rotation.x) * 0.18;
    const shut = f.press ?? 0, open = (f.jaw ?? 0) * (1 - shut) + 0.3 * (f.round ?? 0);
    this.mouth.scale.set(0.038 * (1 + 0.5 * (f.wide ?? 0) - 0.45 * (f.round ?? 0)), 0.004 + 0.045 * open, 0.02);
  }
}

export function bootDemo(scenes: ScenePlayer, into: THREE.Scene): { tick(): void; draw(now: Map<string, ActorPose>): void } {
  const puppets = new Map<string, Puppet>(), height = { ...DEMO.cast, ...WALK.cast };
  scenes.prime([DEMO, WALK]);
  // (a stand-in for the game's pause)
  addEventListener('keydown', (e) => { if (e.code === 'KeyP' && !e.repeat) scenes.paused = !scenes.paused; });
  return {
    tick() { if (!scenes.main && scenes.play(DEMO) === 'seen') scenes.play(WALK); },
    draw(now) {
      for (const [who, a] of now) {
        if (who === 'hero') continue;
        let p = puppets.get(who);
        if (!p) { p = new Puppet(HUES[who] ?? 0x888888, height[who]?.height ?? 1.75); puppets.set(who, p); into.add(p.group); }
        p.show(a);
      }
    },
  };
}
