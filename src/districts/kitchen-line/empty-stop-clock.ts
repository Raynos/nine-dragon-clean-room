// A loaded line can outlive an individual visit. Keep the hour on that
// visit's hero, and ignore a late stop from the visit that came before it.
import { trainAt } from './empty-stop-rail';

const clocks=new WeakMap<object,()=>number>();

export function lunchHours(hero:object, read:()=>number) {
  clocks.set(hero,read);
  return () => { if(clocks.get(hero)===read) clocks.delete(hero); };
}

export function onTheLine(hero:object, x:number) {
  const h=clocks.get(hero)?.();
  if(h===undefined || h<=5 || h>=22) return 0;
  return Math.min(1,2*(h-5),2*(22-h))*(trainAt(hero)?.wash(x) ?? 0);
}
