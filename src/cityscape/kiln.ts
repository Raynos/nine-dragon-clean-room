// The middle service bay between the three furnaces. All close models
// share their mount with the simpler geometry used on the way in.
import type * as T from 'three/webgpu';
import { Geo, S } from '../look/geo';
import { ROW } from '../places/stack/heat-network';
import { Prop, type Site } from './foundry';
import rotor from './foundry/kiln-draft.ndp?url&no-inline';
import condenser from './foundry/kiln-return.ndp?url&no-inline';
import worklight from './foundry/kiln-light.ndp?url&no-inline';

export const KILN = 26.918;
const towards = -Math.PI / 2;
export const FITTINGS: Record<'fan'|'lamp'|'pipe', Site> = {
  fan: [-65.021,ROW+1.773,KILN-.979,towards,1.57],
  lamp: [-65.292,ROW+.975,KILN,towards],
  pipe: [-66.248,ROW+2.991,KILN,towards,.832],
};
export function kilnDetails(group:T.Group, metal:T.Material, phone:boolean) {
  const fan=new Geo(), lamp=new Geo(), pipe=new Geo();
  fan.hex(0x264841).box(.63,.63,.185,0,.315);
  fan.hex(0x162021).cyl(.274,.274,.043,12,0,.315,.093,'z');
  for(let i=-3;i<=3;i++) fan.hex(0x946a43).box(.527,.016,.022,0,.315+i*.063,.141);
  for(const h of [.149,1.35]) {
    lamp.hex(0x212c26).box(.218,.338,.126,0,h,-.072);
    lamp.color(.95,.703,.284).surf(S.emissive).cyl(.094,.091,.213,7,0,h-.106,.032);
    lamp.surf(S.paintedMetal);
  }
  pipe.hex(0x317462).cyl(.212,.212,2.031,9,-1.016,.43,0,'x');
  for (const x of [-.972,0,.972]) pipe.hex(0x915832).cyl(.264,.264,.077,9,x-.039,.43,0,'x');
  const reach=phone?8:14;
  return [
    new Prop(group,'Forced draught',rotor,[FITTINGS.fan],reach,[fan.build(),metal]),
    new Prop(group,'Inspection cages',worklight,[FITTINGS.lamp],reach,[lamp.build(),metal]),
    new Prop(group,'Condenser return',condenser,[FITTINGS.pipe],reach,[pipe.build(),metal]),
  ];
}
