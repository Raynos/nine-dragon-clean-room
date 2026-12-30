// Narrow red glass beneath the hood. The reflection in the moving
// developer uses these same endpoints in the table's coordinates.
import type { Shape } from '../../look/parts/shape';
import { BLACK, STEEL, plain } from '../../look/things/make';

export const bulb = { x: -.14, y: .285, z: -.283, half: .068 };

export function hood(s: Shape): void {
  const { x,y,z,half } = bulb;
  const casework = plain([.044,.043,.04],{ metal: .65, wet: .3 });
  s.box([x-.05,0,z-.028], [x+.05,.012,z+.028], casework, { bevel:.005 });
  s.tube([[x,.009,z],[x,y+.016,z]],.008,STEEL,8,true);
  s.box([x-.086,y+.012,z-.043],[x+.086,y+.036,z+.043],casework,{ bevel:.005 });
  s.box([x-.086,y-.014,z-.043],[x+.086,y+.014,z-.036],casework);
  s.box([x-.086,y-.007,z+.036],[x+.086,y+.014,z+.043],casework);
  for (const a of [-1,1]) {
    const at = x + a*(half+.008);
    s.box([at-.008,y-.012,z-.033],[at+.008,y+.016,z+.033],BLACK,{ bevel:.002 });
  }
  s.tube([[x-half,y,z],[x+half,y,z]],.011,plain([1,.019,.006],{glow:1.2}),12,true);
}
