// The films of the first mission on its own page (pages/one/README.md): c2, Zhen lands, and c3, the first defeat. Each is a scene of src/film/scenes, played
// by the scene player on the page's own car, with the real people (cast.ts). The page has the loop, the keys and the light; this
// adds the people while a film is on, and says where the lens is.
import * as THREE from 'three/webgpu';
import type { Beat, Cue, Game, Lens } from '../../pages/one/types';
import { M } from '../metrics';
import type { ActorPose } from '../scene/score';
import type { SceneData } from '../scene/data';
import { ScenePlayer } from '../scene/player';
import { CABLE_CAR } from '../move/cars';
import { RealPerson } from './cast';
import type { Kind } from './people';
import { Defeat } from './props';
import { c02 } from './scenes/c02';
import { c03, T3 } from './scenes/c03';
import { meet } from '../scene/clash';
import { handsOf } from '../play/hands';
import type { Action } from '../core/input';

const KINDS: Readonly<Record<string, Kind>> = { hero: 'tao', zhen: 'zhen', ho: 'ho' };
let made: Promise<Map<string, RealPerson>> | null = null;
/** The people of the films, made once. Call it early (it takes a second or two): a film that begins without them waits for them */
export function people(): Promise<Map<string, RealPerson>> {
  return (made ??= Promise.all(Object.entries(KINDS).map(async ([who, kind]) => [who, await RealPerson.make(kind)] as const)).then((l) => new Map(l)));
}

/** the bucket for the knives: steel, with its rim and its handle; its middle on the floor */
function bucket(): THREE.Group {
  const g = new THREE.Group(), steel = new THREE.MeshStandardNodeMaterial({ color: 0x9aa0a4, roughness: 0.38, metalness: 0.85, side: THREE.DoubleSide }), black = new THREE.MeshStandardNodeMaterial({ color: 0x1a1a1a, roughness: 0.7 });
  const side = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.3, 36, 1, true), steel), foot = new THREE.Mesh(new THREE.CircleGeometry(0.12, 28).rotateX(Math.PI / 2), steel), rim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.006, 8, 36).rotateX(Math.PI / 2), steel), bow = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.004, 6, 24, Math.PI).rotateZ(-0.25), steel), hold = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.1, 10).rotateZ(Math.PI / 2), black);
  foot.position.y = -0.15; rim.position.y = bow.position.y = 0.15; hold.position.set(0.035, 0.305, 0);
  // (three of the knives people have put in it)
  for (const [x, z, a] of [[0.05, 0.03, 0.3], [-0.06, 0.02, -0.25], [0, -0.06, 0.1]] as const) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.13, 0.018), black); h.position.set(x, 0.17, z); h.rotation.z = a; g.add(h); }
  g.add(side, foot, rim, bow, hold); g.traverse((o) => { o.castShadow = o.receiveShadow = true; });
  // (it lies on its side and rolls)
  const lies = new THREE.Group(); g.rotation.z = Math.PI / 2; lies.add(g); return lies;
}

/** How far the line has come into the drawn city in the first defeat (m), and how fast it goes on: as the blades lock; and as he falls, when the market's light well lies under that side of the roof and stays there */
const COMES = [270, 2.5] as const, WELL = [326, 0] as const, REAL = 380;
/** and where it begins between two pylons, which stand every 60 m: then none stands beside the car over the well */
const PYLONS = 60, BETWEEN = 32;

/** a scene as a beat of the page. Its own time may go slower than the page's: then a tick of the page is less than one of the scene */
const film = (data: (g: Game) => SceneData): Beat => async (c: Cue) => {
  const g = c.game, cast = await people(), nums: Record<string, number> = { helmet: 0, dip: 0, drums: 1, sign1: 1, sign2: 1, sign3: 1 }, scene = data(g), can = bucket(), third = scene.id === 'c03', props = third ? new Defeat(cast.get('hero')!.body, cast.get('hero')!.head, cast.get('ho')?.body ?? null) : null;
  if (c.fresh) g.put({ at: { x: 0.8, y: CABLE_CAR.roof + 0.03, z: 2.9 }, facing: Math.PI / 2 });
  const scenes = new ScenePlayer({ hero: g.hero, cam: g.cam, phys: g.fight.phys, rides: g.rides, stage: {
    do: (e) => g.cue(e), get: (n) => nums[n] ?? 0, set: (n, v) => { nums[n] = v; }, sound: (id: string, at) => g.sound(id, at),
  } });
  let refused: string | null = 'not now', due = 0, waits = 0, lately = -1, where = -1;
  const here = Object.keys(scene.cast).flatMap((who) => { const p = cast.get(who); return p ? [[who, p] as const] : []; });
  for (const [, p] of here) { p.mesh.visible = false; g.scene.add(p.mesh); }
  // (a thin cold edge, so that they stand out from the dark: from a roof, thirty metres down, he is a small thing)
  for (const p of cast.values()) g.light.edge?.on(p.mesh);
  can.visible = false; g.scene.add(can); if (props) g.scene.add(props.group);
  const begin = (): void => { if (refused) refused = scenes.play(scene, true, true); };
  begin();
  const at = (between: number): number => Math.min(1, due + between * scenes.pace);
  return {
    hands: 'none', scenes,
    get asks() { const a = scenes.asks; return a ? { press: a.a.ask.button as Action, done: a.a.share, lasts: 1 - a.k } : null; },
    tick() {
      // (he may still be in the air as it begins: it waits until he stands, but not for ever)
      if (refused) { begin(); if (refused && (waits += M.tick) > 1.5) throw new Error(`${scene.id} does not begin: ${refused}`); return 'on'; }
      due += scenes.pace;
      if (third && scenes.main && g.drift.end !== undefined) {
        const part = scenes.main.t < T3.cut ? 0 : scenes.main.t < T3.ho ? 1 : 2; if (part !== where) { where = part; const [e, speed] = part ? WELL : COMES; const from = Math.round((g.drift.end - REAL) / PYLONS) * PYLONS + BETWEEN; g.drift.end = from + REAL; g.drift.gone = from + e; g.drift.speed = g.drift.to = part === 2 ? 1.5 : speed; }
      }
      while (due >= 1 - 1e-9 && scenes.main) { scenes.tick({ hands: handsOf(g.hand) }); due = Math.max(0, due - 1); }
      return scenes.main ? 'on' : 'done';
    },
    draw(dt, between) {
      if (!scenes.main) return;
      const k = at(between), acting: Map<string, ActorPose> = scenes.actors(k), shot = scenes.staged(k)?.i ?? -1, fresh = shot !== lately; lately = shot;
      const air = { x: 0.8, y: 0, z: -g.drift.speed * 1.2 };
      for (const [who, p] of here) { const a = acting.get(who); p.mesh.visible = !!a; if (!a) continue; if (who === 'ho') p.askew = nums.helmet; p.drawn = third; p.show(a, dt * scenes.pace, air, fresh); }
      if (props) { if (acting.get('hero')?.strike?.clip === 'c3 push' && acting.get('zhen')?.strike?.clip === 'c3 holds') meet(cast.get('hero')!.body, cast.get('zhen')!.body); props.draw(scenes.main.t, { x: 0, y: CABLE_CAR.roof, z: 0 }, [nums.sign1, nums.sign2, nums.sign3]); }
      const b = acting.get('bucket'); can.visible = !!b; if (b) { can.position.set(b.pos.x, b.pos.y + 0.16, b.pos.z); can.rotation.z = -b.pos.x / 0.16; }
    },
    lens(dt): Lens | null {
      if (!scenes.main) return null;
      const l = scenes.lens(dt * scenes.pace, g.camera.aspect, at(0)); return { eye: l.eye, look: l.look, roll: l.roll, fov: l.fov, near: l.near, hero: false };
    },
    skip() { if (scenes.main) scenes.stop('skip'); refused = null; },
    stop() { for (const [, p] of here) { p.let(); g.scene.remove(p.mesh); } g.scene.remove(can); props?.close(); },
  };
};

/** the valley (12 s), in his car and out of its window */
export { c1 } from './opening';
/** Zhen lands (14 s), on the roof of his car */
export const c2: Beat = film(() => c02(CABLE_CAR.hx, CABLE_CAR.roof));
/** the first defeat (28 s, and as long again as he waits with his answer): it begins as their blades lock, wherever that was, and ends in black */
export const c3: Beat = film(() => c03(CABLE_CAR.hx, CABLE_CAR.roof));
