// Dry shelf in the radio shop. Coordinates measured from the inside edge
// of the tiled jamb. The tape deck and operator use the original counter.
import type * as T from 'three/webgpu';
import { Geo, V3 } from '../look/geo';
import { COVERED_ROAD, repairLedge } from '../look/street-plan';
import { Prop, type Site } from './foundry';
import fan from './foundry/radio-fan.ndp?url&no-inline';
import ledger from './foundry/radio-ledger.ndp?url&no-inline';
import tools from './foundry/radio-tools.ndp?url&no-inline';

const shop = COVERED_ROAD.shops.find(s => s.id === 'radio')!;
const {x,y,z} = repairLedge(shop);
export const SWALLOW: Site = [x+.265,y,z-.318,2.062,1.191];
export const BOOK: Site = [x+.289,y,z+.236,1.913,1.492];
export const BOARD: Site = [x+.138,1.623,z-.567,Math.PI/2,1.076];

export function repairShelf(parent: T.Group, paint: T.Material, fittings: Geo, phone: boolean): Prop[] {
  fittings.hex(0x185044).box(.053,.081,1.31,x+.496,y-.042,z);
  fittings.hex(0x967444).box(.019,.014,1.314,x+.521,y-.037,z);
  for (const u of [-.483,.483]) {
    fittings.hex(0x46403a).box(.434,.058,.063,x+.216,y-.089,z+u)
      .box(.047,.406,.07,x+.033,y-.233,z+u)
      .tube([V3(x+.03,y-.413,z+u),V3(x+.388,y-.089,z+u)],.023,5);
    fittings.hex(0xa26f46).cyl(.023,.021,.03,8,x+.507,y-.04,z+u,'x');
  }
  // Rubber flex from the fixed foot of the fan, around the end of
  // the shelf to a socket on the tiles, clear of the rotating cage.
  fittings.hex(0x231d16).tube([V3(x+.26,y+.016,SWALLOW[2]),V3(x+.123,y+.021,z-.407),
    V3(x+.071,y+.012,z-.582),V3(x+.059,y-.018,z-.678),V3(x+.047,y-.182,z-.733),
    V3(x+.04,y-.192,z-.824),V3(x+.064,y-.026,z-.837)],.009,5);
  fittings.hex(0xe9d6af).box(.041,.161,.14,x+.017,y,z-.838);
  fittings.hex(0x38312b).cyl(.034,.034,.059,7,x+.036,y-.016,z-.838,'x');
  // The shelf carries the shadows even while the compact models load.
  fittings.hex(0x271f19).cyl(.124,.118,.003,11,SWALLOW[0],y+.001,SWALLOW[2]);
  fittings.at(BOOK[0],y+.001,BOOK[2],BOOK[3]).box(.278,.003,.24).pop();
  const motor = new Geo(), pad = new Geo(), wall = new Geo();
  motor.hex(0xf3e9bd).cyl(.086,.078,.031,10).cyl(.026,.019,.279,6,0,.025);
  motor.hex(0x31594f).cyl(.071,.057,.125,9,0,.335,-.109,'z');
  motor.hex(0xb98d55).at(0,.335,0,0,Math.PI/2)
    .lathe([[.167,.031],[.174,.028],[.174,-.014],[.163,-.018]],16).pop();
  for (let i=0;i<4;i++) {
    motor.at(0,.335,.012,0,0,i*Math.PI/2+.14);
    motor.hex(0x266d68).at(.067,.018,0,0,0,.337).sphere(.067,0,0,0,7,4,.538,1,.15).pop();
    motor.hex(0xbd955e).box(.008,.16,.008,0,.086,.039);
    motor.pop();
  }
  motor.hex(0x476763).cyl(.042,.036,.05,10,0,.335,.029,'z');
  motor.hex(0xb89664).cyl(.021,.021,.014,8,0,.335,.072,'z');
  pad.hex(0xe6d8af).box(.182,.037,.146,0,.019);
  pad.hex(0x2a6c6b).box(.012,.041,.151,-.079,.023);
  wall.hex(0xdac8a3).box(.68,.531,.042,0,.266,-.013);
  for (let i=0;i<4;i++) {
    const u = -.245+i*.145;
    wall.hex(i===2?0xc65a1b:0x555750).box(.026,.223,.032,u,.297,.021);
    wall.hex(0x60513d).cyl(.041,.037,.027,7,u,.416,.012,'z');
  }
  wall.hex(0x8f5d2a).box(.139,.078,.036,.188,.173,.023);
  const reach = phone ? 4.71 : 7;
  return [
    new Prop(parent,'Jade Swallow',fan,[SWALLOW],reach,[motor.build(),paint],1.9),
    new Prop(parent,'Repair tickets',ledger,[BOOK],reach-.52,[pad.build(),paint],1.9),
    new Prop(parent,'Bench tools',tools,[BOARD],reach,[wall.build(),paint],1.9),
  ];
}
