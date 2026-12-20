// The green pharmacy blade on Dentist Row now points at a dispensary.
// Everything sits inside its existing bay and behind the blackout curtain.
import * as T from 'three/webgpu';
import type { Vec } from '../core/hook';
import type { LampField } from '../look/lamps';
import { SQUARE_Y } from '../ground/atlas';
import { Geo, S, V3 } from '../look/geo';
import { TREATMENT } from '../places/stack/ward';
import { footprints } from './footprints';
import { Prop, type Site } from './foundry';
import cart from './foundry/ward-cart.ndp?url&no-inline';
import chairs from './foundry/ward-seats.ndp?url&no-inline';
import shelf from './foundry/ward-shelf.ndp?url&no-inline';

export const PHARMACY = TREATMENT[4];
export const DISPENSARY: Record<'seats'|'cart'|'shelves',Site[]> = {
  seats: [[-.396,.33,-.093,0,1.116]],
  cart: [[.928,.33,.013,-.183,1.043]],
  shelves: [[-2.14,1.135,-.279,0,1.118],[2.14,1.135,-.279,0,1.118]],
};

// Register once per play session. Streaming the bay out and back must
// leave the number of entries in the lamp field unchanged.
export function taskLight(field?: LampField) {
  if (!field) return;
  const [x,z,d] = PHARMACY, power = 1.98, radius = 1.52;
  const lamp = field.add({x:x+d*.089,y:SQUARE_Y-28.034,z:z-d*.94,
    r:1,g:.768,b:.48,power,radius});
  const area = new T.Box3().setFromCenterAndSize(new T.Vector3(lamp.x,lamp.y,lamp.z),
    new T.Vector3(2*radius,2*radius,2*radius));
  return (blackout: boolean) => {
    const value = blackout ? 0 : power;
    if (lamp.power === value) return;
    lamp.power = value;
    field.bake(area);
  };
}

export function dispensary(g: Geo, lamp: Geo) {
  // A small enamel light over the instrument tray. It loses power with
  // the shop, including when the blind is still moving.
  g.hex(0x40463e).tube([V3(1.116,2.618,-.236),V3(1.116,2.379,-.236),V3(.94,2.234,.039)],.024,6);
  g.hex(0x306a61).cyl(.174,.073,.162,12,.94,2.096,.039);
  g.hex(0xe7c891).cyl(.184,.183,.019,12,.94,2.084,.039);
  lamp.surf(S.gold).color(2.8,1.945,1.087).cyl(.157,.157,.018,12,.94,2.072,.039);
  for (const side of [-1,1]) g.hex(0x614835).box(1.031,1.222,.043,side*2.14,1.764,-.463);
  g.hex(0x1d4f49).box(2.883,.097,.026,0,.379,-.439);
  // A framed acuity chart and two clipped duty sheets on the tiled wall.
  g.hex(0x584538).box(.564,.748,.052,-.552,1.814,-.421);
  g.hex(0xe8dfc7).box(.523,.705,.031,-.552,1.814,-.387);
  for (let i=0;i<5;i++) for (let j=0;j<=i;j++) {
    const r = .124/(1+i*.47);
    g.at(-.552+(j-i/2)*r*1.556,2.035-i*.109,-.369,0,0,Math.PI/2*((i*i+3*j)%4));
    g.hex(i===3 ? 0x8b3725 : 0x27221a).rectZ(-.486*r,-.5*r,-.28*r,.5*r,0);
    for (const d of [-1,0,1]) g.rectZ(-.288*r,(d*.409-.09)*r,.456*r,(d*.409+.09)*r,.001);
    g.pop();
  }
  for (const d of [0,1]) {
    const x = .061+d*.327;
    g.hex(d ? 0x67604f : 0x74472c).box(.301,.458,.052,x,1.768,-.427);
    g.hex(0xf5e5c7).box(.267,.393,.015,x,1.757,-.392);
    g.hex(0x817452).box(.116,.058,.024,x,1.953,-.38);
    for (let j=0;j<6;j++) {
      const y = 1.89-.044*j;
      g.hex(j ? 0x494a45 : 0xa8301a).rectZ(x-.098,y,x+(j===4 ? .025 : .098),y+.012,-.381);
    }
  }
}

export class Pharmacy {
  private readonly props: Prop[];
  private readonly eye = new T.Vector3();

  constructor(ward: T.Group, paint: T.Material, phone: boolean) {
    const [x,z,d] = PHARMACY, room = new T.Group();
    room.position.set(x,-30,z); room.rotation.y = d*Math.PI/2;
    const low = new Geo(), table = new Geo(), stock = new Geo();
    low.hex(0xbc804c);
    for (const p of [-.49,0,.49]) low.box(.474,.089,.43,p,.412,0).box(.474,.353,.056,p,.619,-.202);
    for (const s of [-.58,.58]) low.hex(0x4d5244).box(.05,.407,.374,s,.204,0);
    for (const dx of [-.24,.24]) for (const dz of [-.177,.177])
      table.hex(0x7b9081).box(.027,.933,.027,dx,.467,dz);
    for (const h of [.251,.702,.81]) table.hex(0x579884).box(.563,.083,.383,0,h);
    stock.hex(0x548674).box(.92,1.105,.287,0,.553);
    for (let j=0;j<3;j++) stock.hex(0xdac8a0).box(.853,.224,.073,0,.366+j*.276,.13);
    const r = phone ? 7.5 : 12;
    this.props = [
      new Prop(room,'Patient seats',chairs,DISPENSARY.seats,r,[low.build(),paint]),
      new Prop(room,'Enamel trolley',cart,DISPENSARY.cart,r,[table.build(),paint]),
      new Prop(room,'Prescription cartons',shelf,DISPENSARY.shelves,r,[stock.build(),paint]),
    ];
    room.add(footprints([[-.396,.33,-.093,1.119,.489,.92],[.928,.33,.013,.51,.418,.86]]));
    ward.add(room);
  }

  update(p: Vec, time: number) {
    const [x,z,d] = PHARMACY;
    this.eye.set((z-p.z)*d,p.y-SQUARE_Y+30,(p.x-x)*d);
    for (const prop of this.props) prop.update(this.eye,time);
  }
  release(): void { for (const prop of this.props) prop.release(); }
}
