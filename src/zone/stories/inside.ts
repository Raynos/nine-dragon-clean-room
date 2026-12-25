// A closed place of a story's own, inside a house one sees only from the street: solid and drawn only while he is in it, with one lamp. The way in and out
// goes under the dark (Zone.covered). Whoever leaves it some other way, or is put elsewhere, leaves it as it was: nothing of it stays in the city.
//
//   const room = new Inside(t, { solids, shows: [group], holds: (at) => boolean, lamp: () => ({ at, power, reach }) });
//   room.moves({ at, facing });  room.leaves({ at, facing });  room.on: he is in it    room.tick() each tick    room.stop() with the story
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import type { BoxCol } from '../../core/physics';
import { roundOf } from '../../look/light/round';
import type { Air, Burns } from '../city/indoors';
import { indoors } from '../city/now';
import type { InRoom } from '../../mmo/state';
import type { Tools } from './story';

/** (nothing in a story's room stops its lamps: the city's own sum would, for the room lies in a solid house) */ let open: Float32Array | null = null;
/** the one he is in: whoever goes from one straight into another leaves the first */ let last: Inside | null = null;
/** where the closed place he is in belongs, if it lies elsewhere (over Temple Street's roofs he read The Foundry) */ export const toldAt = (): Vec | null => last?.told ?? null;
export type Lamp = Omit<Burns, 'shade'>;
export interface InsideOf {
  solids: () => readonly BoxCol[]; /** what is drawn of it */ shows: readonly THREE.Object3D[]; /** that point is in it */ holds: (at: Vec) => boolean;
  /** the one lamp in it: where, how strong and how far (m) */ lamp: () => { at: Vec; power: number; reach: number; };
  /** In the city: four lamps at most that burn in here, lamp by lamp as in every room of a house (city/indoors.ts), 8 m far; the city itself isn't drawn then. The first one hangs within 15 m of every
   *  lens in here. Asked every tick. A room of 3 by 4 m has 7 in its middle */ burns?: () => readonly Lamp[]; /** the room lies in the open air, not in a house: the sun is put out in it, or it would shine through the walls */ sunless?: boolean; /** with `burns`: a sky and a sun of its own, for a hall that four lamps don't fill (city/indoors.ts) */ air?: () => Air;
  /** it lies somewhere in the city's box, and not where the story tells it: a spot in the street it belongs to, for the district's name */ told?: Vec;
  /** Where he goes out again by himself: the arrow leads there first, for whatever lies elsewhere (zone/open/road.ts). (In the clock of The Long Hour it pointed through the wall, and the tracker
   *  said "Jump, and hold: the umbrella"). Left out where the story itself takes him out */ door?: Vec;
  /** he has just come in, or gone: under the dark still */ turned?: (on: boolean) => void;
}
export class Inside {
  private body: ReturnType<Tools['o']['fight']['phys']['addStatic']> | null = null; /** he is on his way in or out */ busy = false; private readonly undo: () => void;
  private readonly room: InRoom | null;
  constructor(private readonly t: Tools, private readonly of: InsideOf) { this.undo = this.lights(); const { door, holds } = of; this.room = door ? { door, holds } : null; }
  get on(): boolean { return this.body !== null; } get told(): Vec | null { return this.of.told ?? null; }
  moves(to: { at: Vec; facing: number }, then?: () => void): void { this.goes(true, to, then); }
  leaves(to: { at: Vec; facing: number }, then?: () => void): void { this.goes(false, to, then); }
  private goes(on: boolean, to: { at: Vec; facing: number }, then?: () => void): void {
    const { o } = this.t; if (this.busy) return; this.busy = true; const work = (): void => { this.sets(on); o.game.put(to); };
    void (o.covered?.(work) ?? Promise.resolve(work())).finally(() => { this.busy = false; then?.(); });
  }
  private sets(on: boolean): void {
    const { phys } = this.t.o.fight; if (on === this.on) return; if (on) { if (last !== this) last?.sets(false); last = this; } else if (last === this) last = null; if (on) this.body = phys.addStatic([...this.of.solids()]); else { phys.world.removeRigidBody(this.body!); this.body = null; indoors(null); } this.burn();
    const { room, t: { o: { mmo } } } = this; if (room) { if (on) mmo.within = room; else if (mmo.within === room) mmo.within = null; }
    for (const g of this.of.shows) g.visible = on; (this.t.o.game.light as { indoors?: number }).indoors = on ? 1 : 0; this.of.turned?.(on);
  }
  /** (he fell and stood up elsewhere, or a script put him there) */
  tick(): void { if (this.on && !this.busy && !this.of.holds(this.t.o.game.hero.pos)) this.sets(false); this.burn(); }
  private burn(): void { const { burns } = this.of; if (!burns || !this.on) return; const shade = (open ??= roundOf(() => 9)); indoors(burns().map((l) => ({ ...l, shade })), this.of.sunless, this.of.air?.() ?? null); }
  /** It is the one lamp every place has, for the flash of his steel. It is set right before the picture is taken, after the fight has had it */
  private lights(): () => void {
    const { scene } = this.t.o.game, lamp = scene.children.find((c): c is THREE.PointLight => (c as THREE.PointLight).isPointLight === true); if (!lamp) return () => undefined;
    const was = scene.onBeforeRender, reach = lamp.distance; let lit = false;
    scene.onBeforeRender = (...a) => { was.apply(scene, a); if (!this.on) { if (lit) { lit = false; lamp.distance = reach; lamp.intensity = 0; } return; } lit = true; const l = this.of.lamp(); lamp.distance = l.reach; lamp.position.set(l.at.x, l.at.y, l.at.z); lamp.intensity = l.power; };
    return () => { scene.onBeforeRender = was; lamp.distance = reach; };
  }
  stop(): void { this.sets(false); this.undo(); }
}
