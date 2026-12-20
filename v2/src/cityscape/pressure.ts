// Borrowed Heat. The painted band occupies the same part of the dial
// that the valve controller accepts. Wheels, needles and latches use
// the controller's values even on the very first frame after a reload.
import * as THREE from 'three/webgpu';
import type { Heat, Surge } from '../chapter/heat';
import { Geo, S, V3 } from '../look/geo';
import { abs, attribute, float, step, uniform } from '../look/tsl';
import { HEAT } from '../places/stack/heat';
import { HEAT_GEAR } from '../places/stack/vein';
import { AMBER, BOTH, CIRCLE, JADE, LINEN, OXIDE, STEEL } from './hoist';
import { legends } from './plates';

const BRASS = 0xb48645, INK = 0x282e30, RED = 0xbd311a, PI = Math.PI;
export type HeatState = Heat['state'];
export type SurgeState = Surge['state'];
export type OpenVents = ReadonlyArray<{on:boolean}>;
const turn = (needle: number) => (needle - .5) * 4.377;

export function wheel(g: Geo, r: number, colour: number, spokes = 6) {
  g.hex(colour).tube(Array.from({length: 25}, (_, i) =>
    V3(r * Math.cos(i * CIRCLE/24), r * Math.sin(i * CIRCLE/24), 0)),r*.102,7);
  for (let j=0; j<spokes; j++) {
    g.at(0,0,0,0,0,j*CIRCLE/spokes);
    g.hex(colour).post(r*.132,r,r*.101);
    g.hex(BRASS).box(r*.191,r*.214,r*.16,0,r*.819);
    g.pop();
  }
  g.hex(BRASS).cyl(r*.263,r*.257,r*.491,9,0,0,-r*.304,'z');
  g.hex(STEEL).cyl(r*.141,r*.141,r*.16,6,0,0,r*.153,'z');
}

function manometer(g: Geo, mark: number | undefined, phone: boolean) {
  g.hex(INK).cyl(.334,.323,.154,18,0,1.496,.076,'z');
  g.hex(BRASS).cyl(.329,.32,.032,20,0,1.496,.223,'z');
  g.hex(LINEN).cyl(.296,.296,.023,19,0,1.496,.254,'z');
  if (mark !== undefined) {
    g.surf(S.emissive).color(.024,.714,.283).grid(14,1,(u,v,o) => {
      const a = turn(mark + (u - .5) * .32), r = .153 + v*.119;
      o.set(r*Math.sin(a),1.496+r*Math.cos(a),.279);
    },.316,.131,true).surf(S.concrete);
  }
  const n = phone ? 12 : 24;
  for (let j = 0; j <= n; j++) {
    const major = j % (n / 6) === 0;
    g.at(0,1.496,0,0,0,-turn(j/n));
    g.hex(j===n ? RED : INK).box(major ? .018:.008,major ? .071:.024,.009,0,major ? .225:.249,.283);
    g.pop();
  }
  g.hex(INK).box(.192,.037,.012,0,1.358,.281);
}

function shutter() {
  const g = new Geo();
  for (const { x,y,z } of HEAT.gates) {
    g.at(x,y,z);
    for (let j = -5; j <= 5; j++) g.hex(STEEL).post(.139,2.047,.069,0,0,j*.193);
    for (const h of [.114,.949,1.858]) g.hex(OXIDE).box(.179,.136,2.05,0,h,0);
    for (let j = -3; j <= 3; j++) g.hex(j%2 ? INK : AMBER).box(.213,.198,.293,0,1.17,j*.293);
    g.hex(BRASS).box(.23,.427,.318,0,.963,0);
    g.pop();
  }
  return g.build();
}

function signals() {
  const m = new THREE.MeshBasicNodeMaterial(), c = attribute('aCol','vec4');
  const values = Array.from({length:12}, () => uniform(0));
  m.colorNode = c.rgb.mul(values.reduce((on,v,i) => on.add(v.mul(float(1).sub(step(.4,abs(c.w.sub(i)))))),float(.049)));
  return { values, m };
}

const titles = [
  ['總掣','Supply'], ['回水','Family return'], ['旁通','District bypass'], ['截流','Cut heat'],
  ['平衡','Balance'], ['減壓','Relief A'], ['減壓','Relief B'], ['供水','Supply A'],
  ['分區','District A'], ['供水','Supply B'], ['分區','District B'],
] as const;

export class Pressure {
  readonly group = new THREE.Group();
  private readonly gates: THREE.Mesh;
  private readonly needles: THREE.Mesh[] = [];
  private readonly lights = signals();
  constructor(paint: THREE.Material, phone:boolean) {
    const g = new Geo(), lamp = new Geo(), plates: Parameters<typeof legends>[1] = [];
    const ids = [0,1,2,3,4,5,6,7,8,9,10] as const;
    for (const [i,{at:{x,y,z:stand},dz}] of HEAT_GEAR.entries()) {
      const z = stand + dz, yaw = dz > 0 ? PI : 0, d = dz > 0 ? -1 : 1, p = i<3 ? HEAT.valves[i] : null;
      g.at(x,y,z,yaw); lamp.at(x,y,z,yaw);
      const colour = i === 3 ? RED : i === 4 ? JADE : i === 1 ? 0x237c94 : i === 2 ? JADE : OXIDE;
      g.hex(STEEL).post(.756,.144,.573);
      g.hex(colour).cyl(.228,.216,1.761,10,0,.091,-.054);
      for (const h of [.183,.561,1.114,1.746]) g.hex(BRASS).cyl(.265,.254,.061,11,0,h,-.054);
      g.hex(STEEL).box(.712,.819,.159,0,1.431,-.083);
      g.hex(INK).cyl(.169,.168,.286,11,0,.779,.081,'z');
      g.at(0,.786,.379); wheel(g,.307,i === 3 ? RED : i === 1 ? 0x287f9c : AMBER); g.pop();
      manometer(g,p?.mark,phone);
      if (p) {
        const needle = new Geo();
        needle.hex(RED).post(.029,.279,.016,0,-.041);
        needle.hex(INK).cyl(.037,.035,.031,8,0,0,-.011,'z');
        const mesh = new THREE.Mesh(needle.build(),paint);
        mesh.position.set(x,y+1.496,z+d*.312);
        mesh.rotation.order = 'YXZ'; mesh.rotation.y = yaw;
        this.needles.push(mesh);
        this.group.add(mesh);
      } else g.hex(RED).at(0,1.496,.301,0,0,1.27-.409*(i%7)).post(.024,.234,.018).pop();
      g.hex(INK).box(.92,.254,.073,0,.337,.256);
      for (const s of BOTH) lamp.surf(ids[i]).color(...(i === 3 ? [3.234,.247,.066] : [.194,2.369,1.426]) as [number,number,number])
        .box(.059,.443,.042,s*.34,1.437,.101);
      plates.push([...titles[i],x,y+.336,z+d*.304,.899,yaw,i===3?'wine':i===4?'jade':'ink']);
      g.pop(); lamp.pop();
    }
    for (const [i,{x,y,z}] of HEAT.gates.entries()) {
      const d = i ? 1 : -1;
      g.hex(STEEL).box(.263,.449,2.281,x,y+2.268,z);
      for (const s of BOTH) {
        g.hex(OXIDE).post(.239,2.238,.133,x, y,z+s*1.021);
        lamp.surf(11).color(.261,2.151,1.763).box(.257,.444,.089,x,y+1.374,z+s*1.017);
      }
      plates.push(['回水道', 'Return line',x+d*.148,y+2.277,z,1.849,d*PI/2,'gold']);
    }
    for (let j=0;j<9;j++) {
      const x = -48.931+j*1.912;
      g.hex(STEEL).box(.168,1.941,.067,x,207.015,17.683);
      lamp.surf(11).color(.413,1.516,1.434).box(.767,.024,.146,x,208.025,19.284);
    }
    this.gates = new THREE.Mesh(shutter(),paint);
    this.group.add(this.gates,new THREE.Mesh(g.build(),paint),new THREE.Mesh(lamp.build(),this.lights.m));
    legends(this.group,plates);
  }

  update(seconds: number, heat:HeatState, surge:SurgeState, vents?:OpenVents) {
    this.gates.visible = !heat.open;
    const v = this.lights.values, pulse = .658 + Math.sin(seconds*5.912)*.325;
    for (const [i,p] of heat.valves.entries()) {
      this.needles[i].rotation.z = -turn(p.needle);
      v[i].value = p.tuned ? 1 : heat.phase==='valves' && p.ready ? pulse : 0;
    }
    v[3].value = heat.branch === 'cut' ? 1 : heat.phase === 'family' || heat.phase === 'valves' ? pulse : 0;
    v[4].value = heat.branch === 'balanced' ? 1 : heat.phase === 'choice' ? pulse : 0;
    for (const j of [0,1]) {
      const selected = j === surge.route;
      v[5+j].value = vents?.[j].on || (selected && surge.draft) ? pulse : 0;
      v[7+j*2].value = v[8+j*2].value = selected && surge.helpers.length ? pulse : 0;
    }
    v[11].value = heat.open ? 1 : 0;
  }
}
