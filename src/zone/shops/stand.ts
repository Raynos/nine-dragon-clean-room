// Somebody behind a counter of the open zone: a proper body with a finished head, there while he can be seen from where the hero is.
import * as THREE from 'three/webgpu';
import type { GangRole } from '../../hero/gang';
import type { Contact } from '../../hero/state';
import type { Outfit, RGB } from '../../hero/garments';
import { headed, Standing } from '../../one/standing';
import { partsOf } from '../../yard/parts';
import type { Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Zone } from '../open';
import { REACH } from './queue';

export interface Keeper { /** the mark he stands on (game.marks), the pin and the shop */ id: string; name: string; /** the button */ word: string; /** a finished head (src/faces/heads) */ head: string; role: GangRole; /** how near one has to come, over the counter (m) */ reach: number; /** whose voice (src/zone/aside/counters.ts) */ speaks?: string; /** he holds this out in both hands, level (its middle at the origin) */ tray?: () => THREE.Object3D }
const HAIR: RGB = [0.014, 0.012, 0.012];
export const HIDE: RGB = [0.1, 0.05, 0.028], SOOT: RGB = [0.05, 0.052, 0.058];
/** a working coat to the hip, and what goes over it */
export const plain = (coat: RGB, more: Partial<Outfit>): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * 0.6) as RGB, hem: 0.72, flare: 0.08, sleeve: 0.9, sash: null, belt: HIDE }, trousers: [0.04, 0.045, 0.06], boots: { col: [0.04, 0.03, 0.025], top: 1.2, sole: 0.016 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: HAIR, style: 'short' }, held: null, ...more });
/** made when he comes so near, and not drawn when he is further than this (m) */
const NEAR = 34, GONE = 42, L = new THREE.Vector3(), R = new THREE.Vector3();

/** one keeper: his body comes when somebody can see him, and goes when nobody can */
export class Stand {
  /** what is in his hands */ tray: THREE.Object3D | null = null;
  private body: Standing | null = null; private asked = false; private over = false;
  constructor(private readonly o: Zone, readonly k: Keeper, readonly mark: { at: { x: number; y: number; z: number }; facing: number }) {}
  private async comes(): Promise<void> {
    const { o, k, mark: { at, facing } } = this, parts = await partsOf(k.role, 'npc', true); if (this.over) return;
    const make = await Standing.making(o.game.scene, k.role, { ...at, facing }, { parts }); if (this.over) return;
    const s = make(), lit = (): void => o.game.light.edge?.on(s.body.group); s.looks = () => (o.near(at, 6) ? o.game.hero.pos : null); this.body = s; if (k.tray) { s.st.load = { how: 'front', heavy: 0, tired: 0 }; this.tray = k.tray(); s.body.group.add(this.tray); } lit(); await headed(s.body, k.head, false, false); if (!this.over) lit();
  }
  tick(dt: number): void { if (!this.asked && this.o.near(this.mark.at, NEAR)) { this.asked = true; void this.comes().catch((e: unknown) => { console.warn(`the ${this.k.id} does not come:`, e); }); } this.body?.tick(dt); }
  private fingers?: (left: THREE.Vector3, right: THREE.Vector3) => void;
  /** Borrow both hands for one demonstration. The callback sees the actual
   * grip sockets after the pose. Release restores the keeper at his post. */
  holds(facing: number, toward: Vec, grip: Contact, draw: (left: THREE.Vector3, right: THREE.Vector3) => void): (() => void) | null {
    const s = this.body;
    if (!s || this.fingers || this.tray) return null;
    const { looks, idle, pos } = s, { contact } = s.st;
    this.fingers = draw;
    s.goes(pos.x, pos.z, facing); s.looks = () => toward; s.st.contact = grip;
    return () => {
      if (this.fingers !== draw) return;
      this.fingers = undefined;
      s.looks = looks; s.idle = idle; s.st.contact = contact;
      s.goes(pos.x, pos.z, this.mark.facing);
    };
  }
  draw(dt: number): void {
    const { body, tray, fingers } = this; if (!body) return;
    const is = this.o.near(this.mark.at, GONE); body.body.group.visible = is; if (!is) return;
    body.idle = fingers ? null : this.o.game.camera; body.draw(dt);
    if (!tray && !fingers) return;
    const { gripL, gripR } = body.body.sockets;
    gripL.getWorldPosition(L); gripR.getWorldPosition(R);
    if (tray) body.body.group.worldToLocal(tray.position.lerpVectors(L, R, .5));
    fingers?.(L, R);
  }
  end(): void { this.over = true; this.body?.stop(); }
}

/** A counter: `at` is where one can press, `by` whoever serves there, `stand` their body if the place has nobody of its own */
export interface Counter { id: string; at: Vec; reach: number; by: Vec; stand: Stand | null; /** The resting place for a dish. */ shelf?: Mark; /** where the lens stands while he eats, if the place says so */ lens?: Vec; /** its other end, where one gets the same */ end?: Vec }
/** somebody of ours, if the place says that nobody of its own stands there */
export const ours = ({ ground }: Zone, id: string, who?: Keeper): Keeper | undefined => (ground.keepers?.includes(id) ? who : undefined);

/** A place names a counter in one of two ways. With `<id>-keeper`, `<id>` is where he stands and looks over it, and the other one is who serves. With a
 *  keeper of ours alone, `<id>` is that keeper's own place, and he comes as near as he can. Null: nobody serves here, so there is none.
 *  `<id>-end` is a second place to stand, where one comes upon the counter from its side and it would be silent.
 *  `<id>-lens`, on the floor, is for a post or a cloth that only the builder knows of, since it stops nobody and no ray */
export function counter(o: Zone, id: string, keeper?: Keeper): Counter | null {
  const named = (n: string): Mark | undefined => o.ground.spots?.[n] ?? o.game.marks[n], m = named(id), k = named(`${id}-keeper`), shelf = named(`${id}-shelf`), lens = named(`${id}-lens`)?.at, end = named(`${id}-end`)?.at, more = { ...(shelf && { shelf }), ...(lens && { lens }), ...(end && { end }) }; if (!m) return null;
  if (k) return { id, at: m.at, reach: REACH, by: k.at, stand: keeper ? new Stand(o, keeper, k) : null, ...more };
  return keeper ? { id, at: m.at, reach: keeper.reach, by: m.at, stand: new Stand(o, keeper, m), ...more } : null;
}
/** he turns to whoever serves, and the lens with him: the window opens over the shop, and not over whatever he came past */
export function faces({ game }: Zone, by: Vec): void { const p = game.hero.pos; game.hero.facing = Math.atan2(by.x - p.x, by.z - p.z); game.cam.yaw = game.hero.facing + Math.PI; game.cam.pitch = -0.1; game.cam.cut(); }
