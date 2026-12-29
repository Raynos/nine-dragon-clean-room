import { comes } from '../comes';
import type { Zone } from '../open';
import { wall } from './site';
import type { wash } from './view';

// One distance check, no search for people, missions, or neighbouring rooms.
// A little hysteresis keeps the same shifts on a turn round the cylinder.
export function nearWash(o:Zone, load=()=>comes(()=>import('./view'))) {
  let here: ReturnType<typeof wash> | undefined;
  let pending = false, over = false, failed = false, check = 0;
  function clear() {
    here?.end();
    here = undefined;
  }
  function look() {
    if (over) return;
    if (!o.near(wall,106)) {
      failed = false;
      clear();
      check = 1.05;
      return;
    }
    check = .38;
    if (pending || here || failed || !o.near(wall,84)) return;
    pending = true;
    void load().then(async ({wash})=>{
      if(over || !o.near(wall,106)) return;
      here = wash(o);
      await here.ready();
    }).catch((error:unknown)=>{
      clear();
      if (!over) {
        failed = true;
        console.warn('The lower Well wash could not open',error);
      }
    }).finally(()=>{ pending = false; });
  }
  look();
  return {
    tick(dt:number) {
      if ((check-=dt)<=0) look();
      here?.tick();
    },
    draw() { here?.draw(); },
    end() { over = true; clear(); },
  };
}
