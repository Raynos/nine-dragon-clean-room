import type { Game } from '../game/game';
import type { District } from '../ground/atlas';
import type { LineRef } from '../quests/types';

export type Signal = 'line' | 'reward' | 'seal' | 'relay';
type Log = Pick<Game['log'], 'flag'>;
type Clock = { data:{id:string}; t:number; score:{ lines:readonly {id:string;t:number}[] } };
// Ma can take over every screen. With the gates open it is the passengers
// and the railway who pass the news on. Never rely on receiving the film
// callback, since skipping and loading a save must give the same street.
export function transmission(log:Log, film:Clock|null):Signal {
  const seal=log.flag('pursue-ma');
  const onAir=log.flag('order-broadcast') || (film?.data.id==='the-last-car' &&
    film.score.lines.some(l=>l.id===(seal?'ling.picture':'tenant.hearing') && l.t<=film.t));
  return onAir ? seal?'seal':'relay' : log.flag('bounty')?'reward':'line';
}

export interface Circular {
  title:string;
  text:string;
  lines:LineRef[];
}
export function postings(log:Log,district:District):Circular[] {
  const out:Circular[]=[];
  if(district==='square' && log.flag('broadcast'))out.push({
    title:'Covered Road · No. 31',
    text:'Occupied for eleven years. If you heard your number on the roof radio, bring your slip to the tailor.',
    lines:['radio.square','mei.air'],
  });
  const signal=transmission(log,null);
  if(signal==='reward')out.push({
    title:'Recovery notice',
    text:'Five years’ rent for information leading to a live recovery. Look for a case on the left forearm.',
    lines:['guard.reward'],
  });
  if(signal==='relay'||signal==='seal')out.push({
    title:signal==='seal'?'Emergency order · Chief Engineer Ma':'Passenger relay · Last carriage',
    text:'Cut away the lower ring at midnight. Occupied. Forty thousand people.',
    lines:signal==='seal'?['ma.order','ma.count']:['tenant.order','tenant.count'],
  });
  return out;
}
