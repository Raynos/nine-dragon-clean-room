import { Vector3 } from 'three/webgpu';
import type { Object3D } from 'three/webgpu';
import type { Vec } from '../../core/hook';
import type { Mark } from '../../../pages/one/types';
import { clamp, lerp, smooth } from '../../core/rng';
import type { Hero } from '../../hero/hero';
import type { Broth } from './broth';
import type { Pastry } from './pastry';
import type { ContactPoint, HeroState } from '../../hero/state';
import { ACTIONS } from '../../hero/anim/clips';
import { M } from '../../metrics';

/** Seconds. The shop used to borrow and rewind the cough clip three times.
 * Keep the skip and recovery times. Each mouthful now has its own pace. */
export const MEAL = 4.6;
const TAKES = .82, RETURNS = 3.91;
const DIPS = [1.39,2.33,3.34] as const;

export class Serving {
  private readonly origin: Vector3;
  private readonly mouth = new Vector3();
  private readonly centre = new Vector3();
  private readonly facing: number;
  private readonly sin: number;
  private readonly cos: number;
  private readonly blade: boolean;
  private readonly scale: number;
  private pitch = 0;
  private rest = { x:-.049, y:1.05, z:.401 };
  private supported = false;
  private held = false;
  private eaten = 0;
  private drawn = 0;
  private elapsed = 0;

  constructor(private readonly him: Hero, feet: Vec, private readonly cook: Vec,
    private readonly food: Object3D, private readonly broth?: Broth, shelf?: Mark,
    private readonly pastry?: Pastry) {
    this.origin = new Vector3(feet.x, feet.y-M.bodySkin, feet.z);
    this.facing = Math.atan2(cook.x-feet.x,cook.z-feet.z);
    this.sin = Math.sin(this.facing);
    this.cos = Math.cos(this.facing);
    this.scale = him.body.s;
    this.blade = him.anim.swordInHand;
    if (shelf && !pastry) {
      // Slide the pickup along the counter within the two uprights.
      // Outside arm's reach the dish still arrives in his hands.
      const { at, facing } = shelf, tx = Math.cos(facing), tz = -Math.sin(facing);
      const dx0 = feet.x-at.x, dz0 = feet.z-at.z;
      const across = this.cos*tx-this.sin*tz;
      if (Math.abs(across)<.04) return;
      const reach = (dx0*tz-dz0*tx) / across;
      const u = clamp((dx0+reach*this.sin)*tx+(dz0+reach*this.cos)*tz,-.45,.45);
      const dx = at.x + u*tx - feet.x, dz = at.z + u*tz - feet.z;
      const x = (dx*this.cos-dz*this.sin)/this.scale;
      const y = (at.y-this.origin.y)/this.scale;
      const z = (dx*this.sin+dz*this.cos)/this.scale;
      if (Math.abs(x)<.095 && y>.98 && y<1.15 && z>.26 && z+.53*Math.abs(x)<.725) {
        this.rest = {x,y,z};
        this.supported = true;
      }
    }
  }

  body(t: number): HeroState {
    const { facing, origin:p, scale, pastry, cos:c, sin:s } = this;
    const bowl = !pastry;
    const weight = smooth(.355,TAKES,t) * (1-smooth(RETURNS,4.33,t));
    // A longer reach starts with an earlier release of his last sip.
    const extra = .038*smooth(.62,.725,this.rest.z);
    const lift = smooth(TAKES,1.21+extra,t) * (1-smooth(3.53-extra,RETURNS,t));
    const fill = DIPS.reduce((sum,at)=>sum+smooth(at-.08,at+.135,t),0);
    let sip=0, swallow=0, next=0;
    this.eaten=0;
    for (const at of DIPS) {
      if(t>=at-.062) this.eaten++;
      if(t>=at+.464) next++;
      sip += smooth(at-.435,at-.083,t) * (1-smooth(at+.125,at+.492,t));
      swallow += smooth(at+.07,at+.185,t) * (1-smooth(at+.185,at+.33,t));
    }
    this.elapsed = t;
    this.held = t>=TAKES && t<RETURNS;
    this.pitch = this.broth?.tip(sip,fill) ?? (bowl ? .17 : -.171)*sip;
    this.him.mouth(this.mouth);
    // The near rim turns about the lower lip. Its height falls as the
    // far side tips up and the level inside drops.
    const co=Math.cos(this.pitch), si=Math.sin(this.pitch);
    // Reposition only between lifts, while the bread is clear of his face.
    const height=pastry?.height ?? .066, radius=pastry?.radius(next) ?? .068;
    const rise=co*height-si*radius, front=si*height+co*radius;
    const from=this.rest;
    // Fold through the hips during the reach. Both palms must meet the
    // low counter even when the last walking step ends a little short.
    const lean=clamp((from.z-.39)*2.25+Math.abs(from.x)*.58,0,.72)*(1-lift);
    const x=lerp(from.x,-.043,lift), y=lerp(from.y,1.24,lift), z=lerp(from.z,.33,lift);
    const here=this.centre.set(p.x+(c*x+s*z)*scale,p.y+y*scale,p.z+(c*z-s*x)*scale);
    here.x=lerp(here.x,this.mouth.x+front*s*scale,sip);
    here.y=lerp(here.y,this.mouth.y-(rise+(bowl ? .002 : .0057))*scale,sip);
    here.z=lerp(here.z,this.mouth.z+front*c*scale,sip);
    const palm = (side: number): ContactPoint => {
      const ax=bowl?side*.041:0, ay=bowl ? .009:.006, az=pastry?.grip ?? -.013;
      const dy=co*ay+si*az,dz=co*az-si*ay;
      const turn=(x:number,y:number,z:number):[number,number,number]=>[x*c+z*s,y,z*c-x*s];
      // The spare hand follows below the lower lip. It stays level
      // while the bread turns, ready to catch falling flakes.
      if (pastry && side>0) {
        const across=.093-.031*sip;
        const reach=.018+.062*sip;
        return {
          x:here.x+(across*c+reach*s)*scale,
          y:here.y-(.079+.037*sip-.012*swallow)*scale,
          z:here.z+(reach*c-across*s)*scale,
          palm:{ fingers:turn(-.89,.118,.32), back:turn(-.124,-.94,.17) },
          elbow:turn(.65,-.61,-.38), curl:.16+.08*swallow,
        };
      }
      return {
        x:here.x+(ax*c+dz*s)*scale, y:here.y+dy*scale, z:here.z+(dz*c-ax*s)*scale,
        palm:{
          fingers:turn(-side*.49,.18+.44*sip,.84-.48*sip),
          back:turn(side*.59,-.69,-.07),
        },
        elbow:turn(side*.48,-.81,-.12), curl:bowl ? .34:.51,
      };
    };
    const draw = MEAL-ACTIONS.draw.dur;
    return {
      pos:p, facing, vel:{x:0,y:0,z:0}, grounded:true, mode:'move', armed:false,
      action:!this.blade ? null : t<ACTIONS.sheathe.dur ? {name:'sheathe',t} : t>=draw ? {name:'draw',t:t-draw} : null,
      contact:weight>0 ? {
        weight, steady:.94, lean, bow:.077+.065*sip, tilt:.09-.175*sip-.04*swallow,
        right:palm(-1), left:palm(1),
      }:undefined,
      lookAt:lift>.01 ? null : { x:this.cook.x,y:this.cook.y+1.51,z:this.cook.z },
      face:{jaw:(bowl ? .095:.18)*sip,round:(bowl ? .32:.18)*sip,press:.31*swallow,
        squint:.29*sip,shut:.34*swallow,smile:.24*smooth(3.46,3.99,t)},
    };
  }

  carry(sound: (id:string, at:Vec)=>void): void {
    const { food } = this;
    const present = this.held || this.supported;
    food.visible=present && (!this.pastry || this.eaten<DIPS.length);
    // The last bite still has a sound. No empty draw call should reach WebGPU.
    if (!present) return;
    if (food.visible) this.pastry?.eat(this.eaten);
    food.rotation.set(-this.pitch,this.facing,0,'YXZ');
    food.position.copy(this.centre);
    // Sample once after the visible pose. A skip or a suspended tab must
    // not play a backlog of three mouthfuls at once.
    const t = this.elapsed, last = this.drawn;
    this.drawn = t;
    if (t<=last || t-last>.28) return;
    if (this.supported) {
      if (last<TAKES && t>=TAKES) sound('dish-lift',this.centre.clone());
      if (last<RETURNS && t>=RETURNS) sound('dish-down',this.centre.clone());
    }
    if (this.held) for (const at of DIPS) {
      if (last<at-.062 && t>=at-.062) sound(this.broth?'sip':'bite',this.him.mouth());
    }
  }
}
