import * as T from 'three/webgpu';
import type { Vec } from '../core/hook';
import { Geo } from '../look/geo';
import { attribute } from '../look/tsl';
import { WAITING } from '../places/stack/station-signs';
import { Prop } from './foundry';
import { workshopMetal } from './hoist';
import cabinet from './foundry/station-soda.ndp?url&no-inline';
import bench from './foundry/station-seats.ndp?url&no-inline';

// The station is above the road's contact map. A single soft patch under
// the feet and cabinet belongs to this deck and vanishes with the seats.
function contact() {
  const { seats, machine, seatZ, frontZ } = WAITING;
  const g = new Geo(), n = 46, m = 13;
  g.grid(n, m, (u,v,p) => p.set(38.117 + u*3.314,.012,35.468 - v*1.411));
  for (let i=0; i<g.vertexCount; i++) {
    const x = g.pos[3*i], z = g.pos[3*i+2];
    const box = (cx: number, cz: number, w: number, d: number, k: number) =>
      Math.exp(-k*(Math.max(0, Math.abs(cx-x)-w)**2 + Math.max(0, Math.abs(cz-z)-d)**2));
    const leg = box(seats-.61,seatZ,.051,.18,91) + box(seats+.61,seatZ,.051,.18,91);
    g.col[4*i] = Math.min(.81, box(machine,frontZ,.394,.327,36)*.735 +
      box(seats,seatZ,.673,.197,21)*.32 + leg*.53);
  }
  const shade = new T.MeshBasicNodeMaterial({color:0x1d1011, transparent:true, depthWrite:false});
  shade.opacityNode = attribute('aCol','vec4').x;
  return new T.Mesh(g.build(),shade);
}

/** One shutter faces the transfer queue. The fare display, stair, repair
 * shop and two side entrances stay clear. Draw simple furniture at a distance. */
export class Waiting {
  readonly group = new T.Group();
  private readonly props: Prop[];
  private readonly local = new T.Vector3();
  constructor(scene: T.Scene, phone: boolean) {
    const { y, seats, machine, seatZ, frontZ } = WAITING;
    this.group.name = 'Through-Tower • waiting area';
    this.group.position.y = y;
    const paint = workshopMetal(), low = new Geo(), drinks = new Geo();
    for (const s of [-1,1]) low.hex(0x243337).post(.055,.452,.113,s*.61,0).box(.111,.036,.49,s*.61,.018);
    low.hex(0x233638).box(1.53,.103,.218,0,.356);
    for (let i=-1; i<=1; i++) low.hex(i ? 0x347f7c : 0xd19a56)
      .box(.488,.084,.52,i*.532,.414,.022).box(.471,.492,.067,i*.532,.689,-.238);
    drinks.hex(0x205c5b).post(.883,1.963,.738,0,0);
    drinks.hex(0xe3c784).box(.826,.242,.051,0,1.776,.37);
    drinks.hex(0x14191f).box(.63,.987,.041,-.101,1.1,.367).box(.623,.17,.042,0,.304,.37);
    for (let row=0; row<3; row++) drinks.hex(0x9aac83).box(.543,.186,.032,-.101,.821+row*.3,.384);
    const reach = phone ? 11 : 17;
    this.props = [
      new Prop(this.group,'Cold drinks',cabinet,[[machine,0,frontZ,0]],reach,[drinks.build(),paint]),
      new Prop(this.group,'Transfer seats',bench,[[seats,0,seatZ,0]],reach,[low.build(),paint]),
    ];
    // Keep a single pane over the shelves. The source cabinet uses thin
    // double glazing which darkens all twelve labels when flattened.
    const glass = new T.Mesh(new T.PlaneGeometry(.554, .939),
      new T.MeshStandardNodeMaterial({ color:0xbadce0, transparent:true, opacity:.087, depthWrite:false,
        metalness:.18, roughness:.286 }));
    glass.position.set(machine-.094,1.182,frontZ+.34);
    this.group.add(contact(),glass);
    scene.add(this.group);
  }
  update(eye: Vec, time: number): void {
    this.local.set(eye.x,eye.y-WAITING.y,eye.z);
    for (const prop of this.props) prop.update(this.local,time);
  }
  detachDetails(): void { for (const prop of this.props) prop.release(); }
}
