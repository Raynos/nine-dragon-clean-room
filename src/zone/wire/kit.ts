// One vertex-coloured mesh for each rigid assembly. The handset attaches to the live radio case.
// A shift brings two small tools to the existing street. No extra lamp, voice or music channel.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import type { Handle } from '../parts/wire';
import type { Floors } from './path';
import { redTail } from './wind';
import { gap, type Strip } from './routes';

const iron = 0x35454a, brass = 0xb48443, red = 0xa83b22, paper = 0xffdd94, black = 0x211b18;
const wood = 0x9a5832, dark = 0x4e2b1e, teal = 0x247670, blue = 0x327f9b, orange = 0xf59032;
class Pieces {
  private p: number[] = [];
  private n: number[] = [];
  private c: number[] = [];
  private put(shape: THREE.BufferGeometry, color: number, x: number, y: number, z: number): void {
    const g = shape.index ? shape.toNonIndexed() : shape, rgb = new THREE.Color(color);
    const a = g.getAttribute('position'), b = g.getAttribute('normal');
    for (let i=0; i<a.count; i++) {
      this.p.push(a.getX(i)+x,a.getY(i)+y,a.getZ(i)+z);
      this.n.push(b.getX(i),b.getY(i),b.getZ(i));
      this.c.push(rgb.r,rgb.g,rgb.b);
    }
    if (g !== shape) g.dispose();
    shape.dispose();
  }
  box(x: number,y: number,z: number,w: number,h: number,d: number,color: number,turn = 0): void {
    this.put(new THREE.BoxGeometry(w,h,d).rotateZ(turn), color,x,y,z);
  }
  disc(x: number,y: number,z: number,r: number,h: number,color: number,flat = false): void {
    this.put(new THREE.CylinderGeometry(r,r*.93,h,12).rotateX(flat ? 0 : Math.PI/2), color,x,y,z);
  }
  finish(name: string): Tool {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));
    geo.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));
    const mesh = new THREE.Mesh(geo,new THREE.MeshStandardNodeMaterial({ vertexColors:true, roughness:.68 }));
    mesh.name = 'Street Wire · '+name;
    return mesh;
  }
}
type Tool = THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardNodeMaterial>;
export const retire = (x: Tool): void => { x.removeFromParent(); x.geometry.dispose(); x.material.dispose(); };

export function handset(): Tool {
  const p = new Pieces();
  p.box(0,.014,0,.38,.028,.16,black);
  p.box(0,.034,.062,.18,.022,.016,brass);
  p.box(0,.116,0,.304,.042,.047,red);
  p.box(0,.136,0,.214,.009,.044,0xd96c3d);
  for (const s of [1,-1]) {
    p.box(s*.135,.088,0,.056,.087,.067,red,-s*.35);
    p.disc(s*.158,.055,0,.06,.046,black,true);
    p.disc(s*.158,.073,0,.062,.012,brass,true);
    p.box(s*.108,.054,0,.013,.064,.03,brass);
  }
  // A note clipped under the cradle, folded over the speaker side. Keep both knobs and the dial free.
  p.box(0,.018,.083,.125,.004,.063,paper);
  p.box(0,-.021,.113,.125,.078,.005,paper);
  p.box(-.04,-.018,.117,.022,.031,.003,red);
  for (const y of [-.004,-.016,-.028]) p.box(.014,y,.117,.053,.004,.002,dark);
  const tool = p.finish('handset'); tool.position.y = .362;
  return tool;
}

function workpiece(id: Handle, far: boolean, patched = false): Tool {
  const p = new Pieces();
  const table = (height: number, width = .49) => {
    for (const s of [1,-1]) {
      p.box(s*width*.39,height/2,0,.05,height,.28,dark);
      p.box(s*width*.39,.03,0,.09,.06,.33,black);
    }
    p.box(0,height-.03,0,width,.06,.36,wood);
  };
  const mast = (h: number) => {
    p.disc(0,.033,0,.16,.066,iron,true);
    p.disc(0,h/2,0,.031,h,wood,true);
    for (const y of [.15,h-.23,h-.08]) p.disc(0,y,0,.035,.04,brass,true);
    p.disc(0,h,0,.044,.035,red,true);
  };
  switch (id) {
    case 'tin-cup':
      table(.52,.58);
      p.box(0,.55,0,.54,.05,.32,red);
      for (const x of [-.135,.135]) {
        p.disc(x,.624,0,.104,.098,paper,true); p.disc(x,.678,0,.107,.017,teal,true);
        p.disc(x,.7,0,.024,.025,brass,true);
      }
      break;
    case 'hem':
      table(.54,.62);
      for (const x of [-.255,.255]) p.box(x,.76,0,.04,.49,.04,dark);
      p.box(0,.98,0,.59,.046,.07,brass);
      p.box(0,.754,.064,.402,.45,.024,far ? teal : blue);
      for (let x=-.17;x<.2;x+=.044) p.box(x,.69,.08,.024,.009,.012,paper,.3);
      break;
    case 'long-step':
      p.box(0,.057,0,.5,.114,.26,wood);
      p.disc(0,.272,0,.253,.115,dark);
      p.disc(0,.272,.063,.209,.02,brass);
      p.disc(0,.272,.079,.181,.014,wood);
      for (let i=0;i<4;i++) p.box(0,.272,.09,.411,.03,.017,dark,i*Math.PI/4);
      p.disc(0,.272,.1,.063,.083,iron);
      p.box(-.144,.516,.103,.048,.578,.053,red,.5);
      break;
    case 'chalk':
      mast(.88);
      p.box(0,.725,.059,.4,.285,.036,iron);
      for (let i=-4;i<=4;i++) p.box(i*.035,.742-i*i*.005,.081,.046,.022,.01,paper,-i*.24);
      p.box(.06,.66,.081,.12,.016,.012,paper);
      break;
    case 'spare-coil':
      table(.62);
      p.box(0,.797,0,.354,.37,.232,teal);
      p.box(0,.799,.12,.287,.276,.015,black);
      for (const x of [-.074,.074]) {
        p.disc(x,.854,.14,.05,.03,brass);
        p.disc(x,.854,.16,.037,.028,far ? orange : paper);
      }
      p.box(0,.747,.141,.2,.025,.021,brass);
      p.box(-.064,.741,.179,.036,.116,.043,red,.57);
      break;
    case 'reed':
      mast(1.51);
      p.box(.184,1.399,0,.53,.029,.038,wood);
      p.box(.219,1.227,0,.26,.364,.02,paper);
      p.box(.219,1.081,.012,.269,.028,.02,blue);
      p.box(.215,.088,.124,.306,.176,.219,dark);
      p.box(.217,.088,.124,.043,.182,.227,brass);
      break;
    case 'small-hours':
      p.box(0,.012,0,.58,.024,.39,teal);
      for (let i=-2;i<=2;i++) p.box(.102*i,.026,0,.012,.008,.355,paper);
      for (const x of [-.124,.124]) {
        p.box(x,.048,0,.103,.037,.24,dark);
        p.box(x,.067,.049,.11,.061,.101,red);
      }
      break;
    case 'wax':
      table(.4);
      p.disc(0,.451,0,.177,.061,iron,true);
      p.disc(0,.62,0,.116,.285,orange,true);
      p.disc(0,.788,0,.158,.049,iron,true);
      for (const s of [1,-1]) p.box(s*.105,.612,.061,.015,.33,.024,brass);
      break;
    case 'offcut':
      table(.58);
      p.box(0,.631,0,.46,.103,.278,iron);
      p.box(-.161,.739,0,.105,.29,.276,iron);
      p.box(.061,.699,0,.235,.028,.142,far ? brass : red);
      for (let k=0;k<3;k++) p.box(-.054+k*.071,.619,.145,.033,.046,.013,paper);
      break;
    case 'hook-eye':
      mast(.96);
      p.box(0,.73,0,.436,.069,.092,iron);
      for (const h of [.51,.555,.6,.645]) p.disc(0,h,0,.064,.041,brass,true);
      p.box(.106,.604,.072,.028,.35,.021,red,-.38);
      break;
    case 'paper-bird':
      mast(1.56);
      for (let i=0;i<6;i++) p.disc(0,.37+.107*i,0,.037,.061,far ? paper : red,true);
      p.box(.173,1.341,0,.355,.253,.023,red);
      p.box(.122,1.339,.015,.132,.135,.021,paper,Math.PI/4);
      break;
    case 'last-leaf':
      table(.43,far ? .73 : .54);
      if (!far) {
        // A small sail hangs on the back of the shears bench. The scarlet corner and the
        // direction of the seam read from both sides, even in late light.
        for (const x of [-.216,.216]) p.box(x,.67,-.146,.028,.51,.028,dark);
        p.box(0,.904,-.146,.48,.027,.029,brass);
        p.box(0,.743,-.146,.38,.285,.016,patched ? 0x304868 : paper);
        for (const side of [-1,1]) {
          const z = -.146+side*.011;
          p.box(0,.881,z,.381,.014,.007,patched ? brass : red);
          if (patched) {
            p.box(.127,.663,z,.117,.111,.006,0xb04231);
            for (let i=0; i<5; i++) p.box(.027+i*.032,.633+i*.033,z+.006*side,.018,.008,.007,0xffe5b4,-.62);
          }
        }
        p.box(0,.465,0,.268,.082,.153,iron);
        p.box(.042,.516,0,.32,.024,.023,brass);
        p.box(-.135,.518,0,.098,.025,.047,red);
      }
      break;
  }
  return p.finish(id+(far ? ' · return' : ' · pickup'));
}

/** Site tools are set down beside the walking line, except for a seat which has to be under
 *  the sitter. Sample the very same floor as the walk. */
export class Kit {
  private readonly tools: Tool[] = [];
  private readonly finish: Tool;
  private fold?: Tool;
  private pole?: Tool;
  private tail?: Tool;
  private cloth?: Tool;
  private shift = 0;
  private wind = 0;
  constructor(scene: THREE.Scene, floors: Floors, readonly id: Handle, strip: Strip, patched = false) {
    const put = (mesh: Tool, at: Vec, angle: number) => {
      this.tools.push(mesh); scene.add(mesh);
      mesh.position.set(at.x,at.y,at.z); mesh.rotation.y = angle;
      return mesh;
    };
    const station = (i: 1 | 2) => {
      const at = strip.stops[i].at, start = strip.stops[i-1]!.at;
      const yaw = Math.atan2(at.x-start.x,at.z-start.z) - Math.PI/2;
      const side = id === 'last-leaf' && i===2 ? at : { x: at.x-.63*Math.sin(yaw), y:at.y, z:at.z-.63*Math.cos(yaw) };
      const on = floors.nearest(side,.55) ?? floors.nearest(at,.9) ?? at;
      return put(workpiece(id,i===2,patched),on,id === 'last-leaf' && i===2 ? 0 : yaw);
    };
    const first = station(1); this.finish = station(2);
    if (id === 'hem') {
      const p = new Pieces(); p.box(0,0,0,.494,.084,.105,blue);
      this.fold = put(p.finish('roll'),first.position,first.rotation.y);
      this.fold.translateZ(.091); this.fold.position.y += .965;
    }
    if (id === 'paper-bird') {
      const p = new Pieces();
      for (let i=0;i<5;i++) p.box(.051+i*.082,-.01*i,0,.08,.061,.021,i%2 ? paper : red);
      this.cloth = put(p.finish('tail'),this.finish.position,this.finish.rotation.y);
      this.cloth.translateX(.348); this.cloth.position.y += 1.34;
      const pole = new Pieces(), tip = new Pieces();
      pole.disc(0,.78,0,.027,1.56,dark,true);
      for (const y of [.16,.22,1.29,1.43,1.54]) pole.disc(0,y,0,.038,.05,brass,true);
      for (const side of [-1,1]) {
        tip.box(.159,side*.057,0,.32,.104,.021,red);
        tip.box(.331,side*.056,0,.036,.104,.023,paper);
        tip.box(.435,side*.077,0,.173,.085,.021,red,side*.25);
      }
      this.pole = put(pole.finish('net pole'),{ ...redTail, x:redTail.x+.95 },0);
      this.tail = put(tip.finish('forked tail'),this.pole.position,0);
      this.tail.position.y += 1.43;
      this.pole.visible = this.tail.visible = false;
    }
  }
  move(dt: number, active: boolean, at?: Vec, rescue = false): void {
    this.shift = active ? Math.min(1,this.shift+dt*2) : 0;
    if (this.fold) this.fold.position.y = this.tools[0]!.position.y + .965 - .34*this.shift*this.shift;
    this.wind += dt;
    if (this.cloth) this.cloth.rotation.z = (rescue ? .82 : -.45)+.32*Math.sin(this.wind*5);
    if (this.pole && this.tail) {
      this.pole.visible = this.tail.visible = rescue;
      this.tail.rotation.z = .96+.12*Math.sin(this.wind*7);
    }
    if (this.id === 'last-leaf' && at && gap(at,this.finish.position) > .55) {
      if (!this.tools[2]) {
        const seat = workpiece('last-leaf',true);
        seat.position.copy(at); this.finish.parent?.add(seat); this.tools.push(seat);
      }
    }
  }
  end(): void { for (const tool of this.tools) retire(tool); this.tools.length = 0; }
}
