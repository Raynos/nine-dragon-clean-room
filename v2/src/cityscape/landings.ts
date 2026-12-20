import * as T from 'three/webgpu';
import type { Vec } from '../core/hook';
import { SQUARE_Y } from '../ground/atlas';
import { Geo } from '../look/geo';
import { TERRACES } from '../places/stack/steps';
import { trolleyPose } from '../places/stack/trolley';
import { Prop, type Site } from './foundry';
import { footprints } from './footprints';
import { Standpipe } from './standpipe';
import flowers from './foundry/steps-flowers.ndp?url&no-inline';
import altar from './foundry/steps-altar.ndp?url&no-inline';
import seat from './foundry/steps-seat.ndp?url&no-inline';

// The stool tucks into the opening under the two red drawers. The shrine
// stands against the shutter on the flat section between stair flights.
// The top landing has a wet paving overlay 30 mm above the slab.
export const STOOL: Site = [-85.656,.03,87.288,2.95,1.166];
export const ALTAR: Site = [-44.31,-4.5,83.399,Math.PI,1.247];

function baskets(g: Geo) {
  const sites: Site[] = [];
  for (const [row,index,offset,s] of [[0,1,.96,1.286],[1,1,-1.03,1.116],[2,2,.93,1.221],[3,2,1.09,1.07]]) {
    const [, z, side, shops] = TERRACES[row], x = shops[index];
    const y = trolleyPose(x,'low').y - SQUARE_Y, cx = x+offset*side;
    g.at(cx,y,z,side>0 ? 0 : Math.PI);
    g.hex(0x443025).box(.075,.076,.512,0,2.934,.546);
    g.hex(0xb98c46).box(.094,.091,.051,0,2.934,.771);
    g.hex(0x4c4233).cyl(.012,.012,.112,6,0,2.801,.698);
    g.hex(0xcc994d).cyl(.018,.018,.072,6,-.036,2.816,.698,'x');
    g.pop();
    sites.push([cx,y+2.836-.5353*s,z+side*.698,side>0 ? 0 : Math.PI,s]);
  }
  return sites;
}

export class Landings {
  private readonly props: Prop[];
  private readonly local = new T.Vector3();
  private readonly tap: Standpipe;

  constructor(town: T.Group, paint: T.Material, phone: boolean) {
    const bench = new Geo(), shrine = new Geo(), pot = new Geo(), beam = new Geo();
    bench.hex(0xb3713c).cyl(.164,.162,.049,9,0,.399);
    for (const x of [-.1,.1]) for (const z of [-.1,.1])
      bench.hex(0x7b4b27).cyl(.022,.025,.41,5,x,0,z);
    for (const x of [-.19,.19]) shrine.hex(0x545147).post(.097,.356,.157,x,0,.031);
    shrine.hex(0xcfa061).box(.544,.047,.311,0,.355);
    shrine.hex(0xb33823).box(.48,.415,.24,0,.574);
    shrine.hex(0x32756c).box(.626,.123,.387,0,.783);
    pot.hex(0x9c6a30).cyl(.143,.195,.126,9);
    pot.hex(0x587430).sphere(.157,0,.144,0,8,4,.74);
    for (const side of [-1,1]) pot.hex(0xc49254).tube([
      new T.Vector3(.172*side,.096,0),new T.Vector3(0,.533,0)],.006,4);

    const reach = phone ? 8 : 13;
    this.props = [
      new Prop(town,'Fei’s stool',seat,[STOOL],reach,[bench.build(),paint]),
      new Prop(town,'Landing shrine',altar,[ALTAR],reach+2,[shrine.build(),paint]),
      new Prop(town,'Hanging flowers',flowers,baskets(beam),reach,[pot.build(),paint]),
    ];
    town.add(new T.Mesh(beam.build(),paint),footprints([
      [STOOL[0],STOOL[1],STOOL[2],.512,.471,.71],
      ...[-1,1].flatMap(i=>[-1,1].map(j=>[
        STOOL[0]+i*.146-j*.028,STOOL[1],STOOL[2]+j*.146+i*.028,.114,.111,.88,
      ] as const)),
      [ALTAR[0],ALTAR[1],ALTAR[2],.748,.412,.65],
      ...[-1,1].map(i=>[ALTAR[0]+i*.229,ALTAR[1],ALTAR[2],.237,.29,.72] as const),
    ]));
    this.tap = new Standpipe(town,paint,reach);
  }
  update(eye: Vec, time: number) {
    this.local.set(eye.x,eye.y-SQUARE_Y,eye.z);
    this.tap.update(this.local,time);
    for (const prop of this.props) prop.update(this.local,time);
  }
  release() {
    this.tap.model.release();
    for (const prop of this.props) prop.release();
  }
}
