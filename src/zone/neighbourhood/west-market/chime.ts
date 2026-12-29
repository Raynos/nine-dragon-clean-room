// The Arches still has one Copper Sam. The scrap sorter checks the odd
// rings for him four metres short of the scale. No quest item changes hands.
import type { Zone } from '../../open';
import type { Visit } from '../../visit';
import { stops } from './stops';

const tones=['hit_metal','table_tap','bell'] as const;
const names=['small','middle','wide'];
const words=[
  'A sharp ping. This one held a kitchen lid. The small stack goes back to the cooks.',
  'A dull knock. The rim is split. The middle stack goes to Melter Yiu.',
  'A long clear ring. Keep this one whole. Copper Sam buys it for a new scale.',
];
const notes=new WeakMap<Visit,{k:number;at:number}>();
export function heard(v:Visit){
  const q=notes.get(v);
  return q && v.city.clock.now-q.at<11?q:undefined;
}
export function nextRing(v:Visit){return ((heard(v)?.k??-1)+1)%3;}
export function nameRing(k:number){return 'Tap the '+names[k]+' copper ring';}
export function strike(o:Zone,k:number){
  const v=o.visit,now=v.city.clock.now;
  if(k!==nextRing(v) || now-(heard(v)?.at??-1)<.38)return false;
  notes.set(v,{k,at:now});
  o.game.sound(tones[k],stops.copper);
  o.mmo.note({type:'say',text:words[k]});
  return true;
}
