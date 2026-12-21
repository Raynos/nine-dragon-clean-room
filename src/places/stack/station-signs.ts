import type { Build } from '../build';

type Face = readonly [legend: string, arrow: number, left: boolean];
interface Hanger {
  name: string;
  x: number; y: number; z: number;
  yaw: number; w: number; h: number;
  front: Face; back: Face;
}

const P = Math.PI;
export const REVERSE = .212;
/** Local +z faces the reader. At the foot of the platform stair, coming
 * down towards +z, Train Street is to the right (west). The crosswise
 * blade can be read from Tower Yard too. Both arrows lead up the stair. */
export const HANGERS: readonly Hanger[] = [
  { name:'street', x:14.279, y:254.174, z:18.398, yaw:P, w:4.911, h:1.263,
    front:['station',P/2,false], back:['train-street',P/2,true] },
  { name:'west', x:22.242, y:258.376, z:27.491, yaw:-P/2, w:2.644, h:.909,
    front:['trains',P/2,false], back:['train-street',P/2,true] },
  { name:'stair', x:52.475, y:258.711, z:33.782, yaw:0, w:4.312, h:.927,
    front:['trains',P/2,true], back:['train-street',0,false] },
  { name:'blade', x:49.205, y:258.385, z:35.694, yaw:-P/2, w:3.313, h:.954,
    front:['trains',P*.806,true], back:['trains',P*.194,false] },
  { name:'shed', x:17.816, y:253.187, z:12.737, yaw:-P/2, w:2.637, h:.867,
    front:['car-shed',-P*.763,true], back:['train-street',P/2,false] },
];

// In front of the closed shutter, between the shortcut at 36 and the
// first display case of the clock shop. Local +z faces the concourse.
export const WAITING = { y:255, seats:39.196, machine:40.601, seatZ:34.623, frontZ:34.67 };

/** Keep the lens clear of the raised letters, lit arrows and lower tube.
 * These panels don't change the headroom available to a moving body. */
export function stationSigns(b: Build) {
  const { y, seats, machine, seatZ, frontZ } = WAITING;
  b.box('metal', [machine-.448,machine+.448], [y,y+1.98], [frontZ-.398,frontZ+.398], { ghost:true });
  // The full-width seat is a landing. The higher back only occupies the
  // rear 11 cm. Both stay below the ticket window sightline.
  b.box('metal', [seats-.812,seats+.812], [y,y+.451], [seatZ-.291,seatZ+.291], { ghost:true });
  b.box('metal', [seats-.775,seats+.775], [y+.451,y+.94], [seatZ-.295,seatZ-.185], { ghost:true });
  for (const {x,y,z,w,h,yaw} of HANGERS) {
    const dx = Math.round(Math.sin(yaw)), dz = Math.round(Math.cos(yaw));
    const cx = x - dx * REVERSE/2, cz = z - dz * REVERSE/2;
    const hx = dx ? REVERSE/2 + .14 : w/2 + .12;
    const hz = dz ? REVERSE/2 + .14 : w/2 + .12;
    b.screen([cx-hx,cx+hx],[y-h/2-.15,y+h/2+.27],[cz-hz,cz+hz]);
  }
}
