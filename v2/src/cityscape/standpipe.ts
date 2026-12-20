// A leak on the south face of the water tower. The arc starts inside the
// bronze mouth. Its speed and gravity also locate the wet grate in the paving.
import * as T from 'three/webgpu';
import { Geo, V3 } from '../look/geo';
import { attribute } from '../look/tsl';
import { TOWER } from '../places/stack/steps';
import type { Vec } from '../core/hook';
import { Prop, type Site } from './foundry';
import { footprints } from './footprints';
import spout from './foundry/steps-spout.ndp?url&no-inline';

const [x, z] = TOWER[2], floor = -20;
export const TAP: Site = [x, floor+.909, z+.276, 0, .96];
const lip = TAP[2]+.103, height = TAP[1]+.081, speed = .71, fall = .41, strike = floor+.019;
export const DRIP_TIME = (Math.sqrt(fall*fall + 2*9.81*(height-strike))-fall)/9.81;
export const DRAIN = lip + speed*DRIP_TIME;
export function runnel(t: number, p: T.Vector3) {
  return p.set(x,height-fall*t-4.905*t*t,lip+speed*t);
}

export class Standpipe {
  readonly model: Prop;
  private readonly drops = new T.Group();
  private readonly bead: T.Mesh;
  private readonly ripple: T.Mesh;

  constructor(parent: T.Group, paint: T.Material, reach: number) {
    const low = new Geo();
    low.hex(0x2e6d62).cyl(.144,.117,.083,10,0,.146,-.144,'z');
    low.hex(0x427f70).tube([V3(0,.155,-.083),V3(0,.119,.072),V3(0,.081,.122)],.05,7);
    this.model = new Prop(parent,'Cistern outlet',spout,[TAP],reach,[low.build(),paint]);

    const g = new Geo();
    g.at(x,floor,DRAIN);
    g.hex(0x323c3b).box(.436,.016,.586,0,.003,0);
    g.hex(0x091613).box(.374,.008,.516,0,.011,0);
    for (const side of [-1,1]) {
      g.hex(0x56605b).box(.031,.018,.57,side*.195,.01,0);
      for (const end of [-1,1]) g.hex(0x937e5c).cyl(.011,.011,.006,6,side*.195,.018,end*.236);
    }
    for (let n=-5; n<=5; n++) {
      g.hex(n%3===0 ? 0x324140 : 0x3f5051).box(.367,.009,.021,0,.016,n*.047);
      g.hex(0x809b9a).box(.206,.003,.004,.042*Math.sin(n),.021,n*.047-.008);
    }
    g.pop();
    // Damp collar below the coupling. Narrow mineral trails follow the post.
    for (let i=-4;i<=4;i++) {
      const h = .127+.108*Math.cos(i*5.37);
      g.hex(i%2 ? 0x325855 : 0x49655a).box(.009,h,.005,x+i*.019,TAP[1]+.059-h*.5,z+.146);
    }
    // The source ends in a pale flat cap. Recess a dark opening, tilted
    // toward the drain. The stream narrows as it accelerates and breaks up.
    g.at(x,height+.002,lip+.016,0,.515);
    g.hex(0x0c2526).cyl(.036,.038,.014,14,0,0,-.005,'z');
    g.pop();
    const water = new Geo();
    water.grid(8,24,(u,v,p) => {
      const t = v*DRIP_TIME, radius = .013 / Math.sqrt(1+4*v);
      const a = 2*Math.PI*u, drop = fall+9.81*t;
      const r = radius*Math.sin(a)/Math.hypot(speed,drop);
      runnel(t,p);
      p.x += radius*Math.cos(a);
      p.y += speed*r;
      p.z += drop*r;
    });
    // Thin glints along the round surface, with gaps towards the bottom.
    for (let i=0;i<water.vertexCount;i++) {
      const w = i%9, v = Math.floor(i/9)/24, hit = w===1 || w===5 || w===7;
      const a = (hit ? .83 : .36)*(1-.44*v)*(.88+.12*Math.cos(35*v));
      water.col[4*i] = hit ? .68 : .056;
      water.col[4*i+1] = hit ? .89 : .236;
      water.col[4*i+2] = hit ? .92 : .264;
      water.col[4*i+3] = a;
    }
    const skin = new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,side:T.DoubleSide});
    const c = attribute('aCol','vec4');
    skin.colorNode = c.rgb;
    skin.opacityNode = c.w;
    this.drops.add(new T.Mesh(water.build(),skin));
    this.drops.add(new T.Mesh(g.build(),paint), footprints([[x,floor,DRAIN,.61,.78,.84]]));
    const flash = new Geo(), wave = new Geo();
    flash.hex(0xdfe6e4).sphere(.008,0,0,0,6,5,2.27);
    wave.hex(0xbed2c8).lathe([[.90,0],[1,.003],[1.02,0]],16);
    this.bead = new T.Mesh(flash.build(),paint);
    this.ripple = new T.Mesh(wave.build(),paint);
    this.ripple.position.set(x,floor+.025,DRAIN);
    this.drops.add(this.bead,this.ripple);
    parent.add(this.drops);
  }

  update(eye: Vec, time: number) {
    this.model.update(eye,time);
    this.drops.visible = Math.abs(eye.x-x)<19 && Math.abs(eye.z-z)<19 && Math.abs(eye.y-floor)<10;
    if (!this.drops.visible) return;
    const t = time % DRIP_TIME;
    runnel(t,this.bead.position);
    const r = .012 + .297*t;
    this.ripple.scale.set(r,1-t/DRIP_TIME,r);
    this.ripple.visible = t < DRIP_TIME*.87;
  }
}
