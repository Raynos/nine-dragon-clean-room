import * as T from 'three/webgpu';
import { metalwork } from '../cityscape/fixtures';
import { Geo, V3 } from '../look/geo';
import type { ContactPoint, HeroState } from '../hero/state';
import { SQUARE_Y } from '../ground/atlas';
import { BOLTS, clothY, cutterKey, TAILORS, type Tailor } from '../places/stack/market';

export const CUTTERS = new Map(TAILORS.map(t => ['west-market/' + cutterKey(t), t]));
const cycle = (t:number) => (.5 - .5 * Math.cos(t * Math.PI * 2));

/** The seamstress steadies the two sides of a seam and advances them to
 * the foot together. At the cutting table one hand pins the tape while
 * the other marks out a length. Both actors face into their shelves. */
export function feedCloth(t: Tailor, st: HeroState, seconds: number) {
  const bolt = BOLTS[t.row], side = t.side, base = SQUARE_Y + clothY(bolt);
  // Measure targets in the stall frame. The counter is level, the floor
  // slopes, and the clerk can still be settling from a customer passing.
  const point = (x: number, y: number, z: number) => ({
    x: -88 + side * (3.31 - z), y: base + y, z: bolt + side * x,
  });
  function touch(x: number, y: number, z: number, along: number): ContactPoint {
    return { ...point(x,y,z), curl:.07, palm:{
      fingers:[side * .93,-.22,along * side], back:[side * .2,.97,0],
    }};
  }
  const sewing = t.work === 'sewing';
  const travel = cycle(seconds / (sewing ? 2.4 : 4.2)), lift = Math.pow(cycle(seconds / 2.4 - .23), 4);
  const left = sewing ? touch(-.339, .994 + lift*.014, .68 - travel*.09, .27)
    : touch(-.164, .991, .63 - travel*.024, .12);
  const right = sewing ? touch(-.076, 1.016 + lift*.029, .671 - travel*.092, -.23)
    : touch(.05 + .302*travel, 1 + .015*cycle(seconds/2.1), .63, -.09);
  if (!st.speak && !st.listen && !st.stare) {
    st.lookAt = st.gaze = sewing ? point(-.204, .984, .424) : right;
    st.face = { ...st.face, squint: .14, browDown: .12 };
  }
  st.contact = { left,right,weight:1,lean:.28,steady:1,tilt:.021 };
}

// Keep the rim and case on the furniture batch. Only the spokes, crank
// and needle move. The machine rests while the operator resets her grip.
export class Stitch {
  readonly group = new T.Group();
  private readonly rotor: T.Mesh;
  private readonly needle: T.Mesh;
  constructor(material: T.Material) {
    const spokes = new Geo().hex(0xcd9449);
    for (let i = 0; i < 3; i++) {
      const y = .15*Math.cos(Math.PI*i/3), z = .15*Math.sin(Math.PI*i/3);
      spokes.tube([V3(0,-y,-z), V3(0,y,z)],.009,4);
    }
    spokes.cyl(.019,.016,.063,6,0,.124,0,'x');
    this.rotor = metalwork(spokes, material);
    this.rotor.position.set(.422, .345, 0);
    this.needle = metalwork(new Geo().hex(0xbdc2b7).cyl(.009,.009,.128,6), material);
    this.needle.position.set(-.242, .05, .032);
    const {side,row} = TAILORS.find(t => t.work === 'sewing')!;
    this.group.position.set(-88 + side*(3.31-.39), SQUARE_Y + clothY(BOLTS[row]) + .921, BOLTS[row] + side*.036);
    this.group.rotation.y = -side * Math.PI/2;
    this.group.name = 'Cloth Way • lockstitch';
    this.group.add(this.rotor, this.needle);
    this.group.visible = false;
  }

  set(seconds: number) {
    const f = Math.min(1,(seconds % 2.4) / 1.2);
    const angle = Math.PI*8*f*f*(3-2*f);
    this.rotor.rotation.x = angle;
    this.needle.position.y = .048 + .026 * (1 + Math.cos(angle));
  }
}
