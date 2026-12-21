import type * as T from 'three/webgpu';
import { Geo } from '../look/geo';
import { BURNER, COURT_SEATS, JARS } from '../places/stack/court';
import { footprints } from './footprints';
import { Prop, type Site } from './foundry';
import bowl from './foundry/court-brazier.ndp?url&no-inline';
import bench from './foundry/court-carp.ndp?url&no-inline';
import egret from './foundry/court-egret.ndp?url&no-inline';
import flowering from './foundry/court-camellia.ndp?url&no-inline';
import stone from './foundry/court-dragon.ndp?url&no-inline';

const PI = Math.PI;

// Seat-centre anchor on the cast bench is 456 mm above the shoes. The
// existing walkable seat is 480 mm. Face into the court at both walls.
export const CARP: Site[] = COURT_SEATS.map(([x,y,z],i) =>
  [x,y+.031,z,i===0 ? PI/2 : PI,.45/.456]);
const jars: Site[] = JARS.map(([x,z,s],i) => [x,.031,z,i<2 ? PI/2 : PI,.808*s]);
export const TIDE: Site = [14.264,1.11,-26.98,PI/2,.766];

function lowBench() {
  const g = new Geo();
  for(const x of [-.792,.792]) {
    g.hex(0x335748).post(.072,.422,.412,x,0,.014);
    g.hex(0x365d4b).post(.067,.875,.062,x,0,-.256);
  }
  g.hex(0x9f6139).box(1.849,.067,.489,0,.423);
  for(const y of [.61,.759,.865]) g.hex(0x9f6139).box(1.829,.092,.052,0,y,-.247);
  return g.build();
}

function jar(bloom: boolean) {
  const g = new Geo();
  g.hex(bloom?0xb8c4af:0xddd0ba).lathe([[.19,0],[.33,.307],[.315,.437],[.357,.477],[.31,.488]],10);
  g.hex(0x384332).cyl(.302,.301,.046,10,0,.423);
  for(const d of [-1,0,1]) {
    g.hex(0x5a3d2a).post(.026,.384,.028,d*.104,.42);
    g.hex(d ? 0x486438:0x375234).sphere(.179,d*.143,.779-.087*d*d,.039*d,6,4);
    g.hex(bloom?0xd68e89:0xc7802b).sphere(.048,d*.164,.841-.102*d*d,.159,5,3);
  }
  return g.build();
}

export function courtFurniture(group:T.Group, paint:T.Material, phone:boolean) {
  const bowlLow = new Geo(), relief = new Geo(), trim = new Geo(), reach = phone ? 8 : 14;
  bowlLow.hex(0x9d7843).lathe([[.188,0],[.178,.065],[.256,.132],[.194,.241],
    [.322,.414],[.367,.478],[.36,.518],[.295,.493]],14);
  // A short stone shelf stands between the shop pipes, over the seat.
  trim.hex(0x393734).box(.447,.082,2.145,14.248,1.069,-26.98);
  for (const z of [-27.782,-26.178])
    trim.hex(0x70432b).box(.306,.119,.153,14.19,.978,z);
  relief.hex(0x264338).cyl(.957,.945,.248,26,0,.954,-.156,'z');
  relief.hex(0x90825e).box(2.52,.156,.473,0,.078);
  group.add(footprints([
    [BURNER[0],BURNER[1],BURNER[2],.334,.392,.69],
    ...jars.map(([x,y,z]) => [x,y,z,.433,.412,.92] as const),
    ...CARP.flatMap(([x,y,z,yaw]) => [-.78,.78].map(d =>
      [x + d*Math.cos(yaw),y,z - d*Math.sin(yaw),.268,.249,.79] as const)),
  ]));
  return {
    trim,
    props: [
      new Prop(group,'Twin Carp',bench,CARP,reach,[lowBench(),paint]),
      new Prop(group,'Egret and kumquat',egret,[jars[0],jars[2]],reach,[jar(false),paint]),
      new Prop(group,'Celadon camellia',flowering,[jars[1],jars[3]],reach,[jar(true),paint]),
      new Prop(group,'Twin River incense',bowl,[[...BURNER,-PI/2,.954]],reach,[bowlLow.build(),paint]),
      new Prop(group,'Tide Listener',stone,[TIDE],reach+2,[relief.build(),paint]),
    ],
  };
}
