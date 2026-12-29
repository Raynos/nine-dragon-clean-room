import { Vector3, type Group } from 'three/webgpu';
import type { Vec } from '../../core/hook';
import type { Bend } from '../../crowd/poses';
import type { Live } from '../../crowd/view';
import type { RGB } from '../../town/clothes';
import { stands } from '../city/now';
import type { Zone } from '../open';
import { brings } from '../people';
import type { Props } from '../stories/props';
import { load, trolley } from './cargo';
import { progress, type Goods, type Hand, type Line } from './timetable';

const dye: Record<Goods, RGB> = {
  breakfast:[.54,.118,.05], bedding:[.055,.15,.44], light:[.082,.28,.21],
  materials:[.27,.112,.074], wind:[.62,.29,.056],
};
const voices = ['shop','tiles','skewer','porter','bun','granny'] as const;
const index = (id: string) => Array.from(id).reduce((n,c)=>(n*31+c.charCodeAt(0))%6569,1543);
export function local(line: Line, name: string, child = false): Live {
  const seed = index(name) + 27000;
  return {
    who: { id: 'supply/' + name, role:'watcher', voice: voices[seed%voices.length], seed, pace:0,
      stops:[], walks:[], ...(child ? { kind:'child' as const } : {}) },
    pos:{x:0,y:0,z:0}, vel:{x:0,y:0,z:0}, facing:0, doing:'stand', look:null, far:0, idle:true,
    act:null, job:null, pose:null, holds:[], wears:{coat:dye[line.id],trim:[.8,.63,.29],legs:[.07,.063,.051]},
  };
}
const move = (who: Live, at: Vec, yaw:number, dt:number) => {
  const p = who.pos, v = who.vel, dx = at.x-p.x, dz = at.z-p.z;
  const walking = dt > 0 && Math.hypot(dx,dz)/dt < 5;
  v.x = walking ? dx/dt : 0;
  v.z = walking ? dz/dt : 0;
  who.doing = Math.hypot(v.x,v.z) > .1 ? 'walk' : 'stand';
  const diff = yaw - who.facing;
  who.facing += Math.atan2(Math.sin(diff),Math.cos(diff)) * (walking ? 1-Math.exp(-dt*11) : 1);
  p.x = at.x; p.y = at.y + .025; p.z = at.z;
};
export const put = (g: Group, p: Vec, yaw: number, y = 0, z = 0, x = 0) => {
  g.visible = true;
  g.position.set(p.x + z*Math.sin(yaw) + x*Math.cos(yaw),p.y+y,p.z+z*Math.cos(yaw)-x*Math.sin(yaw));
  g.rotation.y = yaw;
};
const spans: Record<Goods,number> = { breakfast:.146, bedding:.195, light:.18, materials:.155, wind:.21 };
const grip = new Vector3(), elbow = new Vector3();

/** Both hands curl around the crosspieces at either end of the turning shelf. */
export const liftShelf: Bend = d => {
  for (const side of ['L', 'R'] as const) {
    const out = side === 'L' ? 1 : -1;
    d.reach('arm' + side, 'fore' + side, 'hand' + side,
      grip.set(.174 * out, .866, .314), elbow.set(.56 * out, -.8, -.24));
  }
};

export class Carrier {
  private readonly hand: Live;
  private readonly live: Live[];
  private readonly loaded: Group;
  private readonly empty: Group;
  private readonly cart?: Group;
  private readonly leave: () => void;
  private high = .93;
  private readonly bend: Bend = d => {
    const half = spans[this.line.id];
    for (const side of ['L','R'] as const) {
      const out = side === 'L' ? 1 : -1;
      d.reach('arm'+side,'fore'+side,'hand'+side,grip.set(half*out,this.high,.348),elbow.set(.5*out,-1,-.22));
    }
  };
  constructor(private readonly o: Zone, private readonly line: Line, private readonly run: Hand, props: Props) {
    this.hand = local(line,run.id);
    this.live = [this.hand];
    this.loaded = props.add(s=>load(s,line.id,false));
    this.empty = props.add(s=>load(s,line.id,true));
    if (line.id === 'light') this.cart = props.add(trolley);
    const self = this;
    this.leave = brings(o.game.scene, { get on(){return self.owner;}, box:run.box, wakes:41, mute:true, now:()=>self.live });
  }
  private get owner(): string {
    const { id,district } = this.run, { x,z } = this.hand.pos;
    if (id === 'well' && x > 52) return 'meal-rail';
    if (id === 'hoist' && z > 173) return x > -217 ? 'rope-street' : 'porters-row';
    return district;
  }
  tick(now: number, dt: number): void {
    const f = progress(this.line, this.run, now), who = this.hand;
    move(who,f.at,f.yaw,dt);
    const near = this.o.near(who.pos,34) && stands(this.owner);
    this.live.length = 0;
    this.loaded.visible = this.empty.visible = false;
    if (this.cart) this.cart.visible = false;
    if (!near) return;
    this.live.push(who);
    who.pose = f.carrying || this.cart ? this.bend : f.walk ? null : (Math.sin(now*.47+who.who.seed)>.61 ? 'over' : 'listen');
    const g = f.back ? this.empty : this.loaded;
    const swing = f.walk ? Math.sin(now*9.4+who.who.seed)*.015 : 0;
    if (this.cart) {
      // Keep the axle on the deck. The hands press on the crossbar.
      this.high = .872;
      put(this.cart,who.pos,who.facing,-.021,.86);
      if (f.carrying) put(g,who.pos,who.facing,.274+(1-f.lift)*.24,.87);
    } else if (f.carrying) {
      this.high = .718 + f.lift*.258 + swing;
      put(g,who.pos,who.facing,this.high-.08,.371);
      g.rotation.z = swing*.76;
    }
  }
  stop(): void { this.leave(); }
}
