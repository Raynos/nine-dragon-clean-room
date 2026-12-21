// Reproducible street portraits using the game's bodies, cast, placement and
// lighting, with the camera framed off the animated eye line. No studio fill.
import * as THREE from 'three/webgpu';
import { CAST } from '../../src/hero/cast';
import { create, type Hero } from '../../src/hero/hero';
import { dressCourier } from '../../src/hero/equipment';
import { BASE_IDS, newGear, slotOf } from '../../src/game/items';
import { NAMED, storyTier } from '../../src/hero/trades';
import type { FacePose } from '../../src/hero/anim/face';
import type { HeroState } from '../../src/hero/state';
import type { PlaceLook } from '../../src/look/placed';
import { inLight } from '../../src/town/light';
import { Body } from '../../src/town/body';
import { Shared } from '../../src/town/shared';
import { tailor } from '../../src/town/tailor';

interface Take { id: string; group: 'cast'; pos: number[]; look: number[]; fov: number; fovTall: number; body: Hero; state: HeroState; frame: number; height: number; born: number }
export function streetCast(place: PlaceLook, scene: THREE.Scene, q: URLSearchParams, y: number) {
  const cameras: Take[] = [];
  const shared = new Shared(), town = new Map<Hero, Body>();
  const animate = (h: Hero, state: HeroState, dt: number) => {
    const actor = town.get(h);
    if (!actor) h.update(dt, state);
    else { Object.assign(actor.st, state); actor.update(dt, true); }
  };
  const poses: Record<string, FacePose> = {
    face: { smileL: 0.15, browUpR: 0.19 }, turn: { browSad: 0.5, jaw: 0.17, frown: 0.1 },
    talk: { jaw: 0.5, wide: 0.32, upper: 0.32, smile: 0.7, browUp: 0.45 }, shut: { shut: 1 },
    smile: { smile: 0.98, wide: 0.06, browUpL: 0.36 }, angry: { browDown: 0.84, squint: 0.36, press: 0.9, frown: 0.62 },
    round: { round: 0.82, funnel: 0.7, jaw: 0.34, browUp: 0.87, wideEyes: 0.4 }, full: {}, side: {}, back: {}, belt: {}, shoulder: {},
  };
  for (const who of (q.get('cast') || '').split(',').filter(Boolean)) {
    const role = CAST[who];
    if (!role) throw new Error('No role ' + who);
    const phone = place.look.tier.name === 'phone';
    const hero = ['courier', 'grandpa', 'girl'].includes(who);
    const tier = hero ? (phone ? 'heroPhone' : 'hero') : who in NAMED ? storyTier(who, phone ? 'phone' : 'desktop') : phone ? 'npcPhone' : 'npc';
    const start = performance.now();
    let body: Hero;
    if (hero) body = create(role.params, role.seed, tier, { outfit: role.outfit });
    else {
      const order = { ...role, tier, key: who } as const;
      const made = tailor(order);
      const face = new THREE.Texture(made.face as unknown as HTMLImageElement);
      face.colorSpace = THREE.SRGBColorSpace; face.anisotropy = 4; face.needsUpdate = !!made.face;
      const actor = new Body(order, made, face, shared, null);
      body = actor.hero;
      town.set(body, actor);
    }
    const born = performance.now() - start;
    if (who === 'courier' && q.has('gear')) {
      const gear = newGear(), wear = q.get('gear')!.split(',');
      for (const base of BASE_IDS) if (wear.includes(base)) {
        const item = { id: gear.next++, base, grade: 2 as const, level: 3 };
        gear.worn[slotOf(item)] = item;
      }
      dressCourier(body, gear, wear.includes('shot'), wear.includes('stripe'));
    }
    inLight(body.group, place.look.day);
    scene.add(body.group);
    const pos = { x: -103.71, y, z: q.has('gear') ? -28.7 : -30.96 }, height = role.params.height ?? 1.68;
    const gaze = { x: pos.x + 0.12, y: y + height - 0.12, z: -29.5 };
    const state: HeroState = { pos, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', lookAt: gaze, gaze, armed: false };
    for (let i = 0; i < 32; i++) animate(body, state, 1 / 60);
    body.group.visible = false;
    const eye = body.bones[body.rig.id.eyeL].getWorldPosition(new THREE.Vector3()).lerp(body.bones[body.rig.id.eyeR].getWorldPosition(new THREE.Vector3()), 0.5);
    for (const name in poses) {
      const far = name === 'full' || name === 'back', yaw = name === 'back' ? Math.PI + 0.32 : name === 'side' ? 1.36 : name === 'turn' ? -0.76 : name === 'full' ? -0.53 : name === 'talk' ? 0.47 : 0.18;
      const d = far ? 3 : 0.96, t = far ? new THREE.Vector3(pos.x, y + height * 0.5, pos.z) : eye.clone().add(new THREE.Vector3(0, -0.012, -0.02));
      const p = t.clone().add(new THREE.Vector3(Math.sin(yaw) * d, far ? 0.25 : 0.007, Math.cos(yaw) * d));
      if (name === 'belt' || name === 'shoulder') {
        t.set(pos.x, y + height * 0.67, pos.z);
        p.copy(t).add(name === 'belt' ? new THREE.Vector3(0.85, 0.18, 1.16) : new THREE.Vector3(-1.1, 0.19, -1.37));
      }
      cameras.push({ id: who + '-' + name, group: 'cast', pos: p.toArray(), look: t.toArray(), fov: far ? 43 : 21, fovTall: far ? 46 : 35, body, height, frame: 0, born, state: { ...state, face: poses[name] } });
    }
  }
  let take: Take | undefined;
  return {
    cameras,
    select(id: string) {
      if (take) take.body.group.visible = false;
      take = cameras.find(c => c.id === id);
      if (take) {
        take.body.group.visible = true;
        for (let i = 0; i < 28; i++) animate(take.body, take.state, 1 / 60);
        if (!take.state.face?.shut) for (let i = 0; i < 12 && take.body.anim.face.lid > 0.38; i++) animate(take.body, take.state, 1 / 60);
        take.frame = -1;
      }
      place.focus(take?.body.group ?? null, take?.height);
    },
    frame(time: number) {
      if (!take || take.frame === time) return;
      const dt = take.frame === -1 ? 0 : THREE.MathUtils.clamp(time - take.frame, 0, 0.1);
      take.frame = time;
      if (dt > 0) animate(take.body, take.state, dt);
    },
    metrics() {
      if (!take) return null;
      const { body, born, state } = take;
      const pose = body.anim.face;
      return { tier: body.tier, triangles: body.triangles, draws: body.meshes.length, born, cpu: body.lastMs, eye: [pose.eyeYaw, pose.eyePitch], shut: pose.lid, jaw: pose.jaw, expression: state.face };
    },
  };
}
