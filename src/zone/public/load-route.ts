import type { Vec } from '../../core/hook';
import { market, point } from './sites';

export const pace=1.12;
export function relay(porters:boolean) {
  const a=porters?point(-236.45,250.05,178.8):market(-1.4,-2.1);
  const b=porters?point(-240.1,250.05,178.8):market(2,-2.1);
  const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz), facing=Math.atan2(dx,dz);
  const at=(s:number, across:number):Vec=>({
    x:a.x+(s*dx+across*dz)/length, y:a.y, z:a.z+(s*dz-across*dx)/length,
  });
  return {at,length,facing};
}
