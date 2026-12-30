// The return walls, floor and ceiling of the painted rooms. Keep their
// furniture fixed in the room as the eye passes from one jamb to the next.
import { gradients } from './grad';
import type * as THREE from 'three/webgpu';
import { If, uint } from 'three/tsl';
import { Fn, clamp, floor, min, mix, smoothstep, step, texture, vec2, vec3 } from '../tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;

// In ROOMS order, two bits per face. No extra vertex data per window.
// The four squares are wardrobe, kitchen tiles, parcels and repair bench.
const pack = (walls: number[]) => walls.reduce((word, wall, i) => word | wall << (i*2),0);
export const LEFT  = pack([1,0,3,2,1,2,0,2,1,2,2,3,0,2]);
export const RIGHT = pack([2,2,2,0,2,1,3,0,2,1,1,2,2,1]);

export function alcove(sheet: THREE.Texture | undefined, painted: N, code: N, uv: N, back: N, depth: N, side: N, lid: N, bent: N): N {
  return Fn(() => {
    const corner = min(back,back.oneMinus());
    const bevel = smoothstep(0,.049,min(corner.x,corner.y)).mul(.42).add(.58);
    const light = painted.mul(painted.mul(1.6).add(1)).mul(bevel).toVar();
    // Muted floor and ceiling. The end of the room receives the most
    // light. Both the jamb and the junction of two walls occlude it.
    const reach = depth.mul(.87).add(.13).mul(smoothstep(.948,1,depth).mul(.42).oneMinus()).toVar();
    const plaster = vec3(.063,.042,.028);
    const [dx,dy] = gradients(uv.mul(.57));
    If(side.greaterThan(.5), () => {
      if (sheet) {
        const right = step(.5,back.x);
        const room = code.mul(2).toUint();
        const get = (set: number): N => (uint(set) as N).shiftRight(room).bitAnd(uint(3)).toFloat();
        const index = mix(get(LEFT),get(RIGHT),right);
        const tile = vec2(index.mod(2),floor(index.mul(.5)));
        const point = vec2(mix(depth,depth.oneMinus(),right),back.y);
        const inset = clamp(point.sub(bent),.017,.983);
        const place = tile.add(vec2(inset.x,inset.y.oneMinus())).mul(.5);
        const wall = texture(sheet,place).grad(dx,dy).rgb;
        // Bounce from the lamp on the back wall. Low light just
        // above the skirting and under the cornice.
        const soft = smoothstep(0,.19,corner.y).mul(.64).add(.36);
        light.assign(wall.mul(vec3(.57,.32,.17)).mul(soft).mul(reach));
      } else {
        light.assign(plaster.mul(reach));
      }
    });
    If(lid.greaterThan(.5), () => {
      const surface = mix(vec3(.029,.014,.008),plaster,step(.5,back.y));
      light.assign(surface.mul(reach).mul(smoothstep(0,.11,corner.x).mul(.45).add(.55)));
    });
    return light;
  })();
}
