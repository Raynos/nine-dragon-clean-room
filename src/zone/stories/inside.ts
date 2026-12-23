// A closed place of a story's own, inside a house one sees only from the street: solid and drawn only while he is in it, with one lamp. The way in and out
// goes under the dark (Zone.covered). Whoever leaves it some other way, or is put elsewhere, leaves it as it was: nothing of it stays in the city.
//
//   const room = new Inside(t, { solids, shows: [group], holds: (at) => boolean, lamp: () => ({ at, power, reach }) });
//   room.moves({ at, facing });  room.leaves({ at, facing });  room.on: he is in it    room.tick() each tick    room.stop() with the story
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import type { BoxCol } from '../../core/physics';
import type { Tools } from './story';

export interface InsideOf {
  solids: () => readonly BoxCol[]; /** what is drawn of it */ shows: readonly THREE.Object3D[]; /** that point is in it */ holds: (at: Vec) => boolean;
  /** the one lamp in it: where, how strong and how far (m) */ lamp: () => { at: Vec; power: number; reach: number };
  /** he has just come in, or gone: under the dark still */ turned?: (on: boolean) => void;
}
export class Inside {
  private body: ReturnType<Tools['o']['fight']['phys']['addStatic']> | null = null; /** he is on his way in or out */ busy = false; private readonly undo: () => void;
  constructor(private readonly t: Tools, private readonly of: InsideOf) { this.undo = this.lights(); }
  get on(): boolean { return this.body !== null; }
  moves(to: { at: Vec; facing: number }, then?: () => void): void { this.goes(true, to, then); }
  leaves(to: { at: Vec; facing: number }, then?: () => void): void { this.goes(false, to, then); }
  private goes(on: boolean, to: { at: Vec; facing: number }, then?: () => void): void {
    const { o } = this.t; if (this.busy) return; this.busy = true; const work = (): void => { this.sets(on); o.game.put(to); };
    void (o.covered?.(work) ?? Promise.resolve(work())).finally(() => { this.busy = false; then?.(); });
  }
  private sets(on: boolean): void {
    const { phys } = this.t.o.fight; if (on === this.on) return; if (on) this.body = phys.addStatic([...this.of.solids()]); else { phys.world.removeRigidBody(this.body!); this.body = null; }
    for (const g of this.of.shows) g.visible = on; (this.t.o.game.light as { indoors?: number }).indoors = on ? 1 : 0; this.of.turned?.(on);
  }
  /** (he fell and stood up elsewhere, or a script put him there) */
  tick(): void { if (this.on && !this.busy && !this.of.holds(this.t.o.game.hero.pos)) this.sets(false); }
  /** It is the one lamp every place has, for the flash of his steel. It is set right before the picture is taken, after the fight has had it */
  private lights(): () => void {
    const { scene } = this.t.o.game, lamp = scene.children.find((c): c is THREE.PointLight => (c as THREE.PointLight).isPointLight === true); if (!lamp) return () => undefined;
    const was = scene.onBeforeRender, reach = lamp.distance; let lit = false;
    scene.onBeforeRender = (...a) => { was.apply(scene, a); if (!this.on) { if (lit) { lit = false; lamp.distance = reach; lamp.intensity = 0; } return; } lit = true; const l = this.of.lamp(); lamp.distance = l.reach; lamp.position.set(l.at.x, l.at.y, l.at.z); lamp.intensity = l.power; };
    return () => { scene.onBeforeRender = was; lamp.distance = reach; };
  }
  stop(): void { this.sets(false); this.undo(); }
}
