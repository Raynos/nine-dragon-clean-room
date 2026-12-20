// Han's stalls. The collision body and its wooden top share one footprint.
// All time on the loose fruit comes from the game clock, including hit stop.
import * as T from 'three/webgpu';
import { STALL, WEIGHTS, PUMPS, type MarketRun } from '../chapter/market';
import type { Vec } from '../core/hook';
import { world } from '../ground/atlas';
import { vec } from '../ground/city';
import { Geo } from '../look/geo';
import { lettering, metalwork } from './fixtures';

const bronze = 0xb28240, black = 0x212b2b, wine = 0x9e2e23, worn = 0x985531;
const jade = 0x225750, rice = 0xe4d1a4, rust = 0x86472a, nickel = 0xb1a081;
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const near = (p: Vec, at: Vec, reach: number) => Math.hypot(at.x - p.x, at.z - p.z, at.y - p.y) < reach;
const lit = (metalness = .2) => new T.MeshStandardMaterial({ vertexColors: true, metalness, roughness: .58 });
const attach = (parent: T.Object3D, child: T.Object3D, p: Vec) => {
  child.position.set(p.x, p.y, p.z); parent.add(child);
};

function signs(text: string, w: number, h: number, x: number, y: number, z: number, ink = '#ffd78a', stock = '#7b261d') {
  const print = lettering(640, 160, c => {
    c.fillStyle = stock; c.fillRect(0, 0, 640, 160); c.strokeStyle = c.fillStyle = ink;
    c.lineWidth = 4; c.strokeRect(8, 8, 624, 144); c.textAlign = 'center'; c.font = 'bold 93px serif';
    c.fillText(text, 320, 115, 575);
  });
  const o = new T.Mesh(new T.PlaneGeometry(w, h), print);
  o.position.set(x, y, z);
  return o;
}

function wheel() {
  const g = new Geo();
  g.hex(rust).cyl(.184, .185, .16, 14, 0, 0, .093, 'z');
  g.hex(nickel).cyl(.12, .12, .13, 12, 0, 0, .167, 'z');
  g.hex(wine).tube(Array.from({ length: 25 }, (_, i) => V(.313 * Math.cos(i * Math.PI / 12), .313 * Math.sin(i * Math.PI / 12), .2)), .038, 8);
  for (let i = 0; i < 6; i++) {
    g.at(0, 0, .2, 0, 0, i * Math.PI / 3).hex(wine).box(.047, .26, .051, 0, .17);
    g.hex(i ? wine : rice).box(.052, .058, .059, 0, .292, .013); g.pop();
  }
  g.hex(black).cyl(.05, .05, .042, 6, 0, 0, .251, 'z');
  const obj = new T.Group(), turn = metalwork(g, lit(.45));
  const lamp = new T.Mesh(new T.CircleGeometry(.038, 12), new T.MeshBasicMaterial());
  lamp.position.set(0, 0, .273);
  obj.add(turn, lamp, signs('霧  SPRAY', .64, .14, 0, .42, .048));
  return { obj, turn, lamp };
}
function freezer() {
  const g = new Geo(), group = new T.Group();
  g.hex(jade).box(1.56, 2.04, .74, 0, 1.08);
  g.hex(black).box(1.521, 1.7, .12, 0, 1.208, .387);
  for (const d of [-1, 1]) {
    g.hex(d === 1 ? 0xd2c8a4 : rice).box(.707, 1.64, .104, d * .37, 1.207, .413);
    g.hex(black).box(.032, .36, .088, d * .083, 1.13, .477);
    g.hex(bronze).box(.031, .314, .04, d * .083, 1.124, .523);
    for (const y of [.61, 1.75]) g.hex(nickel).box(.107, .14, .057, d * .69, y, .48);
    for (const z of [-.25,.25]) g.hex(black).post(.13, .096, .124, d * .68, 0, z);
  }
  for (let i = 0; i < 12; i++) g.hex(black).box(.047, .123, .044, (i - 5.5) * .104, .212, .382);
  // Repurposed tannoy and a trailing extension lead run to the floor.
  g.hex(black).cyl(.047, .061, .4, 8, .554, 2.24, .24);
  g.hex(nickel).cyl(.096, .223, .341, 16, .52, 2.35, .28, 'z');
  g.hex(black).cyl(.196, .196, .014, 16, .52, 2.35, .478, 'z');
  g.hex(rice).cyl(.055, .052, .073, 10, .52, 2.35, .495, 'z');
  for (let i=-3;i<=3;i++) g.hex(0x454040).box(.021, .38-.019*i*i, .032, .52+.055*i, 2.35, .491);
  g.hex(wine).tube([V(.52, 2.35, .13), V(.87, 2.12, .2), V(.9, .7, .27), V(.98, .04, .29), V(1.27, .015, .32)], .018);
  group.add(metalwork(g, lit()), signs('永發冰室', .65, .17, -.364, 1.824, .47));
  return group;
}
function counterweight() {
  const g = new Geo();
  g.hex(wine).cyl(.12,.12,.78,12,0,.12);
  g.hex(black).cyl(.29,.37,.2,12,0,-.18);
  g.hex(bronze).cyl(.38,.32,.23,12,0,.067);
  for (const y of [-.26,-.14,.17,.28]) g.hex(black).cyl(.365-y*.18,.365-y*.18,.041,14,0,y);
  g.hex(wine).cyl(.296,.181,.19,12,0,.31);
  for (let j = 0; j < 8; j++) g.at(0, 0, 0, j * Math.PI / 4).hex(rice).box(.046,.13,.058,0,.043,.347).pop();
  return metalwork(g, lit(.54));
}

export class Scales {
  private readonly pit = new T.Group();
  private readonly barrel = freezer();
  private readonly taps = PUMPS.map(wheel);
  private readonly stall = new T.Group();
  private readonly base = new T.Group();
  private readonly hooks = WEIGHTS.map(counterweight);
  private readonly ropes: T.Mesh[] = [];
  private readonly pan = new T.Group();
  private readonly fruit = new T.InstancedMesh(new T.SphereGeometry(.112, 10, 7), new T.MeshStandardMaterial({ roughness: .62 }), 60);
  private readonly scratch = new T.Object3D();

  constructor(scene: T.Scene, private run: MarketRun) {
    scene.add(this.pit);
    attach(scene, this.barrel, V(-15,248,50.108));
    for (const [i, p] of PUMPS.entries()) {
      const o = this.taps[i].obj;
      o.rotation.y = p.yaw; attach(scene, o, vec(world(p.panel)));
    }
    const frame = new Geo(), carts = new Geo();
    for (const x of [-1.36,0,1.36]) for (const d of [-1, 1]) {
      carts.hex(worn).post(.125, 1.04, .11, x, .1, .51*d);
      carts.hex(black).cyl(.102,.102,.13,10,x,.123,d*.514,'x');
      frame.hex(worn).box(.115,.111,1.2,x,.208,0);
    }
    for (const side of [-1,1]) {
      frame.hex(0x522d20).box(3.02,.176,.1,0,.179,side*.511);
      carts.hex(rust).box(3.03,.258,.07,0,1.105,side*.589);
      carts.hex(nickel).box(3.062,.035,.082,0,1.232,side*.589);
    }
    carts.hex(worn).box(3,.119,1.17,0,.988,0);
    for (const x of [-1.44,-.48,.48,1.44]) carts.hex(0x99653d).box(.047,.196,1.19,x,1.139);
    for (const s of [-1, 1]) {
      const tag = signs('柑橘   三斤十元', 2.13,.349,0,.874,s*.646);
      tag.rotation.y = s > 0 ? 0 : Math.PI;
      this.stall.add(tag);
    }
    this.stall.add(metalwork(carts, lit(.08))); this.base.add(metalwork(frame, lit(.05)));
    for (const o of [this.stall,this.base,this.fruit]) attach(this.pit, o, STALL);
    for (let i = 0; i < this.fruit.count; i++) this.fruit.setColorAt(i, new T.Color([0xeb8022,0xe6551a,0xe4ac3b,0xf59727][i % 4]));
    this.fruit.frustumCulled = false;
    this.oranges(0);
    const rig = new Geo();
    for (const [i, p] of WEIGHTS.entries()) {
      rig.hex(worn).post(.31, 2.22, .31, p.x, p.y + 5.86, p.z)
        .hex(bronze).cyl(.237,.21,.28,12,p.x,p.y + 5.92,p.z);
      const wire = new T.Mesh(new T.CylinderGeometry(.033,.033,3.25,9), new T.MeshStandardMaterial({ color: 0x63342d }));
      attach(this.pit, wire, V(p.x, p.y + 4.486,p.z));
      this.ropes.push(wire);
      attach(this.pit, this.hooks[i], V(p.x, p.y+2.62,p.z));
      rig.hex(bronze).tube(Array.from({length: 33},(_,j) => V(p.x+Math.sin(j*Math.PI/16)*1.14,p.y+.011,p.z+Math.cos(j*Math.PI/16)*1.14)),.016);
    }
    this.pit.add(metalwork(rig,lit(.52)));
    const scale = new Geo();
    scale.hex(jade).cyl(.28,.215,.827,10,0,.414).hex(black).box(.83,.15,.66,0,.84);
    scale.hex(bronze).cyl(.38,.51,.13,16,0,1.01).hex(nickel).cyl(.47,.48,.034,16,0,1.08);
    scale.hex(jade).post(.082,.54,.082,0,.91,-.36).hex(black).box(.49,.24,.12,0,1.48,-.35);
    this.pan.add(metalwork(scale,lit(.37)), signs('0.820  kg',.46,.17,0,1.48,-.285,'#e45231','#1c1718'));
    attach(this.pit, this.pan,V(-45.44,238,20.55));
  }

  private oranges(t: number) {
    const fruit = this.fruit, scratch = this.scratch;
    for (let i = 0; i < fruit.count; i++) {
      const a = i * 2.4, v = 1.57 + 1.04 * Math.sin(i * 7.37), elapsed = Math.min(3.5,t);
      const spread = t > 0 ? (1 - Math.exp(-1.61 * elapsed)) * (2.5 + 1.41 * Math.cos(i * 1.67)) : 0;
      let y = 1.18 + v*elapsed - 4.9*elapsed*elapsed;
      if (y < .112) {
        const air = Math.max(0, elapsed - (v + Math.sqrt(v*v + 20.93))/9.8);
        y = .112 + Math.max(0, 2.54*air - 4.9*air*air);
      }
      scratch.position.set(-1.33 + i%12*.24 + Math.cos(a)*spread, y, (Math.floor(i/12) - 2) * .214 + Math.sin(a)*spread);
      scratch.rotation.z = spread*5; scratch.updateMatrix(); fruit.setMatrixAt(i,scratch.matrix);
    }
    fruit.instanceMatrix.needsUpdate = true;
  }

  draw(eye: Vec, time: number) {
    this.barrel.visible = near(eye,this.barrel.position,56);
    const valves = this.run.blinds;
    this.taps.forEach(({obj, lamp, turn}, i) => {
      obj.visible = near(eye, obj.position, 30);
      const on = valves & PUMPS[i].bit;
      turn.rotation.z += ((on ? -2.81 : 0) - turn.rotation.z) * .145;
      lamp.material.color.setHex(on ? 0x50eec0 : 0xff5936).multiplyScalar(1.78);
    });
    this.pit.visible = near(eye, STALL, 50);
    if (!this.pit.visible) return;
    const [when] = this.run.crash, past = time - when;
    if (this.run.broken) {
      this.stall.visible = past < 2.14;
      this.stall.position.y = STALL.y - Math.min(.77, 3.96 * past * past);
      this.stall.rotation.x = Math.min(1.45, 2.89 * past);
      if (!this.settled) { this.oranges(past); this.settled = past > 3; }
    }
    for (const [i, hook] of this.hooks.entries()) {
      const cut = this.run.severed(i), fall = time - this.run.crash[i + 1];
      this.ropes[i].visible = !cut;
      hook.position.y = WEIGHTS[i].y + (cut ? Math.max(.347, 2.62 - fall*fall*4.9) : 2.62);
      hook.rotation.z = cut ? Math.min(fall, 1) * .93 : Math.sin(time*1.45+i*.62)*.026;
    }
  }
  private settled = false;
}
