import { SQUARE_Y, type District } from '../../ground/atlas';
import type { Build } from '../build';

// The Square's bulletin alcove and the two sets of tunnel walls already
// have collision. Station uses a freestanding cast-iron kiosk in Tower Yard.
export const POSTS = [
  { district:'square', x:-51.57, y:0, z:-37.597, yaw:Math.PI/2 },
  { district:'station', x:16, y:5, z:37.88, yaw:Math.PI },
  { district:'market', x:-69.154, y:5, z:19.759, yaw:Math.PI },
  { district:'steps', x:-70.21, y:0, z:72.174, yaw:0 },
  { district:'ward', x:54.818, y:-20, z:40.172, yaw:-Math.PI/2 },
  { district:'vein', x:-70.802, y:-44, z:16.661, yaw:Math.PI/2 },
] as const;
export function noticeBoard(b:Build,d:District) {
  const p=POSTS.find(s=>s.district===d)!;
  if (d!=='station') {
    // The back of the wall-mounted box sits proud of its brickwork.
    const side = Math.abs(Math.sin(p.yaw)) > .5;
    const hx = side ? .179 : 1.325, hz = side ? 1.325 : .179, y = p.y + SQUARE_Y;
    b.screen([p.x-hx,p.x+hx],[y+.79,y+2.698],[p.z-hz,p.z+hz]);
    // A deeper folded cap keeps rain off the switches.
    const x = p.x + .144 * Math.sin(p.yaw), z = p.z + .144 * Math.cos(p.yaw);
    const dx = side ? .331 : 1.389, dz = side ? 1.389 : .331;
    b.screen([x-dx,x+dx],[y+2.487,y+2.794],[z-dz,z+dz]);
    return;
  }
  b.box('metal',[p.x-1.282,p.x+1.282],[p.y+SQUARE_Y,p.y+SQUARE_Y+2.64],[p.z-.18,p.z+.144],{ghost:true});
}
