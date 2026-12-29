import { Object3D, type Group } from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { hairOf } from '../../hero/cuts';
import type { Outfit } from '../../hero/garments';
import type { RGB } from '../../look/things/make';
import type { Standing } from '../../one/standing';
import type { Zone } from '../open';
import { LampsHeld } from '../people';
import { Cast } from '../stories/cast';
import type { Role } from '../stories/story';
import type { Warm } from '../warm';
import { cable, knot, market, point, quay, road, sites, type NewCause } from './sites';
import { distance } from './work';
import type { LoadKit } from './load-kit';
import { Loads } from './loads';
import { relay } from './load-route';

const coat: Record<NewCause, RGB> = {
  'last-boat-up': [0.035, 0.17, 0.18], 'lamp-line': [0.18, 0.12, 0.06], 'the-knot': [0.31, 0.045, 0.025],
  payday: [0.055, 0.075, 0.13], runaway: [0.08, 0.12, 0.17], blackout: [0.32, 0.16, 0.05],
};
export function worker(id: NewCause, other: boolean): Role {
  const col = other ? [0.065, 0.1, 0.087] as RGB : coat[id], newCoat = id === 'payday';
  return { seed: 5310 + Object.keys(coat).indexOf(id) * 61 + (other ? 39 : 0),
    params: { height: other ? 1.69 : 1.6, build: other ? 0.13 : -0.08, sex: other || newCoat ? 0 : 1, age: other ? 47 : 31, skin: 0.48 },
    outfit: { coat: { col, trim: newCoat ? [0.53, 0.35, 0.085] : [0.16, 0.09, 0.05], hem: newCoat ? 1.1 : 0.72, flare: 0.06,
      sleeve: newCoat ? 1.8 : 1.35, sash: null, belt: null },
      trousers: [0.055, 0.04, 0.032], boots: { col: [0.033, 0.03, 0.025], top: 1.2, sole: 0.017 },
      bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: hairOf(other || newCoat ? 'fringe' : 'knot'), held: null } as Outfit };
}
const follow = (id: NewCause, i: number, second: boolean): Vec => {
  const n = second ? 1 : 0;
  switch (id) {
    case 'last-boat-up': return quay([-82, -93, -105, -93, -82, -93][i] ?? -93, 12.5 + n * 1.15);
    case 'lamp-line': return sites[id][Math.max(0, Math.min(6, i - n))]!.at;
    case 'the-knot': return [knot(-174.45, -114), knot(-174.35, -110), knot(-174.85, -104), knot(-175.8, -98)][Math.max(0, Math.min(3, i - n))]!;
    case 'payday': return second ? road(-135 + i * 1.1, -1.35) : cable(174.4 + i * 1.5, -125);
    case 'runaway': return second ? point(139 + Math.min(2, i * .55), 422.95, -112) : point(135 + Math.min(1, i * .35), 422.95, -116);
    case 'blackout': return second ? market(-4.5, -5.35 + Math.min(i, 2) * 0.35) : market(-1.4 + Math.min(i, 3), -1.55);
  }
};
// Cast draws before this extra. Read the grip after the pose, then hang the
// wire vertically under it. A far walker has no live socket, only a facing.
export class HandLamp {
  private raised = false;
  private prior: Standing['bears'] = null;
  private readonly bail = new Object3D();
  private readonly glow: LampsHeld;
  constructor(private o: Zone, private who: Standing, private lamp: Group, private key: string) {
    // emptyHands closes a fist on a socket child named held. Only the grip
    // follows the wrist's rotation. The weighted lantern always hangs below.
    this.bail.name = 'held';
    this.glow = new LampsHeld(o.game.scene);
    o.game.extras.add(this);
  }
  hold(): void {
    if (this.raised) { this.lamp.visible = true; return; }
    this.prior = this.who.bears; this.who.bears = 'reaches';
    this.who.body.sockets.gripR.add(this.bail);
    this.raised = this.lamp.visible = true;
  }
  draw(): void {
    const {lamp,who,glow} = this;
    if (!this.raised) return;
    const p = lamp.position, {facing,pos,body} = who;
    if (body.group.visible) this.bail.getWorldPosition(p);
    else {
      const c = Math.cos(facing), s = Math.sin(facing);
      p.set(pos.x+.44*s-.06*c, pos.y+1.22, pos.z+.44*c+.06*s);
    }
    p.y -= .52;
    lamp.rotation.y = facing+Math.PI/2;
    glow.at(this.key,p.x,p.y+.23,p.z);
    glow.told();
  }
  lower(): void {
    if (this.raised && this.who.bears==='reaches') this.who.bears = this.prior;
    this.bail.removeFromParent();
    this.raised = this.lamp.visible = false; this.glow.told();
  }
  stop(): void { this.lower(); this.o.game.extras.delete(this); }
}

/** The two people on the job advance one safe segment at a time. */
export class Crew {
  private readonly cast: Cast;
  private hand?: HandLamp;
  private loads?: Loads;
  private index = [0, 0];
  private active = false;
  private request = 0;
  constructor(private o: Zone, private id: NewCause, private porters = false) {
    this.cast = new Cast(o.game);
  }
  private by = (i: number, n: number): Vec => this.porters
    ? point(-236.45 - Math.min(4, i) * 1.42, 250.05, 177.86 + n * 1.72)
    : follow(this.id, i, !!n);
  async prepare(warm: Warm, lamp?: Group, kit?: LoadKit): Promise<void> {
    for (const n of [0, 1]) {
      const name = this.id + n;
      await this.cast.makes(name, worker(this.id, !!n), async () => {});
      warm.adds(this.cast.get(name).body.group);
    }
    if (lamp) this.hand = new HandLamp(this.o,this.cast.get(this.id+0),lamp,'public-'+this.id);
    if (kit && this.hand) this.loads=new Loads(this.o,this.porters,this.cast.get(this.id+0),this.cast.get(this.id+1),this.hand,kit);
  }
  place(i: number): void {
    this.active = true; this.request = i; this.index = [i, i];
    if (this.loads) {
      const lane=relay(this.porters);
      for(const n of [0,1]) this.cast.put(this.id+n,{...lane.at(0,n ? .55 : -.55),facing:lane.facing});
      return;
    }
    for (const n of [0, 1]) {
      const a = this.by(i, n), b = this.by(i + 1, n);
      this.cast.put(this.id + n, { ...a, facing: Math.atan2(b.x - a.x, b.z - a.z) });
    }
  }
  move(to: number, dt=0, both=false): void {
    if (!this.active) this.place(to);
    if (this.loads) { this.loads.move(dt,both); return; }
    this.request = to;
    for (const n of [0, 1]) {
      const body = this.cast.get(this.id + n), i = this.index[n]!;
      if (i !== this.request && distance(body.pos, this.by(i, n)) < 0.85) {
        const next = this.index[n] = i + Math.sign(this.request - i);
        const at = this.by(next, n), dest = this.by(next + 1, n);
        body.goes(at.x, at.z, Math.atan2(dest.x - at.x, dest.z - at.z), n ? 1.55 : 1.82);
      }
    }
    this.hand?.hold();
  }
  hide(): void { this.cast.hide(this.id + 0, this.id + 1); this.active = false; this.loads?.hide(); this.hand?.lower(); }
  stop(): void { this.loads?.stop(); this.hand?.stop(); this.cast.stop(); }
}
