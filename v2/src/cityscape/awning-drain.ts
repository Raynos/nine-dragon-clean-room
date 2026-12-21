import * as T from 'three/webgpu';
import type { Vec } from '../core/hook';
import { Geo, V3 } from '../look/geo';
import { BEAT, FALL, OUTLET, type PavingWater } from '../look/runoff';
import { Prop, type Site } from './foundry';
import gutter from './foundry/road-gutter.ndp?url&no-inline';
import grate from './foundry/road-drain.ndp?url&no-inline';
import hood from './foundry/road-cowl.ndp?url&no-inline';

const { x, y, z, floor, run } = OUTLET;
const LAGS = [0,.012,.029,.121];
// The strainer in the tin trough is 54 cm right of centre. The slotted
// iron lid is let into the stone, leaving a 21 mm rim above the street.
export const TROUGH: Site = [x-.54,2.607,z,0];
export const GRATE: Site = [x+run,floor+.021-.053,z,0];
export const EXHAUST: Site = [-98.613,2.334,-32.771,0];

export function drop(t: number) { return y - 4.905*t*t; }

export class AwningDrain {
  private readonly beads: T.InstancedMesh;
  private readonly pose = new T.Matrix4();

  constructor(parent: T.Group, paint: T.Material, mounts: Geo, props: Prop[], reach: number) {
    const tin = new Geo(), iron = new Geo(), fan = new Geo();
    tin.hex(0x7b827b).box(1.46,.146,.251,0,.089,0);
    for (const u of [-.515,0,.515]) tin.hex(0x337473).box(.052,.163,.287,u,.085,0);
    iron.hex(0x2e393a).box(.592,.048,.446,0,.024,0);
    for (let i=-5;i<=5;i++) iron.hex(0x151612).box(.022,.01,.38,i*.05,.047,0);
    fan.hex(0x75746c).box(1.04,.691,.431,0,.374,0);
    for (let i=0;i<3;i++) fan.hex(0x252720).box(.983,.039,.035,0,.214+i*.072,.224);
    props.push(
      new Prop(parent,'Zinc catchment',gutter,[TROUGH],reach+1,[tin.build(),paint]),
      new Prop(parent,'Street drain',grate,[GRATE],reach,[iron.build(),paint]),
      new Prop(parent,'Kitchen extractor',hood,[EXHAUST],reach+2,[fan.build(),paint]),
    );
    for (const u of [-.515,0,.515]) {
      const a = TROUGH[0]+u;
      mounts.hex(0x3e4b47).tube([V3(a,2.897,z-.173),V3(a,2.58,z-.181),V3(a,2.58,z+.176),V3(a,2.653,z+.176)],.019,5);
      mounts.hex(0xd0994f).cyl(.029,.029,.03,6,a,2.631,z+.149,'z');
    }
    mounts.hex(0x3c4b4a).cyl(.033,.058,.14,9,x,y,z);
    mounts.hex(0x92673c).cyl(.049,.049,.022,12,x,y,z);
    mounts.hex(0x191718).cyl(.031,.031,.009,10,x,y-.003,z);
    mounts.hex(0x100e0e).box(.623,.017,.474,x+run,floor+.002,z);
    // Short lead out of the same wall as the stove hood. Old cooking oil
    // collects on the bent seam, then streaks down the concrete.
    const [cx,cy] = EXHAUST;
    mounts.hex(0x363936).box(1.165,.826,.081,cx,cy+.401,-32.97);
    mounts.hex(0x786150).tube([V3(cx-.442,cy+.091,-32.742),V3(cx-.775,cy+.091,-32.742),
      V3(cx-.83,cy+.143,-32.742),V3(cx-.83,3.074,-32.742),V3(cx-.87,3.13,-32.742),V3(cx-1.697,3.13,-32.742)],.036,7);
    for (const u of [-.741,-.83]) mounts.hex(0x483e38).box(.062,.08,.32,cx+u,u<-.8?2.924:cy+.094,-32.866);
    const sparks = new Geo();
    sparks.hex(0xd7e9e4).sphere(1,0,0,0,6,4);
    const mat = new T.MeshBasicNodeMaterial({color:0x9bc5cd,transparent:true,opacity:.59,depthWrite:false});
    this.beads = new T.InstancedMesh(sparks.build(),mat,14);
    this.beads.name = 'Under the strainer';
    this.beads.visible = false;
    this.beads.boundingSphere = new T.Sphere(new T.Vector3(x,y*.5,z),1.39);
    parent.add(this.beads);
  }

  // Shares the counters' one contact layer. A line of individual runs
  // starts under the grease trap, heavier at the two welded corners.
  static residue(g: Geo) {
    const [cx,cy] = EXHAUST;
    const start = g.vertexCount, n = 58, m = 13;
    g.grid(n,m,(u,v,p) => p.set(cx+(u-.5)*1.304,cy+.087-(1-v)*1.2,-32.991));
    for (let i=0;i<=n;i++) {
      const u = i/n;
      const corner = Math.exp(-(((Math.abs(u-.5)-.337)*21)**2));
      const rag = .5+.5*Math.sin(93.45*i);
      const reach = .198+.39*corner+.333*rag**3+.231*corner*rag;
      for (let j=0;j<=m;j++) {
        const thread = Math.max(0,1-(1-j/m)/reach);
        g.col[4*(start+j*(n+1)+i)] = (.33+.21*corner+.19*rag)*thread**1.3*Math.min(1,i/4,(n-i)/4);
      }
    }
    const base = g.vertexCount;
    g.grid(12,10,(u,v,p) => p.set(x+run+(u-.5)*.873,floor+.008,z+(.5-v)*.737));
    for (let i=0;i<=12;i++) for (let j=0;j<=10;j++) {
      const edge = Math.max(0,Math.abs(i-6)*.0727-.287,Math.abs(j-5)*.0737-.219);
      g.col[4*(base+j*13+i)] = .72*Math.max(0,1-edge/.139)**2;
    }
  }

  update(eye: Vec, time: number, rain: number, water?: PavingWater) {
    const age = time % BEAT;
    if (water) water.gutter.set(rain, age/BEAT);
    this.beads.visible = rain > .01 && Math.hypot(eye.x-x,eye.z-z,eye.y-1.4)<12;
    if (!this.beads.visible) return;
    let n = 0;
    const width = .005 + .004*rain;
    // Half a flight between full drops. Small trailing beads break the
    // reflected highlight, then a low crown disperses from the last hit.
    for (let i=0;i<2;i++) for (let j=0;j<4;j++) {
      const t = age + i*BEAT - LAGS[j];
      if (t < 0 || t > FALL || (j > 1 && rain < .38)) continue;
      const r = width*(1-j*.164);
      this.beads.setMatrixAt(n++,this.pose.makeScale(r,r*(1+5.7*t),r)
        .setPosition(x+j*.003,drop(t),z-j*.004));
    }
    for (let i=0;i<6;i++) {
      const a = i*2.4, up = .63+.41*Math.sin(i*1.67);
      const h = (up-4.905*age)*age, r = .016+age*(.47+.24*Math.cos(i));
      if (h<=0) continue;
      this.beads.setMatrixAt(n++,this.pose.makeScale(.006,.01,.006)
        .setPosition(x+r*Math.sin(a),floor+h,z+r*Math.cos(a)));
    }
    this.beads.count = n;
    this.beads.instanceMatrix.needsUpdate = true;
  }
}
