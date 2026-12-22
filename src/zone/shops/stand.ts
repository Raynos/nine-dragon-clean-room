// Somebody behind a counter of the open zone: a proper body with a finished head, there while he can be seen from where the hero is.
import * as THREE from 'three/webgpu';
import type { GangRole } from '../../hero/gang';
import type { Outfit, RGB } from '../../hero/garments';
import { headed, Standing } from '../../one/standing';
import { partsOf } from '../../yard/parts';
import type { Zone } from '../open';

export interface Keeper { /** the mark he stands on (game.marks), the pin and the shop */ id: string; name: string; /** the button */ word: string; /** a finished head (src/faces/heads) */ head: string; role: GangRole; /** how near one has to come, over the counter (m) */ reach: number; /** he holds this out in both hands, level (its middle at the origin) */ tray?: () => THREE.Object3D }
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
  constructor(private readonly o: Zone, private readonly k: Keeper, readonly mark: { at: { x: number; y: number; z: number }; facing: number }) {}
  private async comes(): Promise<void> {
    const { o, k, mark: { at, facing } } = this, parts = await partsOf(k.role, 'npc', true); if (this.over) return;
    const s = new Standing(o.game.scene, k.role, { ...at, facing }, { parts }), lit = (): void => o.game.light.edge?.on(s.body.group); s.looks = () => (o.near(at, 6) ? o.game.hero.pos : null); this.body = s; if (k.tray) { s.st.load = { how: 'front', heavy: 0, tired: 0 }; this.tray = k.tray(); s.body.group.add(this.tray); } lit(); await headed(s.body, k.head); if (!this.over) lit();
  }
  tick(dt: number): void { if (!this.asked && this.o.near(this.mark.at, NEAR)) { this.asked = true; void this.comes().catch((e: unknown) => { console.warn(`the ${this.k.id} does not come:`, e); }); } this.body?.tick(dt); }
  draw(dt: number): void { const { body } = this; if (!body) return; const is = this.o.near(this.mark.at, GONE); body.body.group.visible = is; if (!is) return; body.draw(dt); const { tray } = this, { gripL, gripR } = body.body.sockets; if (tray) { gripL.getWorldPosition(L); gripR.getWorldPosition(R); body.body.group.worldToLocal(tray.position.lerpVectors(L, R, 0.5)); } }
  /** he turns to the counter, and the lens with him: the window opens over the shop, and not over whatever he came past */
  faced(): void { const { game } = this.o, p = game.hero.pos, { at } = this.mark; game.hero.facing = Math.atan2(at.x - p.x, at.z - p.z); game.cam.yaw = game.hero.facing + Math.PI; game.cam.pitch = -0.1; game.cam.cut(); }
  end(): void { this.over = true; this.body?.stop(); }
}
